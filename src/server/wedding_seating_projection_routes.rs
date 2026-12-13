//! Canonical couple-side Wedding seating projections.
//!
//! Seating constraints, optimisation results and draft archive lifecycle
//! events remain the existing AFP messages. This route only selects the
//! canonical Wedding ledger, applies optimistic revisions and rejects every
//! other message shape.

use super::{
    AppState, RateLimitPolicy, auth::authenticated_user, authenticated_rate_limit_key,
    enforce_rate_limit, proto_to_app, status_to_http, store_private_app_message,
    wedding_scope::resolve_wedding_seating_scope,
};
use crate::message::AFPMessage;
use axum::{
    Json, Router,
    extract::{Query, State},
    http::{HeaderMap, StatusCode},
    routing::get,
};
use serde::Deserialize;
use serde_json::{Map, Value, json};
use std::{sync::Arc, time::Duration};

#[path = "wedding_seating_public_routes.rs"]
mod public_lookup;
#[path = "wedding_seating_import_routes.rs"]
mod import_review;
#[path = "wedding_seating_collaborator_projection.rs"]
mod collaborator_projection;

const SEATING_TAG: &str = "wedding_seating";
const PLAN_ARTIFACT_ID: &str = "wedding-seating-current-plan";
const CONSTRAINT_ARTIFACT_PREFIX: &str = "wedding-seating-constraint:";
const ARCHIVE_ARTIFACT_PREFIX: &str = "wedding-seating-draft-archive:";
const REVIEW_ARTIFACT_PREFIX: &str = "wedding-seating-change-review:";
const OUTPUT_RECEIPT_ARTIFACT_PREFIX: &str = "wedding-seating-output-receipt:";

pub(super) fn routes() -> Router<Arc<AppState>> {
    Router::new().merge(public_lookup::routes()).merge(import_review::routes()).route(
        "/wedding/seating/projections",
        get(list_http).post(store_http),
    )
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct SeatingProjectionQuery {
    wedding_plan_id: String,
    response_workspace_id: String,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct SeatingProjectionRequest {
    wedding_plan_id: String,
    response_workspace_id: String,
    expected_revision: i64,
    message: AFPMessage,
}

fn bad_request(message: &str) -> (StatusCode, String) {
    (StatusCode::BAD_REQUEST, message.to_string())
}

fn storage_error(error: sqlx::Error) -> (StatusCode, String) {
    tracing::warn!(error_kind = ?error.as_database_error().map(|value| value.kind()), "Wedding seating projection storage failed");
    (
        StatusCode::SERVICE_UNAVAILABLE,
        "Wedding seating changes could not be checked just now.".into(),
    )
}

fn string<'a>(value: &'a Value, key: &str) -> Option<&'a str> {
    value.get(key).and_then(Value::as_str).map(str::trim)
}

fn exact_scope(value: &Value, plan: &str, workspace: &str) -> bool {
    let value_plan = string(value, "wedding_plan_id").or_else(|| string(value, "weddingPlanId"));
    let value_workspace =
        string(value, "response_workspace_id").or_else(|| string(value, "responseWorkspaceId"));
    value_plan == Some(plan) && value_workspace == Some(workspace)
}

fn reference_matches(message: &AFPMessage, reference_type: &str, target: &str) -> bool {
    message.references.iter().any(|reference| {
        string(reference, "type") == Some(reference_type)
            && string(reference, "target") == Some(target)
    })
}

