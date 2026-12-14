//! Account imports are private AFP snapshots; announcements reuse RSVP sites.
use super::{AppState, auth::authenticated_user};
use axum::{
    Json, Router,
    extract::{DefaultBodyLimit, State},
    http::{HeaderMap, StatusCode},
    routing::get,
};
use serde_json::{Value, json};
use sha2::{Digest, Sha256};
fn fingerprint(value: &Option<Value>) -> String {
    value
        .as_ref()
        .map(|v| hex::encode(Sha256::digest(v.to_string().as_bytes())))
        .unwrap_or_default()
}
use std::sync::Arc;
type Error = (StatusCode, String);
fn failure(_: sqlx::Error) -> Error {
    (
        StatusCode::INTERNAL_SERVER_ERROR,
        "Your engagement plan could not be loaded.".into(),
    )
}
pub(super) fn routes() -> Router<Arc<AppState>> {
    Router::new()
        .route("/wedding/engagement/plan", get(load).post(save))
        .layer(DefaultBodyLimit::max(40000))
        .layer(axum::middleware::map_response(
            super::wedding_vendor_assistant_routes::private_response,
        ))
}
async fn load(State(s): State<Arc<AppState>>, h: HeaderMap) -> Result<Json<Value>, Error> {
    let u = authenticated_user(&s.db, &h).await?;
    let plan = format!("wedding_plan:engagement-{}", u.id);
    let workspace = format!("response_workspace:engagement-{}", u.id);
    s.db.ensure_user_private_schema(&u.id)
        .await
        .map_err(failure)?;
    let content =
        s.db.latest_private_message_content(
            &u.id,
            "ledger",
            "engagement_launchpad",
            "user://engagement-launchpad",
        )
        .await
        .map_err(failure)?;
    Ok(Json(
        json!({"user_id":u.id,"wedding_plan_id":plan,"response_workspace_id":workspace,"fingerprint":fingerprint(&content),"draft":content}),
    ))
}
async fn save(
    State(s): State<Arc<AppState>>,
    h: HeaderMap,
    Json(b): Json<Value>,
) -> Result<Json<Value>, Error> {
    let u = authenticated_user(&s.db, &h).await?;
    if b["expected_user_id"].as_str() != Some(u.id.as_str()) {
        return Err((
            StatusCode::CONFLICT,
            "Your account changed. Reload and review before importing.".into(),
        ));
    }
    if b["confirmed"] != true {
        return Err((
            StatusCode::BAD_REQUEST,
            "Review and confirm what to save to your account.".into(),
        ));
    }
    let draft = b
        .get("draft")
        .filter(|v| v.is_object())
        .ok_or((StatusCode::BAD_REQUEST, "Choose a draft to save.".into()))?;
    if draft.to_string().len() > 30000 {
        return Err((
            StatusCode::PAYLOAD_TOO_LARGE,
            "This plan is too large.".into(),
        ));
    }
    let allowed = ["proposal", "micro", "celebration", "announcement"];
    if draft
        .as_object()
        .unwrap()
        .keys()
        .any(|k| !allowed.contains(&k.as_str()))
    {
        return Err((StatusCode::BAD_REQUEST, "Unknown planning section.".into()));
    }
    if draft.as_object().unwrap().values().any(|v| {
        !v.is_object()
            || v.as_object().unwrap().values().any(|value| {
                !(value.is_string() || value.is_boolean() || value.is_number() || value.is_null())
            })
    }) {
        return Err((
            StatusCode::BAD_REQUEST,
            "Planning sections must contain simple form fields.".into(),
        ));
    }
    let mut guard = s.db.pool.begin().await.map_err(failure)?;
    sqlx::query("SELECT pg_advisory_xact_lock(hashtext($1))")
        .bind(format!("engagement-import:{}", u.id))
        .execute(&mut *guard)
        .await
        .map_err(failure)?;
    s.db.ensure_user_private_schema(&u.id)
        .await
        .map_err(failure)?;
    let current =
        s.db.latest_private_message_content(
            &u.id,
            "ledger",
            "engagement_launchpad",
            "user://engagement-launchpad",
        )
        .await
        .map_err(failure)?;
    if b["expected_fingerprint"].as_str().unwrap_or("") != fingerprint(&current)
        && current.as_ref() != Some(draft)
    {
        return Err((
            StatusCode::CONFLICT,
            "This plan changed. Reload and review your import again.".into(),
        ));
    }
    let plan = format!("wedding_plan:engagement-{}", u.id);
    let workspace = format!("response_workspace:engagement-{}", u.id);
    s.db.upsert_wedding_user_onboarding_state(&u.id, &plan, "wedding_site", "wedding_site", None)
        .await
        .map_err(failure)?;
    super::wedding_scope::resolve_wedding_scope(&s.db, &u.id, &plan, &workspace).await?;
    s.db.ensure_user_private_schema(&u.id)
        .await
        .map_err(failure)?;
    let m=crate::afp::Message{protocol:"afp/1.0".into(),id:format!("engagement-plan-{}",u.id),thread_id:workspace.clone(),from:"user://engagement-launchpad".into(),to:vec!["agent://wedding-planning".into()],timestamp:chrono::Utc::now().to_rfc3339(),r#type:"ledger".into(),kind:Some("engagement_launchpad".into()),subtype:"engagement_launchpad".into(),content:draft.to_string(),metadata:json!({"store":true,"privacy_scope":"private","account_scoped":true,"wedding_plan_id":plan,"response_workspace_id":workspace}).to_string(),store_in_relational:true,..Default::default()};
    s.db.store_private_snapshot_message(&u.id, &m, draft.clone())
        .await
        .map_err(failure)?;
    guard.commit().await.map_err(failure)?;
    Ok(Json(
        json!({"saved":true,"wedding_plan_id":plan,"response_workspace_id":workspace}),
    ))
}
