//! Explicit Wedding partner membership and selected-contact sharing.
//!
//! Membership never grants access to either account's general workspace. The
//! shared projection is limited to AFP records carrying the exact Wedding plan
//! and response-workspace identifiers. Contacts require a separate, explicit
//! encrypted grant and can be revoked independently.

use std::{sync::Arc, time::Duration};

use axum::{
    Json, Router,
    extract::{Path, Query, State},
    http::{HeaderMap, StatusCode},
    routing::{delete, get, post},
};
use base64::{Engine as _, engine::general_purpose::URL_SAFE_NO_PAD};
use rand::RngCore;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use sqlx::Row;
use ulid::Ulid;

use crate::gateway::smtp_out::send_transactional_email;

use super::{
    AppState, RateLimitPolicy,
    auth::{authenticated_rate_limit_key, authenticated_user, enforce_rate_limit},
    wedding_scope::{resolve_wedding_scope, resolve_wedding_seating_scope},
};

const INVITE_LIFETIME_DAYS: i64 = 7;

pub(super) fn routes() -> Router<Arc<AppState>> {
    Router::new()
        .route("/wedding/partners", get(list_members_http))
        .route("/wedding/partners/activity", get(list_shared_activity_http))
        .route("/wedding/partners/task-responsibilities", get(list_task_responsibilities_http))
        .route("/wedding/partners/invites", post(create_invite_http))
        .route("/wedding/partners/invites/accept", post(accept_invite_http))
        .route("/wedding/partners/leave", delete(leave_plan_http))
        .route(
            "/wedding/partners/{member_user_id}",
            delete(revoke_member_http),
        )
        .route(
            "/wedding/partners/contacts",
            get(list_shared_contacts_http).post(share_contact_http),
        )
        .route(
            "/wedding/partners/contacts/{share_id}",
            delete(revoke_shared_contact_http),
        )
}

fn clean(value: &str, max: usize) -> String {
    value.trim().chars().take(max).collect()
}

// This projection does not widen the private notes endpoint. Only explicit
// task-owner fields cross the exact active couple membership boundary.
fn task_responsibility_projection(message: crate::message::AFPMessage, plan: &str, workspace: &str) -> Option<Value> {
    let meta = message.metadata.as_ref()?;
    let scoped = |snake: &str, camel: &str| meta.get(snake).or_else(|| meta.get(camel)).and_then(Value::as_str);
    if message.kind.as_deref() != Some("wedding_helper_responsibility")
        || scoped("wedding_plan_id", "weddingPlanId") != Some(plan)
        || scoped("response_workspace_id", "responseWorkspaceId") != Some(workspace) { return None; }
    let content = &message.content;
    let field = |key: &str, max: usize| content.get(key).and_then(Value::as_str).map(|s| clean(s,max)).filter(|s| !s.is_empty());
    let task_id = field("task_id", 300)?;
    let owner_label = field("owner_label", 200)?;
    Some(json!({
        "id":message.id,"thread_id":message.thread_id,"timestamp":message.timestamp,"type":"ledger",
        "kind":"wedding_helper_responsibility","subtype":"wedding_helper_responsibility_update",
        "supertags":["template:wedding_planning","event:wedding","wedding_helper_responsibility"],
        "content":{"kind":"wedding_helper_responsibility","task_id":task_id,"task_title":field("task_title",300),"owner_label":owner_label},
        "metadata":{"wedding_plan_id":plan,"response_workspace_id":workspace},
        "views":[],"attachments":[],"references":[]
    }))
}

async fn list_task_responsibilities_http(
    State(state): State<Arc<AppState>>, headers: HeaderMap, Query(query): Query<ScopeQuery>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let user = authenticated_user(&state.db, &headers).await?;
    let scope = resolve_wedding_scope(&state.db,&user.id,&query.wedding_plan_id,&query.response_workspace_id).await?;
    let participants: Vec<String> = sqlx::query_scalar("SELECT member_user_id FROM wedding_plan_memberships WHERE wedding_owner_user_id=$1 AND wedding_plan_id=$2 AND response_workspace_id=$3 AND status='active' AND role IN ('owner','co_owner')")
        .bind(&scope.owner_user_id).bind(&scope.wedding_plan_id).bind(&scope.response_workspace_id)
        .fetch_all(&state.db.pool).await.map_err(db_error)?;
    let mut messages = Vec::new();
    let mut has_more = false;
    for participant in participants {
        state.db.ensure_user_private_schema(&participant).await.map_err(db_error)?;
        let records = state.db.list_private_messages_by_supertags(&participant,&["wedding_helper_responsibility".to_string()],None,true,1001,0)
            .await.map_err(db_error)?;
        has_more |= records.len()>1000;
        messages.extend(records.into_iter().take(1000).map(super::proto_to_app)
            .filter_map(|m|task_responsibility_projection(m,&scope.wedding_plan_id,&scope.response_workspace_id)));
    }
    Ok(Json(json!({"count":messages.len(),"messages":messages,"has_more":has_more,"limit":2000,"offset":0,"tags":["wedding_helper_responsibility"],"match":"all"})))
}

