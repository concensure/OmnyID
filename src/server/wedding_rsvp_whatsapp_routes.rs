//! Official signed webhook adapter. No provider send occurs in this module.
//! Attendance is appended only by the existing revisioned AFP response command.
use super::wedding_rsvp_response_routes::{self as responses, Attendance, RecordResponseRequest};
use super::wedding_rsvp_whatsapp as boundary;
use super::{AppState, auth::authenticated_user, wedding_scope::resolve_wedding_scope};
use axum::{
    Json, Router,
    body::Bytes,
    extract::{DefaultBodyLimit, Query, State},
    http::{HeaderMap, StatusCode},
    routing::{get, post},
};
use hmac::{Hmac, Mac};
use rand::RngCore;
use serde::Deserialize;
use serde_json::{Value, json};
use sha2::{Digest, Sha256};
use sqlx::{Postgres, Row, Transaction};
use std::{collections::BTreeMap, sync::Arc};
use subtle::ConstantTimeEq;

type Error = (StatusCode, String);
fn denied() -> Error {
    (
        StatusCode::FORBIDDEN,
        "WhatsApp RSVP is unavailable for this request.".into(),
    )
}
fn storage(_: sqlx::Error) -> Error {
    (
        StatusCode::SERVICE_UNAVAILABLE,
        "WhatsApp RSVP storage is unavailable.".into(),
    )
}
fn secret(name: &str) -> Option<String> {
    crate::secret_manager::read_process_secret_trimmed(name)
}
fn digest(value: &str) -> String {
    hex::encode(Sha256::digest(value.as_bytes()))
}
fn identity(value: &str) -> Result<String, Error> {
    let key = secret("OMNYID_WEDDING_RSVP_WHATSAPP_IDENTITY_PEPPER")
        .filter(|s| s.len() >= 32)
        .ok_or_else(denied)?;
    let mut mac = Hmac::<Sha256>::new_from_slice(key.as_bytes()).map_err(|_| denied())?;
    mac.update(b"omnyid:whatsapp:identity:v1\0");
    mac.update(value.as_bytes());
    Ok(hex::encode(mac.finalize().into_bytes()))
}
fn ready(workspace: &str) -> bool {
    boundary::features_from_env().inbound_allowed_for(workspace)
        && boundary::configuration_diagnostics_from_env().inbound_ready
        && secret("OMNYID_WEDDING_RSVP_WHATSAPP_IDENTITY_PEPPER").is_some_and(|s| s.len() >= 32)
        && encryption_key().is_some()
        && boundary::transport_retention_from_env().is_some()
}
fn encryption_key() -> Option<[u8; 32]> {
    hex::decode(secret("OMNYID_WEDDING_RSVP_WHATSAPP_ENCRYPTION_KEY")?)
        .ok()?
        .try_into()
        .ok()
}
pub(super) fn routes() -> Router<Arc<AppState>> {
    Router::new()
        .route("/wedding/rsvp/whatsapp/status", get(status))
        .route("/wedding/rsvp/whatsapp/bindings", post(prepare))
        .route("/wedding/rsvp/whatsapp/revoke", post(revoke))
        .route("/wedding/rsvp/whatsapp/webhook", get(verify).post(webhook))
        .layer(DefaultBodyLimit::max(64 * 1024))
}
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Scope {
    wedding_plan_id: String,
    response_workspace_id: String,
}
async fn status(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Query(query): Query<Scope>,
) -> Result<Json<Value>, Error> {
    let user = authenticated_user(&state.db, &headers).await?;
    let scope = resolve_wedding_scope(
        &state.db,
        &user.id,
        &query.wedding_plan_id,
        &query.response_workspace_id,
    )
    .await?;
    let rows = sqlx::query("SELECT binding_id,state,expires_at::text AS expires_at FROM wedding_rsvp_whatsapp_bindings WHERE owner_user_id=$1 AND wedding_plan_id=$2 AND response_workspace_id=$3 AND delete_after_at>NOW() ORDER BY created_at DESC LIMIT 100")
        .bind(&scope.owner_user_id).bind(&scope.wedding_plan_id).bind(&scope.response_workspace_id).fetch_all(&state.db.pool).await.map_err(storage)?;
    Ok(Json(
        json!({"experimental":true,"inbound_ready":ready(&scope.response_workspace_id),"outbound_available":false,
        "message":"Automatic WhatsApp delivery is not connected. Continue using protected RSVP links; sharing a link in WhatsApp does not enable chat replies.",
        "bindings":rows.iter().map(|row| json!({"binding_id":row.get::<String,_>("binding_id"),"state":row.get::<String,_>("state"),"expires_at":row.get::<String,_>("expires_at")})).collect::<Vec<_>>() }),
    ))
}
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Prepare {
    wedding_plan_id: String,
    response_workspace_id: String,
    invitation_id: String,
    person_id: String,
    event_id: String,
    recipient_e164: String,
    consent_version: String,
    consent_confirmed: bool,
    expected_revision: i64,
}
fn attendance_request(
    plan: String,
    workspace: String,
    invitation: String,
    person: String,
    event: String,
    attendance: Attendance,
    revision: i64,
    key: String,
) -> RecordResponseRequest {
    RecordResponseRequest {
        wedding_plan_id: plan,
        response_workspace_id: workspace,
        invitation_id: invitation,
        person_id: person,
        event_id: event,
        attendance,
        expected_revision: revision,
        idempotency_key: key,
        answers: BTreeMap::new(),
        private_answer_question_ids: vec![],
        private_answers_ciphertext: None,
        encrypted_response_envelope: None,
        envelope_contract_version: None,
        complete: false,
        has_private_answers: false,
        contact_details: None,
        contact_details_authorized: false,
    }
}
async fn prepare(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(input): Json<Prepare>,
) -> Result<Json<Value>, Error> {
    let user = authenticated_user(&state.db, &headers).await?;
    let scope = resolve_wedding_scope(
        &state.db,
        &user.id,
        &input.wedding_plan_id,
        &input.response_workspace_id,
    )
    .await?;
    if !ready(&scope.response_workspace_id) {
        return Err(denied());
    }
    let approved_consent =
        std::env::var("OMNYID_WEDDING_RSVP_WHATSAPP_CONSENT_VERSION").unwrap_or_default();
    let template = std::env::var("OMNYID_WEDDING_RSVP_WHATSAPP_TEMPLATE_ID").unwrap_or_default();
    if !input.consent_confirmed
        || approved_consent.is_empty()
        || input.consent_version != approved_consent
        || approved_consent.len() > 128
        || template.is_empty()
        || template.len() > 128
        || !input.recipient_e164.starts_with('+')
        || !(9..=16).contains(&input.recipient_e164.len())
        || !input.recipient_e164[1..]
            .bytes()
            .all(|c| c.is_ascii_digit())
    {
        return Err(denied());
    }
    let request = attendance_request(
        scope.wedding_plan_id.clone(),
        scope.response_workspace_id.clone(),
        input.invitation_id.clone(),
        input.person_id.clone(),
        input.event_id.clone(),
        Attendance::Pending,
        input.expected_revision,
        "whatsapp-prepare-validation".into(),
    );
    let revision =
        responses::whatsapp_current_revision(&state.db, &scope.owner_user_id, &request).await?;
    if revision != input.expected_revision {
        return Err((
            StatusCode::CONFLICT,
            "Refresh the invitation before preparing WhatsApp.".into(),
        ));
    }
    let days = boundary::transport_retention_from_env()
        .ok_or_else(denied)?
        .days() as i32;
    let mut nonce = [0u8; 32];
    rand::rng().fill_bytes(&mut nonce);
    let nonce = hex::encode(nonce);
    let binding = format!("wa-binding-{}", ulid::Ulid::new());
    let encrypted = format!(
        "encrypted:v1:{}",
        crate::crypto::encrypt_secret(&input.recipient_e164, &encryption_key().ok_or_else(denied)?)
    );
    let sender = identity(&input.recipient_e164[1..])?;
    let mut tx = state.db.pool.begin().await.map_err(storage)?;
    sqlx::query("SELECT pg_advisory_xact_lock(hashtext($1))")
        .bind(format!("{}:{}", scope.owner_user_id, input.invitation_id))
        .execute(&mut *tx)
        .await
        .map_err(storage)?;
    sqlx::query("SELECT pg_advisory_xact_lock(hashtext($1))")
        .bind(format!("whatsapp-prepare:{}", scope.owner_user_id))
        .execute(&mut *tx)
        .await
        .map_err(storage)?;
    sqlx::query("DELETE FROM wedding_rsvp_whatsapp_bindings WHERE owner_user_id=$1 AND delete_after_at<NOW()").bind(&scope.owner_user_id).execute(&mut *tx).await.map_err(storage)?;
    sqlx::query("UPDATE wedding_rsvp_whatsapp_bindings SET state='expired' WHERE owner_user_id=$1 AND expires_at<=NOW() AND state IN ('pending','bound','confirmed')").bind(&scope.owner_user_id).execute(&mut *tx).await.map_err(storage)?;
    let count:i64 = sqlx::query_scalar("SELECT COUNT(*) FROM wedding_rsvp_whatsapp_bindings WHERE owner_user_id=$1 AND created_at>NOW()-INTERVAL '1 day'").bind(&scope.owner_user_id).fetch_one(&mut *tx).await.map_err(storage)?;
    if count >= 100 {
        return Err((
            StatusCode::TOO_MANY_REQUESTS,
            "Daily WhatsApp preparation limit reached.".into(),
        ));
    }
    sqlx::query("INSERT INTO wedding_rsvp_whatsapp_bindings (binding_id,owner_user_id,wedding_plan_id,response_workspace_id,invitation_id,person_id,event_id,binding_nonce_digest,sender_identity_digest,encrypted_recipient_e164,consent_version,consent_recorded_at,approved_template_id,approved_template_version,response_revision,expires_at,delete_after_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,NOW(),$12,'1',$13,NOW()+INTERVAL '1 hour',NOW()+make_interval(days=>$14))")
        .bind(&binding).bind(&scope.owner_user_id).bind(&scope.wedding_plan_id).bind(&scope.response_workspace_id).bind(&input.invitation_id).bind(&input.person_id).bind(&input.event_id).bind(digest(&nonce)).bind(sender).bind(encrypted).bind(approved_consent).bind(template).bind(revision).bind(days).execute(&mut *tx).await.map_err(|e| if e.as_database_error().is_some_and(|d| d.is_unique_violation()) {(StatusCode::CONFLICT,"Revoke the existing binding before preparing another.".into())}else{storage(e)})?;
    tx.commit().await.map_err(storage)?;
    Ok(Json(
        json!({"binding_id":binding,"enrolment_nonce":nonce,"expires_in_seconds":3600,"sent":false,"message":"Prepared only. No provider message has been sent."}),
    ))
}
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Revoke {
    wedding_plan_id: String,
    response_workspace_id: String,
    binding_id: String,
}
async fn revoke(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(input): Json<Revoke>,
) -> Result<Json<Value>, Error> {
    let user = authenticated_user(&state.db, &headers).await?;
    let scope = resolve_wedding_scope(
        &state.db,
        &user.id,
        &input.wedding_plan_id,
        &input.response_workspace_id,
    )
    .await?;
    let mut tx = state.db.pool.begin().await.map_err(storage)?;
    let row=sqlx::query("UPDATE wedding_rsvp_whatsapp_bindings SET state='revoked',revoked_at=NOW(),pending_choice=NULL,pending_revision=NULL WHERE binding_id=$1 AND owner_user_id=$2 AND wedding_plan_id=$3 AND response_workspace_id=$4 RETURNING binding_id")
        .bind(&input.binding_id).bind(&scope.owner_user_id).bind(&scope.wedding_plan_id).bind(&scope.response_workspace_id).fetch_optional(&mut *tx).await.map_err(storage)?;
    if row.is_none() {
        return Err(denied());
    }
    sqlx::query("UPDATE wedding_rsvp_whatsapp_outbox SET delivery_state='revoked',revoked_at=NOW() WHERE binding_id=$1 AND delivery_state IN ('queued','processing','paused')").bind(&input.binding_id).execute(&mut *tx).await.map_err(storage)?;
    tx.commit().await.map_err(storage)?;
    Ok(Json(json!({"revoked":true})))
}
async fn verify(
    Query(query): Query<std::collections::HashMap<String, String>>,
) -> Result<String, Error> {
    if !boundary::features_from_env().inbound {
        return Err(denied());
    }
    let expected = secret("OMNYID_WHATSAPP_WEBHOOK_VERIFY_TOKEN").ok_or_else(denied)?;
    let supplied = query
        .get("hub.verify_token")
        .map(String::as_bytes)
        .unwrap_or_default();
    if query.get("hub.mode").map(String::as_str) != Some("subscribe")
        || !bool::from(expected.as_bytes().ct_eq(supplied))
    {
        return Err(denied());
    }
    query
        .get("hub.challenge")
        .filter(|s| s.len() <= 256 && s.bytes().all(|b| b.is_ascii_digit()))
        .cloned()
        .ok_or_else(denied)
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub(super) struct ConfirmationProof {
    pub binding_id: String,
    pub sender_digest: String,
    pub fingerprint: String,
    pub timestamp: i64,
    pub phone_digest: String,
    pub body_digest: String,
}

// Called under the canonical invitation advisory lock, before replay or append.
pub(super) async fn lock_confirmation(
    tx: &mut Transaction<'_, Postgres>,
    owner: &str,
    request: &RecordResponseRequest,
    proof: &ConfirmationProof,
) -> Result<Value, Error> {
    let row=sqlx::query("SELECT pending_choice,pending_revision,last_provider_timestamp FROM wedding_rsvp_whatsapp_bindings WHERE binding_id=$1 AND owner_user_id=$2 AND wedding_plan_id=$3 AND response_workspace_id=$4 AND invitation_id=$5 AND person_id=$6 AND event_id=$7 AND sender_identity_digest=$8 AND state IN ('bound','confirmed') AND expires_at>NOW() AND delete_after_at>NOW() FOR UPDATE")
        .bind(&proof.binding_id).bind(owner).bind(&request.wedding_plan_id).bind(&request.response_workspace_id).bind(&request.invitation_id).bind(&request.person_id).bind(&request.event_id).bind(&proof.sender_digest).fetch_optional(&mut **tx).await.map_err(storage)?.ok_or_else(denied)?;
    if !ready(&request.response_workspace_id) {
        return Err(denied());
    }
    claim_receipt(tx, proof).await?;
    Ok(
        json!({"choice":row.get::<Option<String>,_>("pending_choice"),"revision":row.get::<Option<i64>,_>("pending_revision"),"timestamp":row.get::<i64,_>("last_provider_timestamp")}),
    )
}
pub(super) fn validate_confirmation(
    value: &Value,
    request: &RecordResponseRequest,
    proof: &ConfirmationProof,
) -> Result<(), Error> {
    let choice = match request.attendance {
        Attendance::Attending => "YES",
        Attendance::NotAttending => "NO",
        Attendance::Pending => "MAYBE",
    };
    if value["choice"].as_str() != Some(choice)
        || value["revision"].as_i64() != Some(request.expected_revision)
        || proof.timestamp < value["timestamp"].as_i64().unwrap_or(i64::MAX)
    {
        return Err((
            StatusCode::CONFLICT,
            "Confirm the current WhatsApp choice again.".into(),
        ));
    }
    Ok(())
}
pub(super) async fn commit_confirmation(
    tx: &mut Transaction<'_, Postgres>,
    proof: &ConfirmationProof,
    revision: i64,
) -> Result<(), Error> {
    sqlx::query("UPDATE wedding_rsvp_whatsapp_bindings SET state='confirmed',confirmed_at=NOW(),response_revision=$2,pending_choice=NULL,last_provider_timestamp=$3,updated_at=NOW() WHERE binding_id=$1")
        .bind(&proof.binding_id).bind(revision).bind(proof.timestamp).execute(&mut **tx).await.map_err(storage)?;
    finish_receipt(tx, proof).await?;
    // Acknowledgement intent is created in the same transaction as AFP. It stays
    // paused until an independently approved provider sender is connected.
    sqlx::query("INSERT INTO wedding_rsvp_whatsapp_outbox (outbox_id,binding_id,owner_user_id,wedding_plan_id,response_workspace_id,invitation_id,person_id,event_id,idempotency_key,approved_template_id,approved_template_version,delivery_state,delete_after_at) SELECT $2,binding_id,owner_user_id,wedding_plan_id,response_workspace_id,invitation_id,person_id,event_id,$3,approved_template_id,approved_template_version,'paused',delete_after_at FROM wedding_rsvp_whatsapp_bindings WHERE binding_id=$1 ON CONFLICT (owner_user_id,idempotency_key) DO NOTHING")
        .bind(&proof.binding_id).bind(format!("wa-ack-{}",ulid::Ulid::new())).bind(format!("wa-ack:{}",proof.fingerprint)).execute(&mut **tx).await.map_err(storage)?;
    Ok(())
}

async fn webhook(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    body: Bytes,
) -> Result<Json<Value>, Error> {
    if !boundary::features_from_env().inbound {
        return Err(denied());
    }
    let key = secret("OMNYID_WHATSAPP_APP_SECRET").ok_or_else(denied)?;
    let signature = headers
        .get("x-hub-signature-256")
        .and_then(|h| h.to_str().ok())
        .unwrap_or_default();
    if !boundary::webhook_signature_matches(key.as_bytes(), &body, signature) {
        return Err(denied());
    }
    let value: Value = serde_json::from_slice(&body)
        .map_err(|_| (StatusCode::BAD_REQUEST, "Invalid webhook.".into()))?;
    let account = std::env::var("OMNYID_WHATSAPP_BUSINESS_ACCOUNT_ID").unwrap_or_default();
    let phone = std::env::var("OMNYID_WHATSAPP_PHONE_NUMBER_ID").unwrap_or_default();
    if value["object"] != "whatsapp_business_account" || account.is_empty() || phone.is_empty() {
        return Err(denied());
    }
    let entries = value["entry"].as_array().ok_or_else(denied)?;
    if entries.len() > 10 {
        return Err(denied());
    }
    // Validate every envelope identity before processing any of this batch.
    for entry in entries {
        if entry["id"].as_str() != Some(account.as_str()) {
            return Err(denied());
        }
        let changes = entry["changes"].as_array().ok_or_else(denied)?;
        if changes.len() > 10 {
            return Err(denied());
        }
        for change in changes {
            if change["field"] != "messages"
                || change["value"]["metadata"]["phone_number_id"].as_str() != Some(phone.as_str())
                || change["value"]["messages"]
                    .as_array()
                    .is_some_and(|m| m.len() > 20)
            {
                return Err(denied());
            }
        }
    }
    let mut processed = 0;
    for entry in entries {
        if entry["id"].as_str() != Some(account.as_str()) {
            return Err(denied());
        }
        for change in entry["changes"]
            .as_array()
            .ok_or_else(denied)?
            .iter()
            .take(10)
        {
            let data = &change["value"];
            if data["metadata"]["phone_number_id"].as_str() != Some(phone.as_str()) {
                return Err(denied());
            }
            if let Some(messages) = data["messages"].as_array() {
                if messages.len() > 20 {
                    return Err(denied());
                }
                for message in messages {
                    match receive(&state.db, &phone, message).await {
                        Ok(true) => processed += 1,
                        Ok(false) => {}
                        Err((status, _)) if status.is_server_error() => {
                            return Err((status, "Webhook temporarily unavailable.".into()));
                        }
                        Err(_) => {} // No binding, tenant, identity or RSVP detail leaves this boundary.
                    }
                }
            }
        }
    }
    Ok(Json(json!({"received":true,"processed":processed})))
}

async fn receive(db: &crate::db::Db, phone: &str, message: &Value) -> Result<bool, Error> {
    if message["context"]["forwarded"] == true || message["context"]["frequently_forwarded"] == true
    {
        return Ok(false);
    }
    let text = match message["type"].as_str() {
        Some("text") => message["text"]["body"].as_str(),
        Some("interactive") => message["interactive"]["button_reply"]["id"]
            .as_str()
            .or_else(|| message["interactive"]["list_reply"]["id"].as_str()),
        _ => None,
    };
    let Some(text) = text.filter(|s| s.len() <= 110) else {
        return Ok(false);
    };
    let Some((nonce, command)) = text.trim().split_once(' ') else {
        return Ok(false);
    };
    if nonce.len() != 64 || !nonce.bytes().all(|c| c.is_ascii_hexdigit()) {
        return Ok(false);
    }
    let from = message["from"]
        .as_str()
        .filter(|s| (8..=15).contains(&s.len()) && s.bytes().all(|c| c.is_ascii_digit()))
        .ok_or_else(denied)?;
    let id = message["id"]
        .as_str()
        .filter(|s| !s.is_empty() && s.len() <= 256)
        .ok_or_else(denied)?;
    let timestamp = message["timestamp"]
        .as_str()
        .and_then(|s| s.parse::<i64>().ok())
        .ok_or_else(denied)?;
    let now = chrono::Utc::now().timestamp();
    if timestamp < now - 1800 || timestamp > now + 60 {
        return Ok(false);
    }
    let sender = identity(from)?;
    let fingerprint = boundary::provider_message_fingerprint(phone, id);
    let row=sqlx::query("SELECT binding_id,owner_user_id,wedding_plan_id,response_workspace_id,invitation_id,person_id,event_id,pending_revision FROM wedding_rsvp_whatsapp_bindings WHERE binding_nonce_digest=$1 AND sender_identity_digest=$2 AND state IN ('pending','bound','confirmed') AND expires_at>NOW() AND delete_after_at>NOW()")
        .bind(digest(nonce)).bind(&sender).fetch_optional(&db.pool).await.map_err(storage)?.ok_or_else(denied)?;
    let owner: String = row.get("owner_user_id");
    let workspace: String = row.get("response_workspace_id");
    if !ready(&workspace) {
        return Err(denied());
    }
    let binding: String = row.get("binding_id");
    let proof = ConfirmationProof {
        binding_id: binding.clone(),
        sender_digest: sender.clone(),
        fingerprint: fingerprint.clone(),
        timestamp,
        phone_digest: digest(phone),
        body_digest: digest(&message.to_string()),
    };
    let confirmation = command.trim().to_ascii_uppercase();
    let choice = boundary::parse_attendance_choice(
        confirmation
            .strip_prefix("CONFIRM ")
            .unwrap_or(&confirmation),
    );
    let Some(choice) = choice else {
        return Ok(false);
    };
    let attendance = match choice {
        boundary::WhatsappAttendanceChoice::Yes => Attendance::Attending,
        boundary::WhatsappAttendanceChoice::No => Attendance::NotAttending,
        boundary::WhatsappAttendanceChoice::Maybe => Attendance::Pending,
    };
    let mut request = attendance_request(
        row.get("wedding_plan_id"),
        workspace,
        row.get("invitation_id"),
        row.get("person_id"),
        row.get("event_id"),
        attendance,
        row.get::<Option<i64>, _>("pending_revision").unwrap_or(0),
        format!("wa:{}", fingerprint),
    );
    if confirmation.starts_with("CONFIRM ") {
        responses::record_whatsapp_response(db, &owner, request, proof).await?;
        return Ok(true);
    }
    let mut tx = db.pool.begin().await.map_err(storage)?;
    sqlx::query("SELECT pg_advisory_xact_lock(hashtext($1))")
        .bind(format!("{}:{}", owner, request.invitation_id))
        .execute(&mut *tx)
        .await
        .map_err(storage)?;
    if !claim_receipt(&mut tx, &proof).await? {
        return Ok(false);
    }
    request.expected_revision = responses::whatsapp_current_revision(db, &owner, &request).await?;
    let result=sqlx::query("UPDATE wedding_rsvp_whatsapp_bindings SET state='bound',bound_at=COALESCE(bound_at,NOW()),pending_choice=$2,pending_revision=$3,last_provider_timestamp=$4,updated_at=NOW() WHERE binding_id=$1 AND state IN ('pending','bound','confirmed') AND expires_at>NOW() AND last_provider_timestamp<$4")
        .bind(&binding).bind(choice.confirmation_text().trim_start_matches("CONFIRM ")).bind(request.expected_revision).bind(timestamp).execute(&mut *tx).await.map_err(storage)?;
    if result.rows_affected() == 1 {
        finish_receipt(&mut tx, &proof).await?;
        // This is a paused confirmation-prompt intent, never a provider send.
        sqlx::query("INSERT INTO wedding_rsvp_whatsapp_outbox (outbox_id,binding_id,owner_user_id,wedding_plan_id,response_workspace_id,invitation_id,person_id,event_id,idempotency_key,approved_template_id,approved_template_version,delivery_state,delete_after_at) SELECT $2,binding_id,owner_user_id,wedding_plan_id,response_workspace_id,invitation_id,person_id,event_id,$3,approved_template_id,approved_template_version,'paused',delete_after_at FROM wedding_rsvp_whatsapp_bindings WHERE binding_id=$1 ON CONFLICT (owner_user_id,idempotency_key) DO NOTHING")
          .bind(&binding).bind(format!("wa-confirm-{}",ulid::Ulid::new())).bind(format!("wa-confirm:{}",fingerprint)).execute(&mut *tx).await.map_err(storage)?;
    } else {
        return Ok(false);
    }
    tx.commit().await.map_err(storage)?;
    Ok(true)
}

// The receipt and canonical response share the same transaction. Failed writes
// leave no processed receipt, so provider retries cannot lose a response.
async fn claim_receipt(
    tx: &mut Transaction<'_, Postgres>,
    proof: &ConfirmationProof,
) -> Result<bool, Error> {
    let inserted=sqlx::query("INSERT INTO wedding_rsvp_whatsapp_webhook_receipts (receipt_id,binding_id,owner_user_id,wedding_plan_id,response_workspace_id,invitation_id,person_id,event_id,phone_number_id_digest,provider_message_fingerprint,body_digest,processing_state,delete_after_at) SELECT $2,binding_id,owner_user_id,wedding_plan_id,response_workspace_id,invitation_id,person_id,event_id,$3,$4,$5,'processing',delete_after_at FROM wedding_rsvp_whatsapp_bindings WHERE binding_id=$1 ON CONFLICT (provider_message_fingerprint) DO NOTHING")
 .bind(&proof.binding_id).bind(format!("wa-receipt-{}",ulid::Ulid::new())).bind(&proof.phone_digest).bind(&proof.fingerprint).bind(&proof.body_digest).execute(&mut **tx).await.map_err(storage)?;
    if inserted.rows_affected() == 1 {
        return Ok(true);
    }
    let existing=sqlx::query("SELECT binding_id,body_digest FROM wedding_rsvp_whatsapp_webhook_receipts WHERE provider_message_fingerprint=$1").bind(&proof.fingerprint).fetch_one(&mut **tx).await.map_err(storage)?;
    if existing.get::<String, _>("binding_id") != proof.binding_id
        || existing.get::<String, _>("body_digest") != proof.body_digest
    {
        return Err(denied());
    }
    Ok(false)
}
async fn finish_receipt(
    tx: &mut Transaction<'_, Postgres>,
    proof: &ConfirmationProof,
) -> Result<(), Error> {
    sqlx::query("UPDATE wedding_rsvp_whatsapp_webhook_receipts SET processing_state='processed',processed_at=NOW() WHERE provider_message_fingerprint=$1 AND binding_id=$2").bind(&proof.fingerprint).bind(&proof.binding_id).execute(&mut **tx).await.map_err(storage)?;
    sqlx::query("INSERT INTO wedding_rsvp_whatsapp_usage_counters (owner_user_id,wedding_plan_id,response_workspace_id,usage_day,inbound_processed_count) SELECT owner_user_id,wedding_plan_id,response_workspace_id,CURRENT_DATE,1 FROM wedding_rsvp_whatsapp_bindings WHERE binding_id=$1 ON CONFLICT (owner_user_id,wedding_plan_id,response_workspace_id,usage_day) DO UPDATE SET inbound_processed_count=wedding_rsvp_whatsapp_usage_counters.inbound_processed_count+1,updated_at=NOW()")
 .bind(&proof.binding_id).execute(&mut **tx).await.map_err(storage)?;
    Ok(())
}