fn valid_venue_plan(value: Option<&Value>) -> bool {
    let Some(value) = value else { return true };
    if value.is_null() {
        return true;
    }
    let Some(plan) = value.as_object() else {
        return false;
    };
    let Some(calibration) = plan.get("calibration").and_then(Value::as_object) else {
        return false;
    };
    let bounded = |key: &str, minimum: f64, maximum: f64| {
        calibration
            .get(key)
            .and_then(Value::as_f64)
            .is_some_and(|number| number.is_finite() && number >= minimum && number <= maximum)
    };
    let attachment_id = plan.get("attachmentId").and_then(Value::as_str).unwrap_or("");
    let upload_message_id = plan
        .get("uploadMessageId")
        .and_then(Value::as_str)
        .unwrap_or("");
    let sha256 = plan.get("sha256").and_then(Value::as_str).unwrap_or("");
    let preview_url = plan
        .get("previewUrl")
        .and_then(Value::as_str)
        .unwrap_or("");
    let valid_room_dimensions = match plan.get("roomDimensionsMeters") {
        None | Some(Value::Null) => true,
        Some(Value::Object(room)) => {
            let bounded_dimension = |key: &str| {
                room.get(key)
                    .and_then(Value::as_f64)
                    .is_some_and(|number| number.is_finite() && (0.5..=500.0).contains(&number))
            };
            bounded_dimension("width")
                && bounded_dimension("length")
                && room.get("recordedAt")
                    .and_then(Value::as_str)
                    .is_some_and(|recorded_at| !recorded_at.trim().is_empty() && recorded_at.len() <= 80)
        }
        _ => false,
    };
    !attachment_id.is_empty()
        && attachment_id.len() <= 160
        && !upload_message_id.is_empty()
        && upload_message_id.len() <= 160
        && plan.get("imageAspectRatio").map_or(true, |_| bounded_number(plan, "imageAspectRatio", 0.05, 20.0))
        && sha256.len() == 64
        && sha256.chars().all(|value| value.is_ascii_hexdigit())
        && (preview_url.is_empty() || preview_url.starts_with("/attachments/"))
        && preview_url.len() <= 4096
        && bounded("startX", 0.0, 100.0)
        && bounded("startY", 0.0, 100.0)
        && bounded("endX", 0.0, 100.0)
        && bounded("endY", 0.0, 100.0)
        && calibration.get("confirmed").and_then(Value::as_bool) == Some(true)
        && bounded("knownDistanceMeters", 0.1, 500.0)
        && plan
            .get("planningThresholdMeters")
            .and_then(Value::as_f64)
            .is_some_and(|number| number.is_finite() && (0.2..=10.0).contains(&number))
        && plan.get("retentionLabel").and_then(Value::as_str)
            == Some("account_file_until_deleted")
        && valid_room_dimensions
}

fn bounded_number(record: &Map<String, Value>, key: &str, minimum: f64, maximum: f64) -> bool {
    record
        .get(key)
        .and_then(Value::as_f64)
        .is_some_and(|number| number.is_finite() && (minimum..=maximum).contains(&number))
}

fn bounded_text(record: &Map<String, Value>, key: &str, maximum: usize) -> bool {
    record
        .get(key)
        .and_then(Value::as_str)
        .is_some_and(|text| !text.trim().is_empty() && text.len() <= maximum)
}