fn hash(value: &str) -> String {
    crate::db::sha256_token(value)
}

fn partner_invite_email_body(
    display_name: &str,
    role_label: &str,
    invite_url: &str,
    expires_at: chrono::DateTime<chrono::Utc>,
) -> String {
    let expiry = expires_at.format("%A, %-d %B %Y at %H:%M UTC");
    format!(
        "{display_name} invited you to help with the same wedding in OmnyID Wedding as {role_label}. Sign in with this email address, then accept the invitation:\n\n{invite_url}\n\nThis private link expires exactly seven days after it was created: {expiry}. Your personal workspace and contacts are not shared. Seating-only roles cannot open the couple's other Wedding or account data."
    )
}

/// A deliberately content-free, exact-plan activity projection.  This is the
/// only place partner events may cross accounts; dashboard and export remain
/// personal-account views.
async fn list_shared_activity_http(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Query(query): Query<ScopeQuery>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let user = authenticated_user(&state.db, &headers).await?;
    let scope = resolve_wedding_scope(&state.db, &user.id, &query.wedding_plan_id, &query.response_workspace_id).await?;
    let messages = state.db.recent_shared_wedding_messages_for_user(&user.id, 30).await.map_err(db_error)?;
    let activities = messages.into_iter().filter_map(|message| {
        let metadata: Value = serde_json::from_str(&message.metadata).ok()?;
        let meta = metadata.as_object()?;
        let plan = meta.get("weddingPlanId").or_else(|| meta.get("wedding_plan_id"))?.as_str()?;
        let workspace = meta.get("responseWorkspaceId").or_else(|| meta.get("response_workspace_id"))?.as_str()?;
        if plan != scope.wedding_plan_id || workspace != scope.response_workspace_id { return None; }
        let actor = meta.get("actorUserId").or_else(|| meta.get("actor_user_id")).and_then(Value::as_str)?;
        let owner = meta.get("ownerUserId").or_else(|| meta.get("owner_user_id")).and_then(Value::as_str)?;
        Some(json!({
            "id": message.id,
            "timestamp": message.timestamp,
            "kind": message.kind,
            "subtype": message.subtype,
            "metadata": {"actorUserId": actor, "ownerUserId": owner, "weddingPlanId": plan, "responseWorkspaceId": workspace}
        }))
    }).collect::<Vec<_>>();
    Ok(Json(json!({"activities": activities})))
}

fn partner_invite_email_subject(display_name: &str) -> String {
    format!("{display_name} invited you to share a Wedding plan")
}

fn encryption_key() -> Result<[u8; 32], (StatusCode, String)> {
    super::env_hex_32("OMNYID_ENCRYPTION_KEY_HEX")
        .map_err(|_| {
            (
                StatusCode::SERVICE_UNAVAILABLE,
                "Sharing is temporarily unavailable.".into(),
            )
        })?
        .ok_or((
            StatusCode::SERVICE_UNAVAILABLE,
            "Sharing is temporarily unavailable.".into(),
        ))
}

fn db_error(error: sqlx::Error) -> (StatusCode, String) {
    tracing::warn!(error_kind = ?error.as_database_error().map(|e| e.kind()), "Wedding partner sharing database operation failed");
    (
        StatusCode::SERVICE_UNAVAILABLE,
        "Sharing could not be updated just now.".into(),
    )
}

