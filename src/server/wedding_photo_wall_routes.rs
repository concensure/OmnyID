//! Authenticated owner/co-owner API for the AFP-backed private Photo Wall.

use std::{sync::Arc, time::Instant};

use axum::{
    Json, Router,
    extract::{Query, State},
    http::{HeaderMap, StatusCode},
    routing::{get, post},
};
use serde::Deserialize;
use serde_json::{Value, json};
use sha2::{Digest, Sha256};
use ulid::Ulid;

use crate::{
    db::{
        PREVIEW_WALL_BYTES as DB_PREVIEW_WALL_BYTES, PhotoWallEventAppendError,
        PhotoWallReservationError, PhotoWallReservationRequest, UPGRADED_WALL_BYTES,
    },
    message::AFPMessage,
    server::wedding_photo_wall_features::{
        PhotoWallFeatures, from_env as photo_wall_features, public_sharing_available,
    },
    wedding_photo_wall::{
        CommandMeta, PHOTO_WALL_SCHEMA_VERSION, PhotoWallEvent, PhotoWallEventKind,
        PhotoWallProjection, PhotoWallScope, QualityAuthority, replay_photo_wall,
    },
};

use super::{
    AppState, auth::authenticated_user, billing::storage_policy_for_account,
    file_upload_routes::build_download_url, proto_to_app, wedding_scope::resolve_wedding_scope,
};

const WALL_TAG: &str = "wedding_photo_wall";
const PREVIEW_WALL_BYTES: u64 = 1_000_000;

fn upload_purpose(quality: QualityAuthority) -> &'static str {
    match quality {
        QualityAuthority::Preview => "wedding_photo_wall_preview",
        QualityAuthority::Zoom => "wedding_photo_wall_zoom",
    }
}

fn wall_allowance_bytes(policy: super::billing::StoragePolicy, features: PhotoWallFeatures) -> i64 {
    if features.zoom && policy.quota_bytes >= UPGRADED_WALL_BYTES {
        UPGRADED_WALL_BYTES
    } else {
        DB_PREVIEW_WALL_BYTES
    }
}

fn zoom_allowed(policy: super::billing::StoragePolicy, features: PhotoWallFeatures) -> bool {
    wall_allowance_bytes(policy, features) == UPGRADED_WALL_BYTES
}

fn require_wall_enabled(features: PhotoWallFeatures) -> Result<(), (StatusCode, String)> {
    features.wall.then_some(()).ok_or((
        StatusCode::NOT_FOUND,
        "Photo Wall is not enabled for this environment.".into(),
    ))
}

fn reservation_error(error: PhotoWallReservationError) -> (StatusCode, String) {
    match error {
        PhotoWallReservationError::Capacity => (
            StatusCode::INSUFFICIENT_STORAGE,
            "Photo Wall capacity changed. Refresh and try again.".into(),
        ),
        PhotoWallReservationError::Conflict => (
            StatusCode::CONFLICT,
            "Photo Wall import conflicts with an earlier request. Refresh and try again.".into(),
        ),
        PhotoWallReservationError::InvalidRequest => {
            (StatusCode::BAD_REQUEST, "Invalid Photo Wall import.".into())
        }
        PhotoWallReservationError::Sql(_) => (
            StatusCode::SERVICE_UNAVAILABLE,
            "Photo Wall capacity is unavailable right now. Please retry.".into(),
        ),
    }
}

fn event_append_error(error: PhotoWallEventAppendError) -> (StatusCode, String) {
    match error {
        PhotoWallEventAppendError::Conflict => (
            StatusCode::CONFLICT,
            "This Photo Wall changed. Refresh and try again.".into(),
        ),
        PhotoWallEventAppendError::InvalidRequest => {
            (StatusCode::BAD_REQUEST, "Invalid Photo Wall update.".into())
        }
        PhotoWallEventAppendError::Sql(_) => (
            StatusCode::SERVICE_UNAVAILABLE,
            "Photo Wall is unavailable right now. Please retry.".into(),
        ),
    }
}

fn reservation_id(owner: &str, operation: &str) -> String {
    format!(
        "pw-{}",
        hex::encode(Sha256::digest(format!("{owner}:{operation}").as_bytes()))
    )
}