fn valid_seating_geometry(content: &Value) -> bool {
    let Some(content) = content.as_object() else { return false };
    let valid_layout = content.get("table_layout").map_or(true, |value| {
        let Some(items) = value.as_array() else { return false };
        if items.len() > 80 { return false; }
        let mut ids = std::collections::HashSet::new();
        items.iter().all(|item| {
            let Some(record) = item.as_object() else { return false };
            let Some(id) = record.get("tableId").and_then(Value::as_str) else { return false };
            ids.insert(id) && !id.trim().is_empty() && id.len() <= 160
                && bounded_text(record, "label", 80)
                && matches!(record.get("shape").and_then(Value::as_str), Some("round" | "square" | "rectangle" | "head" | "sweetheart" | "oval" | "ceremony_row"))
                && record.get("widthMeters").map_or(true, |_| bounded_number(record, "widthMeters", 0.3, 30.0))
                && record.get("depthMeters").map_or(true, |_| bounded_number(record, "depthMeters", 0.3, 30.0))
                && record.get("layoutLocked").map_or(true, |v| v.is_boolean())
                && bounded_number(record, "capacity", 1.0, 40.0)
                && record.get("capacity").and_then(Value::as_i64).is_some()
                && bounded_number(record, "x", 0.0, 82.0)
                && bounded_number(record, "y", 0.0, 76.0)
                && matches!(record.get("rotation").and_then(Value::as_i64), Some(0 | 90 | 180 | 270))
        })
    });
    let valid_features = content.get("floor_features").map_or(true, |value| {
        let Some(items) = value.as_array() else { return false };
        if items.len() > 8 { return false; }
        let mut ids = std::collections::HashSet::new();
        items.iter().all(|item| {
            let Some(record) = item.as_object() else { return false };
            let Some(id) = record.get("id").and_then(Value::as_str) else { return false };
            ids.insert(id) && !id.trim().is_empty() && id.len() <= 160
                && bounded_text(record, "label", 80)
                && matches!(record.get("kind").and_then(Value::as_str), Some("venue_room" | "dance_floor" | "dj_booth" | "band_stage" | "bar" | "buffet" | "cake_table" | "gift_table" | "photo_booth" | "lounge" | "entrance" | "custom"))
                && bounded_number(record, "x", 0.0, 88.0)
                && bounded_number(record, "y", 0.0, 84.0)
                && record.get("widthMeters").map_or(true, |_| bounded_number(record, "widthMeters", 0.3, 30.0))
                && record.get("depthMeters").map_or(true, |_| bounded_number(record, "depthMeters", 0.3, 30.0))
                && bounded_number(record, "width", 8.0, 60.0)
                && bounded_number(record, "height", 8.0, 60.0)
                && matches!(record.get("rotation").and_then(Value::as_i64), Some(0 | 90 | 180 | 270))
        })
    });
    let valid_assignments = content.get("assignments").map_or(false, |value| {
        let Some(items) = value.as_array() else { return false };
        if items.len() > 1000 { return false; }
        let mut people = std::collections::HashSet::new();
        let mut chairs = std::collections::HashSet::new();
        items.iter().all(|item| {
            let Some(record) = item.as_object() else { return false };
            let Some(person_id) = record.get("personId").and_then(Value::as_str) else { return false };
            let Some(table_id) = record.get("tableId").and_then(Value::as_str) else { return false };
            if !people.insert(person_id) || person_id.trim().is_empty() || table_id.trim().is_empty() || person_id.len() > 160 || table_id.len() > 160 { return false; }
            match record.get("seatId") {
                None | Some(Value::Null) => true,
                Some(Value::String(seat_id)) => {
                    let prefix = format!("{table_id}:seat:");
                    let valid = seat_id.strip_prefix(&prefix)
                        .and_then(|ordinal| ordinal.parse::<u16>().ok())
                        .is_some_and(|ordinal| ordinal > 0 && ordinal <= 40);
                    valid && chairs.insert(seat_id)
                }
                _ => false,
            }
        })
    });
    valid_layout && valid_features && valid_assignments
}

fn seating_artifact_id(message: &AFPMessage) -> Option<String> {
    let kind = message.kind.as_deref().or(message.subtype.as_deref())?;
    match kind {
        "wedding_seating_optimization" => Some(PLAN_ARTIFACT_ID.into()),
        "wedding_seating_constraint" => string(&message.content, "constraint_id")
            .filter(|value| !value.is_empty())
            .map(|value| format!("{CONSTRAINT_ARTIFACT_PREFIX}{value}")),
        "wedding_seating_draft_archive" => string(&message.content, "seating_draft_fingerprint")
            .filter(|value| !value.is_empty())
            .map(|value| format!("{ARCHIVE_ARTIFACT_PREFIX}{value}")),
        "wedding_seating_change_review" => string(&message.content, "review_fingerprint")
            .filter(|value| !value.is_empty())
            .map(|value| format!("{REVIEW_ARTIFACT_PREFIX}{value}")),
        "wedding_seating_output_receipt" => {
            let fingerprint = string(&message.content, "source_seating_fingerprint")?;
            let output_kind = string(&message.content, "output_kind")?;
            Some(format!(
                "{OUTPUT_RECEIPT_ARTIFACT_PREFIX}{fingerprint}:{output_kind}"
            ))
        }
        _ => None,
    }
}

fn seating_revision(message: &AFPMessage) -> Option<i64> {
    let metadata = message.metadata.as_ref()?;
    metadata
        .get("seatingRevision")
        .or_else(|| metadata.get("seating_revision"))
        .and_then(Value::as_i64)
        .filter(|revision| *revision > 0)
}

fn current_artifact_revision(messages: &[AFPMessage], artifact_id: &str) -> i64 {
    messages
        .iter()
        .filter(|message| seating_artifact_id(message).as_deref() == Some(artifact_id))
        .map(|message| seating_revision(message).unwrap_or(1))
        .max()
        .unwrap_or(0)
}

