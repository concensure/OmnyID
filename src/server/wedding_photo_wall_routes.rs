//! Authenticated owner/co-owner API for the AFP-backed private Photo Wall.

use std::sync::Arc;

use axum::{
    Json, Router,
    extract::{Query, State},
    http::{HeaderMap, StatusCode},
    routing::get,
};
use serde::Deserialize;
use serde_json::{Value, json};
use ulid::Ulid;

use crate::{
    message::AFPMessage,
    wedding_photo_wall::{
        CommandMeta, PHOTO_WALL_SCHEMA_VERSION, PhotoWallEvent, PhotoWallEventKind, PhotoWallScope,
        replay_photo_wall,
    },
};

use super::{
    AppState, auth::authenticated_user, proto_to_app, status_to_http, store_private_app_message,
    wedding_scope::resolve_wedding_scope,
};

const WALL_TAG: &str = "wedding_photo_wall";

pub(super) fn routes() -> Router<Arc<AppState>> {
    Router::new().route("/wedding/photo-wall", get(get_wall).post(append_event))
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
        .list_private_messages_by_supertags(
            &scope.owner_user_id,
            &[WALL_TAG.into()],
            None,
            true,
            200,
            0,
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

fn response(events: &[PhotoWallEvent]) -> Result<Value, (StatusCode, String)> {
    if events.is_empty() {
        return Ok(
            json!({"wall": Value::Null, "sharing_available": false, "storage_disclosure": "Private storage — encrypted sharing is not available yet."}),
        );
    }
    let wall = replay_photo_wall(events).map_err(|_| {
        (
            StatusCode::CONFLICT,
            "Photo Wall needs a refresh before it can be updated.".into(),
        )
    })?;
    Ok(
        json!({"wall": wall, "sharing_available": false, "storage_disclosure": "Private storage — encrypted sharing is not available yet."}),
    )
}

async fn get_wall(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Query(query): Query<WallQuery>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let actor = authenticated_user(&state.db, &headers).await?;
    let scope = resolve_wedding_scope(
        &state.db,
        &actor.id,
        &query.wedding_plan_id,
        &query.response_workspace_id,
    )
    .await?;
    Ok(Json(response(&scoped_events(&state, &scope).await?)?))
}

async fn append_event(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(command): Json<WallCommand>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let actor = authenticated_user(&state.db, &headers).await?;
    let scope = resolve_wedding_scope(
        &state.db,
        &actor.id,
        &command.wedding_plan_id,
        &command.response_workspace_id,
    )
    .await?;
    let existing = scoped_events(&state, &scope).await?;
    if existing
        .iter()
        .any(|event| event.command.idempotency_key == command.idempotency_key)
    {
        return Ok(Json(response(&existing)?));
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
    replay_photo_wall(&check).map_err(|_| {
        (
            StatusCode::CONFLICT,
            "This Photo Wall changed. Refresh and try again.".into(),
        )
    })?;
    let now = chrono::Utc::now().to_rfc3339();
    let message = AFPMessage {
        protocol: "afp-v1".into(),
        id: event.event_id.clone(),
        thread_id: format!("wedding-photo-wall:{}", scope.wedding_plan_id),
        parent_id: None,
        from: "wedding_photo_wall".into(),
        to: vec![scope.owner_user_id.clone()],
        timestamp: now,
        r#type: "wedding_photo_wall".into(),
        kind: Some("wedding_photo_wall_event".into()),
        supertags: vec![WALL_TAG.into()],
        subtype: Some("wedding_photo_wall:v1".into()),
        content: serde_json::to_value(&event).map_err(|_| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                "Photo Wall could not be saved.".into(),
            )
        })?,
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
    store_private_app_message(
        &state.db,
        &state.metrics,
        &state.relay_tx,
        &scope.owner_user_id,
        message,
    )
    .await
    .map_err(status_to_http)?;
    Ok(Json(response(&check)?))
}