fn removal_settlement_id(owner: &str, operation: &str) -> String {
    format!(
        "pw-remove-{}",
        hex::encode(Sha256::digest(format!("{owner}:{operation}").as_bytes()))
    )
}

/// AFP transport threads are ULID-addressed. The Wedding scope remains in the
/// event content and metadata; a human-readable plan ID is not a valid AFP
/// thread ID and must never be used here.
fn event_thread_id() -> String {
    Ulid::new().to_string()
}

fn replacement_settlement_id(owner: &str, operation: &str) -> String {
    format!(
        "pw-replace-{}",
        hex::encode(Sha256::digest(format!("{owner}:{operation}").as_bytes()))
    )
}

fn projection_before_event(
    events: &[PhotoWallEvent],
    event: &PhotoWallEvent,
) -> Result<PhotoWallProjection, (StatusCode, String)> {
    let preceding: Vec<_> = events
        .iter()
        .filter(|candidate| candidate.sequence < event.sequence)
        .cloned()
        .collect();
    replay_photo_wall(&preceding).map_err(|_| {
        (
            StatusCode::CONFLICT,
            "This Photo Wall change needs a refresh before it can be retried.".into(),
        )
    })
}

async fn remove_retired_rendition_attachment(
    state: &AppState,
    scope: &super::wedding_scope::WeddingScope,
    object_ref: &str,
    quality: QualityAuthority,
) -> Result<(), (StatusCode, String)> {
    let Some(attachment) = state
        .db
        .private_photo_wall_attachment(&scope.owner_user_id, object_ref, upload_purpose(quality))
        .await
        .map_err(database_error)?
    else {
        return Ok(());
    };
    super::file_upload_routes::delete_uploaded_file(
        &attachment.storage_backend,
        &attachment.storage_key,
    )
    .await
    .map_err(|_| {
        (
            StatusCode::BAD_GATEWAY,
            "The retired rendition could not be removed from private storage. Please retry.".into(),
        )
    })?;
    state
        .db
        .delete_private_attachment_by_id(&scope.owner_user_id, &attachment.id)
        .await
        .map_err(database_error)?;
    Ok(())
}