fn is_seating_projection(message: &AFPMessage, plan: &str, workspace: &str) -> bool {
    let Some(kind) = message.kind.as_deref().or(message.subtype.as_deref()) else {
        return false;
    };
    if message.kind.as_deref() != Some(kind)
        || message.subtype.as_deref() != Some(kind)
        || string(&message.content, "ledger_kind") != Some(kind)
        || !matches!(
            kind,
            "wedding_seating_constraint"
                | "wedding_seating_optimization"
                | "wedding_seating_draft_archive"
                | "wedding_seating_change_review"
                | "wedding_seating_output_receipt"
        )
        || !message.supertags.iter().any(|tag| tag == SEATING_TAG)
        || !exact_scope(
            message.metadata.as_ref().unwrap_or(&Value::Null),
            plan,
            workspace,
        )
        || !reference_matches(message, "wedding_plan", plan)
        || !reference_matches(message, "response_workspace", workspace)
    {
        return false;
    }

    match kind {
        "wedding_seating_constraint" => {
            let constraint_kind = string(&message.content, "constraint_kind").unwrap_or("");
            let strength = string(&message.content, "strength").unwrap_or("preferred");
            let status = string(&message.content, "constraint_status").unwrap_or("active");
            let instruction = string(&message.content, "instruction").unwrap_or("");
            let private_note = string(&message.content, "private_note").unwrap_or("");
            string(&message.content, "constraint_id").is_some()
                && matches!(
                    constraint_kind,
                    "keep_apart"
                        | "sit_together"
                        | "prefer_near"
                        | "near_accessible_route"
                        | "away_from_speakers"
                        | "near_exit"
                        | "prefer_together"
                        | "prefer_quiet"
                        | "social_group_together"
                )
                && matches!(strength, "required" | "preferred")
                && matches!(status, "active" | "retired")
                && !instruction.is_empty()
                && instruction.chars().count() <= 500
                && private_note.chars().count() <= 500
        }
        "wedding_seating_optimization" => {
            // An empty assignments array is a deliberate first/cleared room,
            // not a malformed projection. This lets a couple save a measured
            // venue or a blank canvas before allocating any guests.
            string(&message.content, "assignment_fingerprint").is_some()
                && message
                    .content
                    .get("assignments")
                    .and_then(Value::as_array)
                    .is_some()
                && valid_seating_geometry(&message.content)
                && valid_venue_plan(message.content.get("venue_plan"))
        }
        "wedding_seating_draft_archive" => {
            let action = string(&message.content, "archive_action").unwrap_or("hide");
            string(&message.content, "seating_draft_fingerprint").is_some()
                && matches!(action, "hide" | "restore")
        }
        "wedding_seating_change_review" => {
            let action = string(&message.content, "review_action").unwrap_or("");
            string(&message.content, "review_fingerprint").is_some()
                && string(&message.content, "base_seating_fingerprint").is_some()
                && matches!(action, "acknowledged" | "reopen")
        }
        "wedding_seating_output_receipt" => {
            let output_kind = string(&message.content, "output_kind").unwrap_or("");
            string(&message.content, "source_seating_fingerprint").is_some()
                && string(&message.content, "generated_at").is_some()
                && string(&message.content, "output_action") == Some("downloaded")
                && matches!(
                    output_kind,
                    "alphabetical_finder" | "place_cards" | "caterer_counts" | "venue_layout"
                )
        }
        _ => false,
    }
}

fn attributed_metadata(
    current: Option<Value>,
    owner_user_id: &str,
    actor_user_id: &str,
    artifact_id: &str,
    revision: i64,
) -> Value {
    let mut metadata = current
        .and_then(|value| value.as_object().cloned())
        .unwrap_or_else(Map::new);
    metadata.insert("ownerUserId".into(), Value::String(owner_user_id.into()));
    metadata.insert("actorUserId".into(), Value::String(actor_user_id.into()));
    metadata.insert(
        "seatingArtifactId".into(),
        Value::String(artifact_id.into()),
    );
    metadata.insert("seatingRevision".into(), Value::Number(revision.into()));
    Value::Object(metadata)
}

async fn canonical_messages(
    state: &AppState,
    owner_user_id: &str,
    plan: &str,
    workspace: &str,
    limit: i64,
) -> Result<Vec<AFPMessage>, (StatusCode, String)> {
    canonical_messages_filtered(state, owner_user_id, plan, workspace, limit, None).await
}