#[derive(Deserialize)]
struct ScopeQuery {
    wedding_plan_id: String,
    response_workspace_id: String,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct CreateInviteRequest {
    wedding_plan_id: String,
    response_workspace_id: String,
    email: String,
    #[serde(default = "default_partner_role")]
    role: String,
}

fn default_partner_role() -> String {
    "co_owner".into()
}

fn collaborator_role(value: &str) -> Option<(&'static str, &'static str)> {
    match value.trim() {
        "co_owner" => Some(("co_owner", "co-owner")),
        "seating_editor" => Some(("seating_editor", "seating editor")),
        "seating_viewer" => Some(("seating_viewer", "seating viewer")),
        _ => None,
    }
}

async fn create_invite_http(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(request): Json<CreateInviteRequest>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let user = authenticated_user(&state.db, &headers).await?;
    enforce_rate_limit(
        &state,
        authenticated_rate_limit_key("wedding-partner-invite", &headers),
        RateLimitPolicy {
            max_requests: 8,
            window: Duration::from_secs(60),
        },
    )
    .await?;
    let plan_id = clean(&request.wedding_plan_id, 200);
    let workspace_id = clean(&request.response_workspace_id, 200);
    let scope = resolve_wedding_scope(&state.db, &user.id, &plan_id, &workspace_id).await?;
    if !scope.can_manage_membership() {
        return Err((
            StatusCode::FORBIDDEN,
            "Only the plan owner can invite a partner.".into(),
        ));
    }
    let owner_id = scope.owner_user_id;
    let (role, role_label) = collaborator_role(&request.role).ok_or((
        StatusCode::BAD_REQUEST,
        "Choose co-owner, seating editor or seating viewer access.".into(),
    ))?;
    let email = request.email.trim().to_ascii_lowercase();
    if !email.contains('@') || email.len() > 254 || email == user.email.to_ascii_lowercase() {
        return Err((
            StatusCode::BAD_REQUEST,
            "Enter your partner's email address.".into(),
        ));
    }
    sqlx::query(
        "UPDATE wedding_partner_invites SET status='expired'
          WHERE wedding_owner_user_id=$1 AND wedding_plan_id=$2
            AND status='pending' AND expires_at<=NOW()",
    )
    .bind(&owner_id)
    .bind(&plan_id)
    .execute(&state.db.pool)
    .await
    .map_err(db_error)?;
    let active_partner: bool = sqlx::query_scalar(
        "SELECT EXISTS(SELECT 1 FROM wedding_plan_memberships
          WHERE wedding_owner_user_id=$1 AND wedding_plan_id=$2
            AND status='active' AND role='co_owner')",
    )
    .bind(&owner_id)
    .bind(&plan_id)
    .fetch_one(&state.db.pool)
    .await
    .map_err(db_error)?;
    if role == "co_owner" && active_partner {
        return Err((
            StatusCode::CONFLICT,
            "This Wedding plan already has two partners.".into(),
        ));
    }
    let pending_digest = sqlx::query_scalar::<_, String>(
        "SELECT invited_email_digest FROM wedding_partner_invites
          WHERE wedding_owner_user_id=$1 AND wedding_plan_id=$2 AND status='pending'
          ORDER BY created_at DESC LIMIT 1",
    )
    .bind(&owner_id)
    .bind(&plan_id)
    .fetch_optional(&state.db.pool)
    .await
    .map_err(db_error)?;
    if pending_digest
        .as_deref()
        .is_some_and(|digest| digest != hash(&email))
    {
        return Err((
            StatusCode::CONFLICT,
            "A partner invitation is already awaiting a response.".into(),
        ));
    }
    let mut raw = [0_u8; 32];
    rand::rng().fill_bytes(&mut raw);
    let token = URL_SAFE_NO_PAD.encode(raw);
    let invite_id = format!(
        "wedding_partner_invite_{}",
        Ulid::new().to_string().to_lowercase()
    );
    let expires_at = chrono::Utc::now() + chrono::Duration::days(INVITE_LIFETIME_DAYS);
    sqlx::query(
        "UPDATE wedding_partner_invites SET status='revoked',revoked_at=NOW() WHERE wedding_owner_user_id=$1 AND wedding_plan_id=$2 AND invited_email_digest=$3 AND status='pending'",
    ).bind(&owner_id).bind(&plan_id).bind(hash(&email)).execute(&state.db.pool).await.map_err(db_error)?;
    sqlx::query(
        "INSERT INTO wedding_partner_invites (invite_id,wedding_owner_user_id,wedding_plan_id,response_workspace_id,invited_email_digest,token_digest,role,invited_by_user_id,expires_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)",
    )
    .bind(&invite_id).bind(&owner_id).bind(&plan_id).bind(&workspace_id).bind(hash(&email)).bind(hash(&token)).bind(role).bind(&user.id).bind(expires_at)
    .execute(&state.db.pool).await.map_err(db_error)?;
    let origin = std::env::var("OMNYID_PUBLIC_ORIGIN")
        .unwrap_or_else(|_| "https://omnyid.com".into())
        .trim_end_matches('/')
        .to_string();
    let invite_url = format!("{origin}/workspace/#wedding-partner-invite={token}");
    // Partner sharing is a platform transaction, not a message from the
    // inviter's personal mailbox. The transactional sender selects the
    // configured provider and its fallbacks for every account type.
    let delivered = send_transactional_email(
        &email,
        &partner_invite_email_subject(&user.display_name),
        &partner_invite_email_body(&user.display_name, role_label, &invite_url, expires_at),
    )
    .await
    .is_ok();
    Ok(Json(
        json!({ "invite_id": invite_id, "invite_url": invite_url, "delivered": delivered, "expires_in_days": INVITE_LIFETIME_DAYS, "expires_at": expires_at.to_rfc3339(), "role": role }),
    ))
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct AcceptInviteRequest {
    token: String,
}

async fn accept_invite_http(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(request): Json<AcceptInviteRequest>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let user = authenticated_user(&state.db, &headers).await?;
    let token = clean(&request.token, 100);
    let mut tx = state.db.pool.begin().await.map_err(db_error)?;
    let invite = sqlx::query(
        "SELECT invite_id,wedding_owner_user_id,wedding_plan_id,response_workspace_id,invited_email_digest,role,status,expires_at<NOW() AS expired FROM wedding_partner_invites WHERE token_digest=$1 FOR UPDATE",
    ).bind(hash(&token)).fetch_optional(&mut *tx).await.map_err(db_error)?
      .ok_or((StatusCode::NOT_FOUND, "This partner invitation is unavailable.".into()))?;
    if invite.get::<String, _>("invited_email_digest") != hash(&user.email.to_ascii_lowercase()) {
        return Err((
            StatusCode::FORBIDDEN,
            "Sign in with the email address that received this invitation.".into(),
        ));
    }
    if invite.get::<bool, _>("expired") || invite.get::<String, _>("status") != "pending" {
        return Err((
            StatusCode::GONE,
            "This partner invitation has expired or was already used.".into(),
        ));
    }
    let owner: String = invite.get("wedding_owner_user_id");
    let plan: String = invite.get("wedding_plan_id");
    let workspace: String = invite.get("response_workspace_id");
    let role: String = invite.get("role");
    sqlx::query(
        "SELECT member_user_id FROM wedding_plan_memberships
          WHERE wedding_owner_user_id=$1 AND wedding_plan_id=$2 AND role='owner'
          FOR UPDATE",
    )
    .bind(&owner)
    .bind(&plan)
    .fetch_one(&mut *tx)
    .await
    .map_err(db_error)?;
    let active_partner: bool = sqlx::query_scalar(
        "SELECT EXISTS(SELECT 1 FROM wedding_plan_memberships
          WHERE wedding_owner_user_id=$1 AND wedding_plan_id=$2
            AND status='active' AND role='co_owner' AND member_user_id<>$3)",
    )
    .bind(&owner)
    .bind(&plan)
    .bind(&user.id)
    .fetch_one(&mut *tx)
    .await
    .map_err(db_error)?;
    if role == "co_owner" && active_partner {
        return Err((
            StatusCode::CONFLICT,
            "This Wedding plan already has two partners.".into(),
        ));
    }
    sqlx::query("INSERT INTO wedding_plan_memberships (wedding_owner_user_id,wedding_plan_id,response_workspace_id,member_user_id,role,invited_by_user_id) VALUES ($1,$2,$3,$4,$5,$1) ON CONFLICT (wedding_owner_user_id,wedding_plan_id,member_user_id) DO UPDATE SET role=EXCLUDED.role,status='active',revoked_at=NULL,response_workspace_id=EXCLUDED.response_workspace_id,membership_revision=wedding_plan_memberships.membership_revision+1,updated_at=NOW()")
        .bind(&owner).bind(&plan).bind(&workspace).bind(&user.id).bind(&role).execute(&mut *tx).await.map_err(db_error)?;
    sqlx::query("UPDATE wedding_partner_invites SET status='accepted',accepted_by_user_id=$1,accepted_at=NOW() WHERE invite_id=$2")
        .bind(&user.id).bind(invite.get::<String,_>("invite_id")).execute(&mut *tx).await.map_err(db_error)?;
    tx.commit().await.map_err(db_error)?;
    super::dashboard_routes::invalidate_dashboard_message_cache(&user.id);
    super::dashboard_routes::invalidate_dashboard_message_cache(&owner);
    Ok(Json(
        json!({ "accepted": true, "wedding_plan_id": plan, "response_workspace_id": workspace, "role": role }),
    ))
}