/// An immutable AFP mutation may be stored before its operational capacity work
/// finishes. Retrying the same idempotency key completes its reservation or
/// retired-preview cleanup exactly once. A missing import reservation belongs to
/// an event created before reservations were introduced and is left unchanged.
async fn finalise_replayed_wall_operation(
    state: &AppState,
    scope: &super::wedding_scope::WeddingScope,
    event: &PhotoWallEvent,
    events: &[PhotoWallEvent],
) -> Result<(), (StatusCode, String)> {
    match &event.kind {
        PhotoWallEventKind::PhotoCommitted { photo } => {
            let bytes = i64::try_from(photo.variant.charged_bytes)
                .map_err(|_| (StatusCode::BAD_REQUEST, "Rendition is too large.".into()))?;
            let id = reservation_id(&scope.owner_user_id, &event.command.idempotency_key);
            match state
                .db
                .wedding_photo_wall_reservation_state(&scope.owner_user_id, &id)
                .await
                .map_err(reservation_error)?
            {
                None => Ok(()),
                Some(ref reservation_state) if reservation_state == "committed" => Ok(()),
                Some(reservation_state) if reservation_state == "active" => state
                    .db
                    .commit_wedding_photo_wall_reservation(&scope.owner_user_id, &id, bytes, 1)
                    .await
                    .map_err(reservation_error),
                Some(_) => Err((
                    StatusCode::CONFLICT,
                    "This Photo Wall import needs a refresh before it can be retried.".into(),
                )),
            }
        }
        PhotoWallEventKind::PhotoRemoved { photo_id } => {
            let previous = projection_before_event(events, event)?;
            let removed = previous
                .photos
                .iter()
                .find(|photo| photo.photo_id == *photo_id)
                .cloned()
                .ok_or_else(|| {
                    (
                        StatusCode::CONFLICT,
                        "This Photo Wall removal needs a refresh before it can be retried.".into(),
                    )
                })?;
            remove_retired_rendition_attachment(
                state,
                scope,
                &removed.active_variant.object_ref,
                removed.active_variant.quality,
            )
            .await?;
            let removed_bytes =
                i64::try_from(removed.active_variant.charged_bytes).map_err(|_| {
                    (
                        StatusCode::CONFLICT,
                        "Invalid stored rendition size.".into(),
                    )
                })?;
            state
                .db
                .settle_wedding_photo_wall_preview_removal(
                    &scope.owner_user_id,
                    &previous.wall_id,
                    &removal_settlement_id(&scope.owner_user_id, &event.command.idempotency_key),
                    removed_bytes,
                )
                .await
                .map_err(reservation_error)
        }
        PhotoWallEventKind::PhotoReplaced { photo_id, variant } => {
            let previous = projection_before_event(events, event)?;
            let retired = previous
                .photos
                .iter()
                .find(|photo| photo.photo_id == *photo_id)
                .cloned()
                .ok_or_else(|| {
                    (
                        StatusCode::CONFLICT,
                        "This Photo Wall replacement needs a refresh before it can be retried."
                            .into(),
                    )
                })?;
            remove_retired_rendition_attachment(
                state,
                scope,
                &retired.active_variant.object_ref,
                retired.active_variant.quality,
            )
            .await?;
            let old_bytes = i64::try_from(retired.active_variant.charged_bytes).map_err(|_| {
                (
                    StatusCode::CONFLICT,
                    "Invalid stored rendition size.".into(),
                )
            })?;
            let new_bytes = i64::try_from(variant.charged_bytes)
                .map_err(|_| (StatusCode::BAD_REQUEST, "Rendition is too large.".into()))?;
            if new_bytes > old_bytes {
                let reservation_id =
                    reservation_id(&scope.owner_user_id, &event.command.idempotency_key);
                match state
                    .db
                    .wedding_photo_wall_reservation_state(&scope.owner_user_id, &reservation_id)
                    .await
                    .map_err(reservation_error)?
                {
                    Some(ref reservation_state) if reservation_state == "committed" => Ok(()),
                    Some(reservation_state) if reservation_state == "active" => state
                        .db
                        .commit_wedding_photo_wall_reservation(
                            &scope.owner_user_id,
                            &reservation_id,
                            new_bytes - old_bytes,
                            0,
                        )
                        .await
                        .map_err(reservation_error),
                    _ => Err((
                        StatusCode::CONFLICT,
                        "This Photo Wall replacement needs a refresh before it can be retried."
                            .into(),
                    )),
                }
            } else if old_bytes > new_bytes {
                state
                    .db
                    .settle_wedding_photo_wall_preview_replacement_reduction(
                        &scope.owner_user_id,
                        &previous.wall_id,
                        &replacement_settlement_id(
                            &scope.owner_user_id,
                            &event.command.idempotency_key,
                        ),
                        old_bytes - new_bytes,
                    )
                    .await
                    .map_err(reservation_error)
            } else {
                Ok(())
            }
        }
        _ => Ok(()),
    }
}