async fn canonical_messages_filtered(
    state: &AppState,
    owner_user_id: &str,
    plan: &str,
    workspace: &str,
    limit: i64,
    kind_filter: Option<&str>,
) -> Result<Vec<AFPMessage>, (StatusCode, String)> {
    state
        .db
        .list_private_messages_by_supertags(
            owner_user_id,
            &[SEATING_TAG.to_string()],
            kind_filter,
            true,
            limit,
            0,
        )
        .await
        .map_err(storage_error)
        .map(|messages| {
            messages
                .into_iter()
                .map(proto_to_app)
                .filter(|message| is_seating_projection(message, plan, workspace))
                .collect()
        })
}

async fn list_http(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Query(query): Query<SeatingProjectionQuery>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let actor = authenticated_user(&state.db, &headers).await?;
    let scope = resolve_wedding_seating_scope(
        &state.db,
        &actor.id,
        &query.wedding_plan_id,
        &query.response_workspace_id,
    )
    .await?;
    state
        .db
        .ensure_user_private_schema(&scope.owner_user_id)
        .await
        .map_err(storage_error)?;
    let messages = canonical_messages_filtered(
        &state,
        &scope.owner_user_id,
        &scope.wedding_plan_id,
        &scope.response_workspace_id,
        251,
        matches!(scope.role.as_str(), "seating_viewer" | "seating_editor").then_some("wedding_seating_optimization"),
    )
    .await?;
    let visible = messages.into_iter().filter_map(|message| collaborator_projection::project(message, &scope.role)).collect::<Vec<_>>();
    let has_more = visible.len() > 250;
    let messages = visible.into_iter().take(250).collect::<Vec<_>>();
    let count = messages.len();
    Ok(Json(json!({
        "messages": messages,
        "count": count,
        "limit": 250,
        "offset": 0,
        "next_offset": if has_more { Some(250) } else { None },
        "has_more": has_more,
        "tags": [SEATING_TAG],
        "resolved_tags": [SEATING_TAG],
        "match": "all",
        "hierarchy_requested": false,
        "hierarchy_expanded": false
    })))
}

async fn store_http(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(mut request): Json<SeatingProjectionRequest>,
) -> Result<Json<Value>, (StatusCode, String)> {
    enforce_rate_limit(
        &state,
        authenticated_rate_limit_key("wedding_seating_projection", &headers),
        RateLimitPolicy {
            max_requests: 45,
            window: Duration::from_secs(60),
        },
    )
    .await?;
    let actor = authenticated_user(&state.db, &headers).await?;
    let scope = resolve_wedding_seating_scope(
        &state.db,
        &actor.id,
        &request.wedding_plan_id,
        &request.response_workspace_id,
    )
    .await?;
    if scope.role == "seating_viewer" {
        return Err((
            StatusCode::FORBIDDEN,
            "This seating collaborator has view-only access.".into(),
        ));
    }
    if scope.role == "seating_editor" && request.message.kind.as_deref() != Some("wedding_seating_optimization") {
        return Err((StatusCode::FORBIDDEN, "Only the couple can change private seating rules and sharing records.".into()));
    }
    if !is_seating_projection(
        &request.message,
        &scope.wedding_plan_id,
        &scope.response_workspace_id,
    ) {
        return Err(bad_request(
            "Only this Wedding's seating constraints, plans, change reviews or draft archive changes can be saved here.",
        ));
    }
    if request.expected_revision < 0 {
        return Err(bad_request("Seating expected revision cannot be negative."));
    }
    let artifact_id = seating_artifact_id(&request.message)
        .ok_or_else(|| bad_request("A seating artifact id is required."))?;
    state
        .db
        .ensure_user_private_schema(&scope.owner_user_id)
        .await
        .map_err(storage_error)?;
    let lock_key = format!(
        "wedding-seating:{}:{}:{}:{}",
        scope.owner_user_id, scope.wedding_plan_id, scope.response_workspace_id, artifact_id
    );
    let mut lock = state.db.pool.begin().await.map_err(storage_error)?;
    sqlx::query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))")
        .bind(&lock_key)
        .execute(&mut *lock)
        .await
        .map_err(storage_error)?;
    let messages = canonical_messages(
        &state,
        &scope.owner_user_id,
        &scope.wedding_plan_id,
        &scope.response_workspace_id,
        1000,
    )
    .await?;
    let current_revision = current_artifact_revision(&messages, &artifact_id);
    if request.expected_revision != current_revision {
        return Err((
            StatusCode::CONFLICT,
            format!(
                "wedding_seating_revision_conflict: expected {}, current {}. This shared seating plan changed elsewhere; refresh and review it before saving again.",
                request.expected_revision, current_revision
            ),
        ));
    }
    let next_revision = current_revision + 1;
    request.message.metadata = Some(attributed_metadata(
        request.message.metadata,
        &scope.owner_user_id,
        &actor.id,
        &artifact_id,
        next_revision,
    ));
    // The AFP validator requires a ULID message id. Mint it server-side so
    // applying an older draft again always appends instead of replaying its
    // original deterministic client id.
    request.message.id = ulid::Ulid::new().to_string();
    let message_id = request.message.id.clone();
    store_private_app_message(
        &state.db,
        &state.metrics,
        &state.relay_tx,
        &scope.owner_user_id,
        request.message,
    )
    .await
    .map_err(status_to_http)?;
    lock.commit().await.map_err(storage_error)?;
    Ok(Json(json!({
        "success": true,
        "message_id": message_id,
        "owner_user_id": scope.owner_user_id,
        "actor_user_id": actor.id,
        "artifact_id": artifact_id,
        "revision": next_revision
    })))
}