async fn list_members_http(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Query(query): Query<ScopeQuery>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let user = authenticated_user(&state.db, &headers).await?;
    let scope = resolve_wedding_scope(
        &state.db,
        &user.id,
        &query.wedding_plan_id,
        &query.response_workspace_id,
    )
    .await?;
    let cache_namespace = scope.cache_namespace();
    let rows = sqlx::query("SELECT m.member_user_id,m.role,m.status,m.membership_revision,m.joined_at::text AS joined_at,u.display_name FROM wedding_plan_memberships m JOIN users u ON u.id=m.member_user_id WHERE m.wedding_owner_user_id=$1 AND m.wedding_plan_id=$2 AND m.status='active' ORDER BY m.joined_at")
        .bind(&scope.owner_user_id).bind(&scope.wedding_plan_id).fetch_all(&state.db.pool).await.map_err(db_error)?;
    let invites =
        if scope.can_manage_membership() {
            sqlx::query(
                "UPDATE wedding_partner_invites SET status='expired'
               WHERE wedding_owner_user_id=$1 AND wedding_plan_id=$2
                 AND status='pending' AND expires_at<=NOW()",
            )
            .bind(&scope.owner_user_id)
            .bind(&scope.wedding_plan_id)
            .execute(&state.db.pool)
            .await
            .map_err(db_error)?;
            sqlx::query(
            "SELECT invite_id,role,status,created_at::text AS created_at,expires_at::text AS expires_at,
                    accepted_at::text AS accepted_at,revoked_at::text AS revoked_at
               FROM wedding_partner_invites
              WHERE wedding_owner_user_id=$1 AND wedding_plan_id=$2
              ORDER BY created_at DESC LIMIT 8",
        )
        .bind(&scope.owner_user_id)
        .bind(&scope.wedding_plan_id)
        .fetch_all(&state.db.pool)
        .await
        .map_err(db_error)?
        .into_iter()
        .map(|row| json!({
            "invite_id": row.get::<String, _>("invite_id"),
            "role": row.get::<String, _>("role"),
            "status": row.get::<String, _>("status"),
            "created_at": row.get::<String, _>("created_at"),
            "expires_at": row.get::<String, _>("expires_at"),
            "accepted_at": row.get::<Option<String>, _>("accepted_at"),
            "revoked_at": row.get::<Option<String>, _>("revoked_at"),
        }))
        .collect::<Vec<_>>()
        } else {
            Vec::new()
        };
    Ok(Json(
        json!({"scope":{"owner_user_id":scope.owner_user_id,"wedding_plan_id":scope.wedding_plan_id,"response_workspace_id":scope.response_workspace_id,"member_user_id":scope.member_user_id,"role":scope.role,"membership_revision":scope.membership_revision,"cache_namespace":cache_namespace},"members": rows.into_iter().map(|row| json!({"user_id":row.get::<String,_>("member_user_id"),"display_name":row.get::<String,_>("display_name"),"role":row.get::<String,_>("role"),"membership_revision":row.get::<i64,_>("membership_revision"),"joined_at":row.get::<String,_>("joined_at")})).collect::<Vec<_>>(),"invites":invites }),
    ))
}