pub(super) fn routes() -> Router<Arc<AppState>> {
    Router::new().route("/wedding/photo-wall", get(get_wall).post(append_event))
        .route("/wedding/photo-wall/sharing", post(set_sharing))
        .route("/wedding/photo-wall/shared", post(shared_wall))
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct WallQuery {
    wedding_plan_id: String,
    response_workspace_id: String,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct WallCommand {
    wedding_plan_id: String,
    response_workspace_id: String,
    expected_revision: u64,
    idempotency_key: String,
    kind: PhotoWallEventKind,
}

fn database_error(error: sqlx::Error) -> (StatusCode, String) {
    tracing::warn!(error_kind = ?error.as_database_error().map(|item| item.kind()), "Photo Wall AFP lookup failed");
    (
        StatusCode::SERVICE_UNAVAILABLE,
        "Photo Wall is unavailable right now. Please retry.".into(),
    )
}

async fn scoped_events(
    state: &AppState,
    scope: &super::wedding_scope::WeddingScope,
) -> Result<Vec<PhotoWallEvent>, (StatusCode, String)> {
    state
        .db
        .ensure_user_private_schema(&scope.owner_user_id)
        .await
        .map_err(database_error)?;
    let messages = state
        .db
        .list_wedding_photo_wall_events(
            &scope.owner_user_id,
            &scope.wedding_plan_id,
            &scope.response_workspace_id,
        )
        .await
        .map_err(database_error)?;
    Ok(messages
        .into_iter()
        .map(proto_to_app)
        .filter_map(|message| {
            if message.kind.as_deref() != Some("wedding_photo_wall_event") {
                return None;
            }
            let event: PhotoWallEvent = serde_json::from_value(message.content).ok()?;
            (event.scope.owner_user_id == scope.owner_user_id
                && event.scope.wedding_plan_id == scope.wedding_plan_id
                && event.scope.response_workspace_id == scope.response_workspace_id)
                .then_some(event)
        })
        .collect())
}

fn replay(events: &[PhotoWallEvent]) -> Result<Option<PhotoWallProjection>, (StatusCode, String)> {
    if events.is_empty() {
        return Ok(None);
    }
    replay_photo_wall(events).map(Some).map_err(|_| {
        (
            StatusCode::CONFLICT,
            "Photo Wall needs a refresh before it can be updated.".into(),
        )
    })
}

async fn response(
    state: &AppState,
    scope: &super::wedding_scope::WeddingScope,
    events: &[PhotoWallEvent],
    allowance_bytes: i64,
    zoom_available: bool,
    features: PhotoWallFeatures,
) -> Result<Value, (StatusCode, String)> {
    let Some(wall) = replay(events)? else {
        return Ok(
            json!({"wall": Value::Null, "media": {}, "wall_allowance_bytes": allowance_bytes, "zoom_available": zoom_available, "conversion_available": features.conversion, "link_import_available": features.link_import, "sharing_available": public_sharing_available(features), "storage_disclosure": "Private storage — encrypted sharing is not available yet."}),
        );
    };
    let link_sharing_enabled: bool = sqlx::query_scalar("SELECT EXISTS(SELECT 1 FROM wedding_photo_wall_links WHERE owner_user_id=$1 AND wedding_plan_id=$2 AND response_workspace_id=$3 AND enabled AND expires_at>NOW())")
        .bind(&scope.owner_user_id).bind(&scope.wedding_plan_id).bind(&scope.response_workspace_id).fetch_one(&state.db.pool).await.map_err(database_error)?;
    let mut media = serde_json::Map::new();
    for photo in &wall.photos {
        let variant = &photo.active_variant;
        let Some(attachment) = state
            .db
            .private_photo_wall_attachment(
                &scope.owner_user_id,
                &variant.object_ref,
                upload_purpose(variant.quality),
            )
            .await
            .map_err(database_error)?
        else {
            continue;
        };
        if attachment.size_bytes != i64::try_from(variant.charged_bytes).unwrap_or(-1) {
            continue;
        }
        let Ok(url) = build_download_url(
            &attachment.id,
            &attachment.storage_backend,
            &attachment.storage_key,
            &attachment.name,
            &attachment.mime_type,
        ) else {
            continue;
        };
        media.insert(
            photo.photo_id.clone(),
            json!({"url": url, "mime_type": attachment.mime_type}),
        );
    }
    Ok(
        json!({"link_sharing_enabled": link_sharing_enabled, "link_sharing_available": features.public_sharing, "wall": wall, "media": media, "wall_allowance_bytes": allowance_bytes, "zoom_available": zoom_available, "conversion_available": features.conversion, "link_import_available": features.link_import, "sharing_available": public_sharing_available(features), "storage_disclosure": "Private storage — encrypted sharing is not available yet."}),
    )
}

async fn rendition_command_is_persisted(
    state: &AppState,
    scope: &super::wedding_scope::WeddingScope,
    kind: &PhotoWallEventKind,
    zoom_allowed: bool,
) -> Result<bool, (StatusCode, String)> {
    let variant = match kind {
        PhotoWallEventKind::PhotoCommitted { photo } => &photo.variant,
        PhotoWallEventKind::PhotoReplaced { variant, .. } => variant,
        _ => {
            return Ok(matches!(
                kind,
                PhotoWallEventKind::WallCreated { .. }
                    | PhotoWallEventKind::ChapterCreated { .. }
                    | PhotoWallEventKind::ChapterRenamed { .. }
                    | PhotoWallEventKind::ArrangementCommitted { .. }
                    | PhotoWallEventKind::PhotoTextUpdated { .. }
                    | PhotoWallEventKind::PhotoRemoved { .. }
            ));
        }
    };
    if variant.quality == QualityAuthority::Zoom && !zoom_allowed {
        return Ok(false);
    }
    let attachment = state
        .db
        .private_photo_wall_attachment(
            &scope.owner_user_id,
            &variant.object_ref,
            upload_purpose(variant.quality),
        )
        .await
        .map_err(database_error)?;
    Ok(attachment.is_some_and(|item| {
        item.size_bytes == i64::try_from(variant.charged_bytes).unwrap_or(-1)
            && matches!(
                item.mime_type.as_str(),
                "image/jpeg" | "image/png" | "image/webp" | "image/avif"
            )
    }))
}

async fn get_wall(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Query(query): Query<WallQuery>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let started = Instant::now();
    let features = photo_wall_features();
    require_wall_enabled(features)?;
    let actor = authenticated_user(&state.db, &headers).await?;
    let scope = resolve_wedding_scope(
        &state.db,
        &actor.id,
        &query.wedding_plan_id,
        &query.response_workspace_id,
    )
    .await?;
    let billing = state
        .db
        .get_billing_status(&scope.owner_user_id)
        .await
        .map_err(database_error)?;
    let policy = storage_policy_for_account(
        billing
            .get("plan")
            .and_then(Value::as_str)
            .unwrap_or("free"),
        &actor.email,
    );
    let events = scoped_events(&state, &scope).await?;
    let wall = response(
        &state,
        &scope,
        &events,
        wall_allowance_bytes(policy, features),
        zoom_allowed(policy, features),
        features,
    )
    .await?;
    state.metrics.inc_wedding_photo_wall_reads();
    state.metrics.observe_wedding_photo_wall_request_latency_ms(
        u64::try_from(started.elapsed().as_millis()).unwrap_or(u64::MAX),
    );
    Ok(Json(wall))
}

async fn append_event(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(command): Json<WallCommand>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let started = Instant::now();
    let features = photo_wall_features();
    require_wall_enabled(features)?;
    let actor = authenticated_user(&state.db, &headers).await?;
    let scope = resolve_wedding_scope(
        &state.db,
        &actor.id,
        &command.wedding_plan_id,
        &command.response_workspace_id,
    )
    .await?;
    let billing = state
        .db
        .get_billing_status(&scope.owner_user_id)
        .await
        .map_err(database_error)?;
    let policy = storage_policy_for_account(
        billing
            .get("plan")
            .and_then(Value::as_str)
            .unwrap_or("free"),
        &actor.email,
    );
    let allowance = wall_allowance_bytes(policy, features);
    let zoom_available = zoom_allowed(policy, features);
    let existing = scoped_events(&state, &scope).await?;
    if let Some(existing_event) = existing
        .iter()
        .find(|event| event.command.idempotency_key == command.idempotency_key)
    {
        finalise_replayed_wall_operation(&state, &scope, existing_event, &existing).await?;
        let wall = response(
            &state,
            &scope,
            &existing,
            allowance,
            zoom_available,
            features,
        )
        .await?;
        state.metrics.inc_wedding_photo_wall_mutations();
        state.metrics.observe_wedding_photo_wall_request_latency_ms(
            u64::try_from(started.elapsed().as_millis()).unwrap_or(u64::MAX),
        );
        return Ok(Json(wall));
    }
    if !rendition_command_is_persisted(&state, &scope, &command.kind, zoom_available).await? {
        return Err((
            StatusCode::BAD_REQUEST,
            "Photo Wall accepts only newly persisted preview renditions, or zoom renditions with the Photo Wall upgrade."
                .into(),
        ));
    }
    let sequence = existing
        .iter()
        .map(|event| event.sequence)
        .max()
        .unwrap_or(0)
        .saturating_add(1);
    let event = PhotoWallEvent {
        schema_version: PHOTO_WALL_SCHEMA_VERSION.into(),
        event_id: Ulid::new().to_string(),
        sequence,
        scope: PhotoWallScope {
            owner_user_id: scope.owner_user_id.clone(),
            wedding_plan_id: scope.wedding_plan_id.clone(),
            response_workspace_id: scope.response_workspace_id.clone(),
        },
        command: CommandMeta {
            expected_revision: command.expected_revision,
            idempotency_key: command.idempotency_key,
            actor_user_id: actor.id,
        },
        kind: command.kind,
    };
    let mut check = existing.clone();
    check.push(event.clone());
    let projected = replay_photo_wall(&check).map_err(|_| {
        (
            StatusCode::CONFLICT,
            "This Photo Wall changed. Refresh and try again.".into(),
        )
    })?;
    let allowance_u64 = u64::try_from(allowance).unwrap_or(PREVIEW_WALL_BYTES);
    if projected
        .photos
        .iter()
        .try_fold(0u64, |total, photo| {
            total.checked_add(photo.active_variant.charged_bytes)
        })
        .is_none_or(|total| total > allowance_u64)
    {
        return Err((
            StatusCode::INSUFFICIENT_STORAGE,
            "Photo Wall storage is full. Remove a rendition or increase available Photo Wall capacity."
                .into(),
        ));
    }
    let reservation_request = match &event.kind {
        PhotoWallEventKind::PhotoCommitted { photo } => Some((
            i64::try_from(photo.variant.charged_bytes)
                .map_err(|_| (StatusCode::BAD_REQUEST, "Rendition is too large.".into()))?,
            1,
        )),
        PhotoWallEventKind::PhotoReplaced { photo_id, variant } => {
            let previous = replay_photo_wall(&existing).map_err(|_| {
                (
                    StatusCode::CONFLICT,
                    "This Photo Wall changed. Refresh and try again.".into(),
                )
            })?;
            let previous_photo = previous
                .photos
                .iter()
                .find(|photo| photo.photo_id == *photo_id)
                .ok_or_else(|| {
                    (
                        StatusCode::CONFLICT,
                        "This Photo Wall changed. Refresh and try again.".into(),
                    )
                })?;
            if previous_photo.active_variant.object_ref == variant.object_ref
                || previous.photos.iter().any(|photo| {
                    photo.photo_id != *photo_id
                        && photo.active_variant.object_ref == variant.object_ref
                })
            {
                return Err((
                    StatusCode::BAD_REQUEST,
                    "Replacement rendition must be newly persisted.".into(),
                ));
            }
            let old_bytes =
                i64::try_from(previous_photo.active_variant.charged_bytes).map_err(|_| {
                    (
                        StatusCode::CONFLICT,
                        "This Photo Wall changed. Refresh and try again.".into(),
                    )
                })?;
            let new_bytes = i64::try_from(variant.charged_bytes)
                .map_err(|_| (StatusCode::BAD_REQUEST, "Rendition is too large.".into()))?;
            (new_bytes > old_bytes).then_some((new_bytes - old_bytes, 0))
        }
        _ => None,
    };
    let _reservation = if let Some((requested_bytes, requested_slots)) = reservation_request {
        let id = reservation_id(&scope.owner_user_id, &event.command.idempotency_key);
        state
            .db
            .reserve_wedding_photo_wall_capacity(&PhotoWallReservationRequest {
                reservation_id: id.clone(),
                owner_user_id: scope.owner_user_id.clone(),
                wall_id: projected.wall_id.clone(),
                operation_id: event.command.idempotency_key.clone(),
                requested_bytes,
                requested_slots,
                wall_allowance_bytes: allowance,
                account_quota_bytes: policy.quota_bytes,
                ttl_seconds: 300,
            })
            .await
            .map_err(reservation_error)?;
        Some((id, requested_bytes, requested_slots))
    } else {
        None
    };
    let now = chrono::Utc::now().to_rfc3339();
    let content = serde_json::to_value(&event).map_err(|_| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            "Photo Wall could not be saved.".into(),
        )
    })?;
    let message = AFPMessage {
        protocol: "afp-v1".into(),
        id: event.event_id.clone(),
        thread_id: event_thread_id(),
        parent_id: None,
        from: "wedding_photo_wall".into(),
        to: vec![scope.owner_user_id.clone()],
        timestamp: now,
        r#type: "wedding_photo_wall".into(),
        kind: Some("wedding_photo_wall_event".into()),
        supertags: vec![WALL_TAG.into()],
        subtype: Some("wedding_photo_wall:v1".into()),
        content: content.clone(),
        metadata: Some(
            json!({"store":true,"owner_user_id":scope.owner_user_id,"weddingPlanId":scope.wedding_plan_id,"responseWorkspaceId":scope.response_workspace_id,"schema_version":PHOTO_WALL_SCHEMA_VERSION}),
        ),
        signature: String::new(),
        encryption: Some(json!({})),
        views: vec![],
        references: vec![],
        typed_refs: vec![],
        attachments: vec![],
        store_in_relational: true,
        prev_hash: None,
    };
    let proto = super::app_to_proto(message);
    if !super::validate_proto_message(&proto) {
        return Err((
            StatusCode::INTERNAL_SERVER_ERROR,
            "Photo Wall could not be saved.".into(),
        ));
    }
    let inserted = state
        .db
        .append_wedding_photo_wall_event(
            &scope.owner_user_id,
            &scope.wedding_plan_id,
            &scope.response_workspace_id,
            event.command.expected_revision,
            event.sequence,
            &event.command.idempotency_key,
            &proto,
            content,
        )
        .await
        .map_err(event_append_error)?;
    if !inserted {
        let replayed_events = scoped_events(&state, &scope).await?;
        let replayed_event = replayed_events
            .iter()
            .find(|item| item.command.idempotency_key == event.command.idempotency_key)
            .ok_or((
                StatusCode::SERVICE_UNAVAILABLE,
                "Photo Wall is unavailable right now. Please retry.".into(),
            ))?;
        finalise_replayed_wall_operation(&state, &scope, replayed_event, &replayed_events).await?;
        let wall = response(
            &state,
            &scope,
            &replayed_events,
            allowance,
            zoom_available,
            features,
        )
        .await?;
        state.metrics.inc_wedding_photo_wall_mutations();
        state.metrics.observe_wedding_photo_wall_request_latency_ms(
            u64::try_from(started.elapsed().as_millis()).unwrap_or(u64::MAX),
        );
        return Ok(Json(wall));
    }
    state.metrics.inc_messages_stored();
    let _ = state.relay_tx.send(
        json!({
            "event":"message_stored",
            "message_id":proto.id,
            "thread_id":proto.thread_id,
            "type":proto.r#type,
            "owner_user_id":scope.owner_user_id,
        })
        .to_string(),
    );
    finalise_replayed_wall_operation(&state, &scope, &event, &check).await?;
    let wall = response(&state, &scope, &check, allowance, zoom_available, features).await?;
    state.metrics.inc_wedding_photo_wall_mutations();
    state.metrics.observe_wedding_photo_wall_request_latency_ms(
        u64::try_from(started.elapsed().as_millis()).unwrap_or(u64::MAX),
    );
    Ok(Json(wall))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rendition_purposes_are_quality_specific() {
        assert_eq!(
            upload_purpose(QualityAuthority::Preview),
            "wedding_photo_wall_preview"
        );
        assert_eq!(
            upload_purpose(QualityAuthority::Zoom),
            "wedding_photo_wall_zoom"
        );
    }

    #[test]
    fn photo_wall_event_transport_thread_is_a_ulid() {
        assert!(super::super::is_valid_ulid(&event_thread_id()));
    }

    #[test]
    fn only_upgraded_policy_selects_zoom_allowance() {
        let all_enabled = PhotoWallFeatures {
            wall: true,
            zoom: true,
            conversion: true,
            link_import: true,
            public_sharing: false,
        };
        let zoom_disabled = PhotoWallFeatures {
            zoom: false,
            ..all_enabled
        };
        let preview = super::super::billing::StoragePolicy {
            quota_bytes: DB_PREVIEW_WALL_BYTES,
            max_upload_bytes: 1,
            addon_count: 0,
        };
        let upgraded = super::super::billing::StoragePolicy {
            quota_bytes: UPGRADED_WALL_BYTES,
            max_upload_bytes: 1,
            addon_count: 1,
        };

        assert_eq!(
            wall_allowance_bytes(preview, all_enabled),
            DB_PREVIEW_WALL_BYTES
        );
        assert_eq!(
            wall_allowance_bytes(upgraded, all_enabled),
            UPGRADED_WALL_BYTES
        );
        assert_eq!(
            wall_allowance_bytes(upgraded, zoom_disabled),
            DB_PREVIEW_WALL_BYTES
        );
        assert!(!zoom_allowed(preview, all_enabled));
        assert!(zoom_allowed(upgraded, all_enabled));
        assert!(!zoom_allowed(upgraded, zoom_disabled));
    }
}