#[cfg(test)]
mod tests {
    use super::*;
    fn message(kind: &str) -> AFPMessage {
        let content = match kind {
            "wedding_seating_constraint" => json!({
                "ledger_kind": kind,
                "constraint_id": "keep-apart-one-two",
                "constraint_kind": "keep_apart",
                "instruction": "Keep one away from two"
            }),
            "wedding_seating_draft_archive" => json!({
                "ledger_kind": kind,
                "seating_draft_fingerprint": "one:table-1",
                "archive_action": "hide"
            }),
            "wedding_seating_change_review" => json!({
                "ledger_kind": kind,
                "review_fingerprint": "review-one",
                "base_seating_fingerprint": "one:table-1",
                "change_ids": ["confirmed_unseated:two:unseated"],
                "review_action": "acknowledged"
            }),
            "wedding_seating_output_receipt" => json!({
                "ledger_kind": kind,
                "source_seating_fingerprint": "one:table-1",
                "output_kind": "venue_layout",
                "output_action": "downloaded",
                "generated_at": "2026-11-25T04:00:00Z"
            }),
            _ => json!({
                "ledger_kind": kind,
                "assignment_fingerprint": "one:table-1",
                "assignments": [{"personId":"one","tableId":"table-1"}]
            }),
        };
        AFPMessage {
            kind: Some(kind.into()),
            subtype: Some(kind.into()),
            supertags: vec![SEATING_TAG.into()],
            content,
            metadata: Some(json!({
                "weddingPlanId":"plan-one",
                "responseWorkspaceId":"workspace-one"
            })),
            references: vec![
                json!({"type":"wedding_plan","target":"plan-one"}),
                json!({"type":"response_workspace","target":"workspace-one"}),
            ],
            ..AFPMessage::default()
        }
    }

    #[test]
    fn accepts_only_existing_seating_shapes_in_the_exact_scope() {
        for kind in [
            "wedding_seating_constraint",
            "wedding_seating_optimization",
            "wedding_seating_draft_archive",
            "wedding_seating_change_review",
            "wedding_seating_output_receipt",
        ] {
            assert!(is_seating_projection(
                &message(kind),
                "plan-one",
                "workspace-one"
            ));
            assert!(!is_seating_projection(
                &message(kind),
                "plan-one",
                "guessed"
            ));
        }
        assert!(!is_seating_projection(
            &message("wedding_decision_selection"),
            "plan-one",
            "workspace-one"
        ));
    }

    #[test]
    fn derives_revisions_per_seating_artifact() {
        let legacy = message("wedding_seating_optimization");
        let mut revision_two = message("wedding_seating_optimization");
        revision_two.metadata.as_mut().unwrap()["seatingRevision"] = json!(2);
        let archive = message("wedding_seating_draft_archive");
        assert_eq!(current_artifact_revision(&[], PLAN_ARTIFACT_ID), 0);
        assert_eq!(
            current_artifact_revision(&[legacy.clone()], PLAN_ARTIFACT_ID),
            1
        );
        assert_eq!(
            current_artifact_revision(&[legacy, revision_two, archive], PLAN_ARTIFACT_ID),
            2
        );
    }