async fn revoke_member_http(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Path(member_user_id): Path<String>,
    Query(query): Query<ScopeQuery>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let user = authenticated_user(&state.db, &headers).await?;
    let scope = resolve_wedding_scope(
        &state.db,
        &user.id,
        &query.wedding_plan_id,
        &query.response_workspace_id,
    )
    .await?;
    if !scope.can_manage_membership() || member_user_id == scope.owner_user_id {
        return Err((
            StatusCode::FORBIDDEN,
            "Only the plan owner can remove a partner.".into(),
        ));
    }
    let affected = sqlx::query("UPDATE wedding_plan_memberships SET status='revoked',revoked_at=NOW(),membership_revision=membership_revision+1,updated_at=NOW() WHERE wedding_owner_user_id=$1 AND wedding_plan_id=$2 AND member_user_id=$3 AND status='active'")
        .bind(&scope.owner_user_id).bind(&scope.wedding_plan_id).bind(clean(&member_user_id,200)).execute(&state.db.pool).await.map_err(db_error)?.rows_affected();
    sqlx::query("UPDATE wedding_shared_contact_grants SET status='revoked',revoked_at=NOW(),updated_at=NOW() WHERE wedding_owner_user_id=$1 AND wedding_plan_id=$2 AND (recipient_user_id=$3 OR shared_by_user_id=$3) AND status='active'")
        .bind(&scope.owner_user_id).bind(&scope.wedding_plan_id).bind(clean(&member_user_id,200)).execute(&state.db.pool).await.map_err(db_error)?;
    super::dashboard_routes::invalidate_dashboard_message_cache(&member_user_id);
    super::dashboard_routes::invalidate_dashboard_message_cache(&scope.owner_user_id);
    Ok(Json(json!({"revoked": affected > 0})))
}