#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct SharingCommand { wedding_plan_id: String, response_workspace_id: String, enabled: bool }
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct SharedWallRequest { token: String }

async fn set_sharing(State(state): State<Arc<AppState>>, headers: HeaderMap, Json(command): Json<SharingCommand>) -> Result<Json<Value>, (StatusCode, String)> {
    let features = photo_wall_features(); require_wall_enabled(features)?;
    let actor = authenticated_user(&state.db, &headers).await?;
    let scope = resolve_wedding_scope(&state.db, &actor.id, &command.wedding_plan_id, &command.response_workspace_id).await?;
    if !command.enabled {
        sqlx::query("UPDATE wedding_photo_wall_links SET enabled=false WHERE owner_user_id=$1 AND wedding_plan_id=$2 AND response_workspace_id=$3")
            .bind(&scope.owner_user_id).bind(&scope.wedding_plan_id).bind(&scope.response_workspace_id).execute(&state.db.pool).await.map_err(database_error)?;
        return Ok(Json(json!({"enabled":false})));
    }
    if !features.public_sharing { return Err((StatusCode::NOT_FOUND, "Photo Wall link sharing is not enabled".into())); }
    let token = format!("{}{}", Ulid::new(), Ulid::new());
    let hash = format!("{:x}", Sha256::digest(token.as_bytes()));
    sqlx::query("INSERT INTO wedding_photo_wall_links(owner_user_id,wedding_plan_id,response_workspace_id,token_hash,expires_at,enabled) VALUES($1,$2,$3,$4,NOW()+INTERVAL '30 days',true) ON CONFLICT(owner_user_id,wedding_plan_id,response_workspace_id) DO UPDATE SET token_hash=EXCLUDED.token_hash,expires_at=EXCLUDED.expires_at,enabled=true")
        .bind(&scope.owner_user_id).bind(&scope.wedding_plan_id).bind(&scope.response_workspace_id).bind(hash).execute(&state.db.pool).await.map_err(database_error)?;
    Ok(Json(json!({"enabled":true,"token":token})))
}
async fn shared_wall(State(state): State<Arc<AppState>>, headers: HeaderMap, Json(request): Json<SharedWallRequest>) -> Result<(HeaderMap, Json<Value>), (StatusCode, String)> {
    use sqlx::Row;
    super::auth::enforce_rate_limit(&state, super::auth::public_rate_limit_key("photo_wall_shared", &headers), super::auth::RateLimitPolicy { max_requests: 30, window: std::time::Duration::from_secs(60) }).await?;
    let features = photo_wall_features();
    if !features.wall || !features.public_sharing || request.token.len()!=52 || !request.token.bytes().all(|c| c.is_ascii_alphanumeric()) {
        return Err((StatusCode::NOT_FOUND, "This Photo Wall link is unavailable".into()));
    }
    let hash = format!("{:x}", Sha256::digest(request.token.as_bytes()));
    let row = sqlx::query("SELECT owner_user_id,wedding_plan_id,response_workspace_id FROM wedding_photo_wall_links WHERE token_hash=$1 AND enabled AND expires_at>NOW()")
        .bind(hash).fetch_optional(&state.db.pool).await.map_err(database_error)?.ok_or((StatusCode::NOT_FOUND, "This Photo Wall link is unavailable".into()))?;
    let scope = super::wedding_scope::WeddingScope { owner_user_id:row.get("owner_user_id"), wedding_plan_id:row.get("wedding_plan_id"), response_workspace_id:row.get("response_workspace_id"), member_user_id:String::new(), role:"photo_viewer".into(), membership_revision:0 };
    let events = scoped_events(&state, &scope).await?;
    let payload = response(&state, &scope, &events, DB_PREVIEW_WALL_BYTES, false, features).await?;
    // No ledger, ownership identifiers, storage/account metadata or write rights.
    let photos: Vec<Value> = payload["wall"]["photos"].as_array().into_iter().flatten().filter_map(|photo| {
        let id=photo["photo_id"].as_str()?;
        let url=payload["media"][id]["url"].as_str()?;
        Some(json!({"url":url,"caption":photo["caption"],"alt":photo["alt_text"]}))
    }).collect();
    let mut headers = HeaderMap::new();
    headers.insert(axum::http::header::CACHE_CONTROL, axum::http::HeaderValue::from_static("no-store, private"));
    Ok((headers, Json(json!({"photos":photos}))))
}