    #[test]
    fn rejects_malformed_constraint_fields() {
        let mut invalid_kind = message("wedding_seating_constraint");
        invalid_kind.content["constraint_kind"] = json!("infer_feud");
        assert!(!is_seating_projection(
            &invalid_kind,
            "plan-one",
            "workspace-one"
        ));

        let mut invalid_status = message("wedding_seating_constraint");
        invalid_status.content["constraint_status"] = json!("deleted");
        assert!(!is_seating_projection(
            &invalid_status,
            "plan-one",
            "workspace-one"
        ));
    }

    #[test]
    fn calibrated_plan_requires_explicit_scale_confirmation_and_no_compliance_flag() {
        let plan = json!({
            "attachmentId": "attachment-one",
            "uploadMessageId": "message-one",
            "sha256": "a".repeat(64),
            "previewUrl": "/attachments/attachment-one?token=private",
            "calibration": {
                "startX": 10.0, "startY": 10.0, "endX": 50.0, "endY": 10.0,
                "knownDistanceMeters": 8.0, "confirmed": true
            },
            "planningThresholdMeters": 1.2,
            "retentionLabel": "account_file_until_deleted"
        });
        assert!(valid_venue_plan(Some(&plan)));
        let mut unconfirmed = plan.clone();
        unconfirmed["calibration"]["confirmed"] = json!(false);
        assert!(!valid_venue_plan(Some(&unconfirmed)));
        let mut guessed_url = plan.clone();
        guessed_url["previewUrl"] = json!("https://public.example/plan.png");
        assert!(!valid_venue_plan(Some(&guessed_url)));
        assert!(plan.get("compliant").is_none());
        let mut dimensioned = plan.clone();
        dimensioned["roomDimensionsMeters"] = json!({ "width": 18.0, "length": 11.0, "recordedAt": "2026-12-04T00:00:00Z" });
        assert!(valid_venue_plan(Some(&dimensioned)));
        dimensioned["roomDimensionsMeters"]["width"] = json!(0.2);
        assert!(!valid_venue_plan(Some(&dimensioned)));
    }

    #[test]
    fn accepts_an_explicit_empty_assignment_plan_but_not_a_missing_assignment_array() {
        let mut empty = message("wedding_seating_optimization");
        empty.content["assignments"] = json!([]);
        assert!(is_seating_projection(&empty, "plan-one", "workspace-one"));
        empty.content.as_object_mut().unwrap().remove("assignments");
        assert!(!is_seating_projection(&empty, "plan-one", "workspace-one"));
    }

    #[test]
    fn rejects_malformed_or_conflicting_canvas_geometry_before_persistence() {
        let mut valid = message("wedding_seating_optimization");
        valid.content["table_layout"] = json!([{
            "tableId": "table-1", "label": "Round one", "shape": "round",
            "capacity": 10, "x": 20.0, "y": 30.0, "rotation": 0
        }]);
        valid.content["floor_features"] = json!([{
            "id": "dance", "label": "Dance floor", "kind": "dance_floor",
            "x": 40.0, "y": 40.0, "width": 25.0, "height": 20.0, "rotation": 90
        }]);
        assert!(is_seating_projection(&valid, "plan-one", "workspace-one"));

        let mut outside_room = valid.clone();
        outside_room.content["table_layout"][0]["x"] = json!(99.0);
        assert!(!is_seating_projection(&outside_room, "plan-one", "workspace-one"));

        let mut duplicate_guest = valid.clone();
        duplicate_guest.content["assignments"] = json!([
            {"personId":"one", "tableId":"table-1", "seatId":"table-1:seat:1"},
            {"personId":"one", "tableId":"table-1", "seatId":"table-1:seat:2"}
        ]);
        assert!(!is_seating_projection(&duplicate_guest, "plan-one", "workspace-one"));

        let mut duplicate_chair = valid;
        duplicate_chair.content["assignments"] = json!([
            {"personId":"one", "tableId":"table-1", "seatId":"table-1:seat:1"},
            {"personId":"two", "tableId":"table-1", "seatId":"table-1:seat:1"}
        ]);
        assert!(!is_seating_projection(&duplicate_chair, "plan-one", "workspace-one"));
    }
}