async fn leave_plan_http(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Query(query): Query<ScopeQuery>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let user = authenticated_user(&state.db, &headers).await?;
    let scope = resolve_wedding_seating_scope(
        &state.db,
        &user.id,
        &query.wedding_plan_id,
        &query.response_workspace_id,
    )
    .await?;
    if !matches!(
        scope.role.as_str(),
        "co_owner" | "seating_editor" | "seating_viewer"
    ) || scope.owner_user_id == user.id
    {
        return Err((
            StatusCode::CONFLICT,
            "The plan owner cannot leave this Wedding plan here.".into(),
        ));
    }
    let affected = sqlx::query(
        "UPDATE wedding_plan_memberships
            SET status='revoked',revoked_at=NOW(),membership_revision=membership_revision+1,updated_at=NOW()
          WHERE wedding_owner_user_id=$1 AND wedding_plan_id=$2
            AND member_user_id=$3 AND status='active'",
    )
    .bind(&scope.owner_user_id)
    .bind(&scope.wedding_plan_id)
    .bind(&user.id)
    .execute(&state.db.pool)
    .await
    .map_err(db_error)?
    .rows_affected();
    sqlx::query(
        "UPDATE wedding_shared_contact_grants
            SET status='revoked',revoked_at=NOW(),updated_at=NOW()
          WHERE wedding_owner_user_id=$1 AND wedding_plan_id=$2
            AND (recipient_user_id=$3 OR shared_by_user_id=$3) AND status='active'",
    )
    .bind(&scope.owner_user_id)
    .bind(&scope.wedding_plan_id)
    .bind(&user.id)
    .execute(&state.db.pool)
    .await
    .map_err(db_error)?;
    super::dashboard_routes::invalidate_dashboard_message_cache(&user.id);
    super::dashboard_routes::invalidate_dashboard_message_cache(&scope.owner_user_id);
    Ok(Json(json!({"left":affected > 0})))
}

#[derive(Clone, Deserialize, Serialize)]
struct SharedContactPayload {
    name: String,
    #[serde(default)]
    mobile: Option<String>,
    #[serde(default)]
    work_phone: Option<String>,
    #[serde(default)]
    home_phone: Option<String>,
    #[serde(default)]
    email: Option<String>,
    #[serde(default)]
    address: Option<String>,
    #[serde(default)]
    notes: Option<String>,
    #[serde(default)]
    relationship_kind: Option<String>,
    #[serde(default)]
    roles: Vec<String>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct ShareContactRequest {
    wedding_plan_id: String,
    response_workspace_id: String,
    recipient_user_id: String,
    wedding_contact_id: String,
    contact: SharedContactPayload,
}

async fn share_contact_http(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(request): Json<ShareContactRequest>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let user = authenticated_user(&state.db, &headers).await?;
    let scope = resolve_wedding_scope(
        &state.db,
        &user.id,
        &request.wedding_plan_id,
        &request.response_workspace_id,
    )
    .await?;
    let recipient = clean(&request.recipient_user_id, 200);
    let wedding_contact_id = clean(&request.wedding_contact_id, 200);
    let active = sqlx::query_scalar::<_, bool>(
        "SELECT EXISTS(SELECT 1 FROM wedding_plan_memberships
          WHERE wedding_owner_user_id=$1 AND wedding_plan_id=$2
            AND response_workspace_id=$3 AND member_user_id=$4 AND status='active'
            AND role IN ('owner','co_owner'))",
    )
    .bind(&scope.owner_user_id)
    .bind(&scope.wedding_plan_id)
    .bind(&scope.response_workspace_id)
    .bind(&recipient)
    .fetch_one(&state.db.pool)
    .await
    .map_err(db_error)?;
    if !active || recipient == scope.member_user_id {
        return Err((StatusCode::BAD_REQUEST, "Choose an active partner.".into()));
    }
    if wedding_contact_id.is_empty() || !wedding_contact_id.starts_with("wedding_contact_") {
        return Err((StatusCode::BAD_REQUEST, "Choose a contact to share.".into()));
    }
    let name = clean(&request.contact.name, 160);
    if name.is_empty() {
        return Err((StatusCode::BAD_REQUEST, "Contact name is required.".into()));
    }
    let payload = SharedContactPayload {
        name,
        mobile: request.contact.mobile.map(|v| clean(&v, 60)).filter(|v| !v.is_empty()),
        work_phone: request.contact.work_phone.map(|v| clean(&v, 60)).filter(|v| !v.is_empty()),
        home_phone: request.contact.home_phone.map(|v| clean(&v, 60)).filter(|v| !v.is_empty()),
        email: request
            .contact
            .email
            .map(|v| clean(&v, 254))
            .filter(|v| !v.is_empty()),
        address: request.contact.address.map(|v| clean(&v, 400)).filter(|v| !v.is_empty()),
        notes: request.contact.notes.map(|v| clean(&v, 2000)).filter(|v| !v.is_empty()),
        relationship_kind: request
            .contact
            .relationship_kind
            .map(|v| clean(&v, 80))
            .filter(|v| !v.is_empty()),
        roles: request
            .contact
            .roles
            .into_iter()
            .map(|v| clean(&v, 80))
            .filter(|v| !v.is_empty())
            .take(20)
            .collect(),
    };
    let ciphertext = crate::crypto::encrypt_secret(
        &serde_json::to_string(&payload).map_err(|_| {
            (
                StatusCode::BAD_REQUEST,
                "Contact could not be shared.".into(),
            )
        })?,
        &encryption_key()?,
    );
    let share_id = format!(
        "wedding_contact_share_{}",
        Ulid::new().to_string().to_lowercase()
    );
    let roles = payload.roles.clone();
    let row = sqlx::query("INSERT INTO wedding_shared_contact_grants (share_id,wedding_owner_user_id,wedding_plan_id,response_workspace_id,shared_by_user_id,recipient_user_id,contact_ref,role_labels,contact_ciphertext) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (wedding_owner_user_id,wedding_plan_id,shared_by_user_id,recipient_user_id,contact_ref) DO UPDATE SET role_labels=EXCLUDED.role_labels,contact_ciphertext=EXCLUDED.contact_ciphertext,status='active',revoked_at=NULL,updated_at=NOW() RETURNING share_id")
        .bind(&share_id)
        .bind(&scope.owner_user_id)
        .bind(&scope.wedding_plan_id)
        .bind(&scope.response_workspace_id)
        .bind(&scope.member_user_id)
        .bind(&recipient)
        .bind(&wedding_contact_id)
        .bind(&roles)
        .bind(ciphertext)
        .fetch_one(&state.db.pool)
        .await
        .map_err(db_error)?;
    Ok(Json(
        json!({"shared":true,"share_id":row.get::<String,_>("share_id")}),
    ))
}

async fn list_shared_contacts_http(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Query(query): Query<ScopeQuery>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let user = authenticated_user(&state.db, &headers).await?;
    let scope = resolve_wedding_scope(
        &state.db,
        &user.id,
        &query.wedding_plan_id,
        &query.response_workspace_id,
    )
    .await?;
    let rows = sqlx::query(
        "SELECT contact_grant.share_id,contact_grant.shared_by_user_id,contact_grant.recipient_user_id,
                contact_grant.contact_ciphertext,contact_grant.updated_at::text AS updated_at,
                sharer.display_name AS shared_by_display_name,
                recipient.display_name AS recipient_display_name
           FROM wedding_shared_contact_grants contact_grant
           JOIN users sharer ON sharer.id=contact_grant.shared_by_user_id
           JOIN users recipient ON recipient.id=contact_grant.recipient_user_id
          WHERE (contact_grant.recipient_user_id=$1 OR contact_grant.shared_by_user_id=$1)
            AND contact_grant.wedding_owner_user_id=$2 AND contact_grant.wedding_plan_id=$3
            AND contact_grant.response_workspace_id=$4 AND contact_grant.status='active'
          ORDER BY contact_grant.updated_at DESC",
    )
    .bind(&scope.member_user_id)
    .bind(&scope.owner_user_id)
    .bind(&scope.wedding_plan_id)
    .bind(&scope.response_workspace_id)
    .fetch_all(&state.db.pool)
    .await
    .map_err(db_error)?;
    let key = encryption_key()?;
    let mut contacts = Vec::new();
    let mut shared_by_me = Vec::new();
    for row in rows {
        let Some(plaintext) =
            crate::crypto::decrypt_secret(&row.get::<String, _>("contact_ciphertext"), &key)
        else {
            continue;
        };
        let Ok(contact) = serde_json::from_str::<SharedContactPayload>(&plaintext) else {
            continue;
        };
        let shared_by_user_id = row.get::<String, _>("shared_by_user_id");
        let grant = json!({
            "share_id": row.get::<String,_>("share_id"),
            "shared_by_user_id": shared_by_user_id,
            "shared_by_display_name": row.get::<String,_>("shared_by_display_name"),
            "recipient_user_id": row.get::<String,_>("recipient_user_id"),
            "recipient_display_name": row.get::<String,_>("recipient_display_name"),
            "updated_at": row.get::<String,_>("updated_at"),
            "contact": contact,
        });
        if shared_by_user_id == scope.member_user_id {
            shared_by_me.push(grant);
        } else {
            contacts.push(grant);
        }
    }
    Ok(Json(
        json!({"contacts":contacts,"shared_by_me":shared_by_me}),
    ))
}

async fn revoke_shared_contact_http(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Path(share_id): Path<String>,
    Query(query): Query<ScopeQuery>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let user = authenticated_user(&state.db, &headers).await?;
    let scope = resolve_wedding_scope(
        &state.db,
        &user.id,
        &query.wedding_plan_id,
        &query.response_workspace_id,
    )
    .await?;
    let affected = sqlx::query(
        "UPDATE wedding_shared_contact_grants
            SET status='revoked',revoked_at=NOW(),updated_at=NOW()
          WHERE share_id=$1 AND shared_by_user_id=$2 AND wedding_owner_user_id=$3
            AND wedding_plan_id=$4 AND response_workspace_id=$5 AND status='active'",
    )
    .bind(clean(&share_id, 200))
    .bind(&scope.member_user_id)
    .bind(&scope.owner_user_id)
    .bind(&scope.wedding_plan_id)
    .bind(&scope.response_workspace_id)
    .execute(&state.db.pool)
    .await
    .map_err(db_error)?
    .rows_affected();
    Ok(Json(json!({"revoked":affected > 0})))
}

#[cfg(test)]
mod tests {
    use super::collaborator_role;
    use chrono::{TimeZone, Utc};

    #[test]
    fn task_projection_requires_exact_scope_and_discards_private_fields() {
        let value = serde_json::json!({
            "id":"task-event", "thread_id":"thread", "from":"private-author", "type":"ledger",
            "kind":"wedding_helper_responsibility",
            "content":{"task_id":"venue", "owner_label":"Riley", "private_note":"secret"},
            "metadata":{"wedding_plan_id":"plan", "response_workspace_id":"space", "email":"private@example.com"},
            "attachments":[{"url":"private"}], "views":[{"secret":true}]
        });
        let parse = |v| serde_json::from_value(v).unwrap();
        assert!(super::task_responsibility_projection(parse(value.clone()), "other", "space").is_none());
        assert!(super::task_responsibility_projection(parse(value.clone()), "plan", "other").is_none());
        let projection = super::task_responsibility_projection(parse(value.clone()), "plan", "space").unwrap();
        assert_eq!(projection["content"]["owner_label"], "Riley");
        assert_eq!(projection["attachments"], serde_json::json!([]));
        assert!(!projection.to_string().contains("private"));
        let mut wrong_kind = value.clone(); wrong_kind["kind"] = serde_json::json!("private_diary");
        assert!(super::task_responsibility_projection(parse(wrong_kind), "plan", "space").is_none());
        let mut no_scope = value; no_scope["metadata"] = serde_json::json!({});
        assert!(super::task_responsibility_projection(parse(no_scope), "plan", "space").is_none());
    }

    #[test]
    fn membership_does_not_grant_general_account_or_contact_access() {
        let source = include_str!("wedding_partner_sharing_routes.rs");
        let migration = include_str!("../../postgres/migrations/0168_wedding_partner_sharing.sql");
        assert!(source.contains("exact Wedding plan"));
        assert!(source.contains("wedding_shared_contact_grants"));
        assert!(
            source.contains(
                "contact_grant.recipient_user_id=$1 OR contact_grant.shared_by_user_id=$1"
            )
        );
        assert!(source.contains(
            "contact_grant.wedding_owner_user_id=$2 AND contact_grant.wedding_plan_id=$3"
        ));
        assert!(
            migration.contains("owner_user_id, wedding_plan_id, response_workspace_id, vendor_id")
        );
    }

    #[test]
    fn invitation_email_states_the_exact_expiry_date() {
        let expires_at = Utc.with_ymd_and_hms(2026, 12, 1, 7, 30, 0).unwrap();
        let body = super::partner_invite_email_body(
            "Alex",
            "seating editor",
            "https://omnyid.com/invite",
            expires_at,
        );
        assert!(body.contains("expires exactly seven days after it was created"));
        assert!(body.contains("Tuesday, 1 December 2026 at 07:30 UTC"));
        assert_eq!(
            super::partner_invite_email_subject("Alex"),
            "Alex invited you to share a Wedding plan"
        );
    }

    #[test]
    fn seating_roles_are_explicit_and_do_not_expand_to_general_helper_roles() {
        assert_eq!(
            collaborator_role("seating_editor"),
            Some(("seating_editor", "seating editor"))
        );
        assert_eq!(
            collaborator_role("seating_viewer"),
            Some(("seating_viewer", "seating viewer"))
        );
        assert_eq!(collaborator_role("planner"), None);
        assert_eq!(collaborator_role("admin"), None);
    }
}
