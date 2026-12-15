use super::{
    AppState, RateLimitPolicy,
    auth::{authenticated_user, public_rate_limit_key},
    authenticated_rate_limit_key, enforce_rate_limit,
    wedding_scope::resolve_wedding_scope,
};
use crate::db::tenant_schema_name;
use crate::daemon_runtime::{delete_object_payload, download_object_payload, seaweedfs_client, upload_object_payload};
use axum::{
    body::Body,
    Json, Router,
    extract::{DefaultBodyLimit, Multipart, Path, Query, State},
    http::{HeaderMap, HeaderName, StatusCode, header::{CACHE_CONTROL, CONTENT_TYPE}},
    response::{IntoResponse, Response},
    routing::{get, post},
};
use base64::{Engine as _, engine::general_purpose::URL_SAFE_NO_PAD};
use chacha20poly1305::aead::{OsRng, rand_core::RngCore};
use chrono::Utc;
use image::{GenericImageView, ImageFormat};
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value, json};
use sha2::{Digest, Sha256};
use sqlx::{Postgres, Row, Transaction};
use std::{collections::HashSet, sync::Arc, time::Duration};
use ulid::Ulid;

const SITE_KIND: &str = "wedding_rsvp_invitation_site";
const RECEIPT_KIND: &str = "wedding_rsvp_invitation_site_publication";
const MAX_SITE_BYTES: usize = 200 * 1024;
const MAX_BLOCKS: usize = 30;

pub(super) fn routes() -> Router<Arc<AppState>> {
    Router::new()
        .route("/wedding/rsvp/sites/status", get(status_http))
        .route("/wedding/rsvp/sites", get(get_http).post(save_http))
        .route("/wedding/rsvp/sites/publish", post(publish_http))
        .route("/wedding/rsvp/sites/unpublish", post(unpublish_http))
        .route("/wedding/rsvp/sites/key-recovery", get(key_recovery_http))
        .route("/wedding/rsvp/sites/public/{public_id}", get(public_http))
        .route("/wedding/rsvp/sites/assets", post(upload_asset_http))
        .route("/wedding/rsvp/sites/assets/public/{asset_id}", get(public_asset_http))
        .layer(DefaultBodyLimit::max(super::wedding_vendor_photo_routes::MAX_IMAGE_BYTES))
}

fn globally_enabled() -> bool {
    std::env::var("OMNYID_WEDDING_RSVP_SITE_ENABLED")
        .ok()
        .as_deref()
        == Some("true")
}

fn owner_is_allowlisted(allowlist: &str, owner_user_id: &str) -> bool {
    allowlist
        .split(',')
        .map(str::trim)
        .any(|allowed| !allowed.is_empty() && allowed == owner_user_id)
}

fn owner_enabled(owner_user_id: &str) -> bool {
    globally_enabled()
        || std::env::var("OMNYID_WEDDING_RSVP_SITE_OWNER_ALLOWLIST")
            .ok()
            .is_some_and(|value| owner_is_allowlisted(&value, owner_user_id))
}

fn valid_id(value: &str) -> bool {
    !value.is_empty()
        && value.len() <= 200
        && value
            .chars()
            .all(|character| character.is_ascii_alphanumeric() || "_:./-".contains(character))
}

fn valid_public_id(value: &str) -> bool {
    (24..=128).contains(&value.len())
        && value
            .chars()
            .all(|character| character.is_ascii_alphanumeric() || "_-".contains(character))
}

fn bad(message: impl Into<String>) -> (StatusCode, String) {
    (StatusCode::BAD_REQUEST, message.into())
}

fn conflict(message: impl Into<String>) -> (StatusCode, String) {
    (StatusCode::CONFLICT, message.into())
}

fn unavailable() -> (StatusCode, String) {
    (
        StatusCode::NOT_FOUND,
        "This wedding invitation website is not available.".into(),
    )
}

fn store_error(error: sqlx::Error) -> (StatusCode, String) {
    tracing::error!(error_kind = ?error.as_database_error().map(|value| value.kind()), "Wedding RSVP invitation-site persistence failed");
    (
        StatusCode::SERVICE_UNAVAILABLE,
        "The invitation website could not be saved just now.".into(),
    )
}

#[derive(Serialize)]
struct StatusReply {
    enabled: bool,
    max_blocks: usize,
    max_site_bytes: usize,
    public_ids_are_opaque: bool,
}

async fn status_http(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Query(query): Query<ScopeQuery>,
) -> Result<Json<StatusReply>, (StatusCode, String)> {
    let user = authenticated_user(&state.db, &headers).await?;
    let scope = resolve_wedding_scope(&state.db, &user.id, &query.wedding_plan_id, &query.response_workspace_id).await?;
    Ok(Json(StatusReply {
        enabled: owner_enabled(&scope.owner_user_id),
        max_blocks: MAX_BLOCKS,
        max_site_bytes: MAX_SITE_BYTES,
        public_ids_are_opaque: true,
    }))
}

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
struct ScopeQuery {
    wedding_plan_id: String,
    response_workspace_id: String,
}

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
struct SaveRequest {
    wedding_plan_id: String,
    response_workspace_id: String,
    expected_revision: i64,
    idempotency_key: String,
    site: Value,
}

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
struct PublishRequest {
    wedding_plan_id: String,
    response_workspace_id: String,
    expected_revision: i64,
    encryption_key_id: String,
    idempotency_key: String,
}

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
struct UnpublishRequest {
    wedding_plan_id: String,
    response_workspace_id: String,
    expected_revision: i64,
    idempotency_key: String,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
struct SiteReply {
    site: Value,
    public_id: String,
    draft_revision: i64,
    publication_status: String,
    published_revision: Option<i64>,
    publication_receipt_id: Option<String>,
    published_at: Option<String>,
}

fn row_reply(row: &sqlx::postgres::PgRow) -> SiteReply {
    SiteReply {
        site: row.get("draft_site"),
        public_id: row.get("public_id"),
        draft_revision: row.get("draft_revision"),
        publication_status: row.get("publication_status"),
        published_revision: row.try_get("published_revision").ok(),
        publication_receipt_id: row.try_get("publication_receipt_id").ok(),
        published_at: row.try_get("published_at").ok(),
    }
}

fn scope_fields(site: &Value) -> (&str, &str, &str) {
    (
        site.get("siteId").and_then(Value::as_str).unwrap_or(""),
        site.get("weddingPlanId")
            .and_then(Value::as_str)
            .unwrap_or(""),
        site.get("responseWorkspaceId")
            .and_then(Value::as_str)
            .unwrap_or(""),
    )
}

fn safe_url(value: &str) -> bool {
    let lower = value.trim().to_ascii_lowercase();
    lower.starts_with("https://") || lower.starts_with("mailto:") || lower.starts_with("tel:")
}

fn bounded_tree(value: &Value, depth: usize) -> bool {
    if depth > 8 {
        return false;
    }
    match value {
        Value::String(text) => {
            text.chars().count() <= 1_200
                && !text.chars().any(|character| character == '\0')
        }
        Value::Array(values) => {
            values.len() <= 40 && values.iter().all(|item| bounded_tree(item, depth + 1))
        }
        Value::Object(values) => {
            values.len() <= 30
                && values.iter().all(|(key, item)| {
                    key.len() <= 80
                        && !matches!(
                            key.to_ascii_lowercase().as_str(),
                            "guest_name"
                                | "guest_email"
                                | "guest_phone"
                                | "household_id"
                                | "capability_token"
                                | "private_key"
                                | "rsvp_answers"
                        )
                        && (!key.to_ascii_lowercase().ends_with("url")
                            || item.as_str().is_none_or(safe_url))
                        && bounded_tree(item, depth + 1)
                })
        }
        _ => true,
    }
}

fn allowed_keys(object: &Map<String, Value>, allowed: &[&str]) -> bool {
    object.keys().all(|key| allowed.contains(&key.as_str()))
}

fn validate_block(block: &Value, ids: &mut HashSet<String>) -> Result<bool, (StatusCode, String)> {
    let object = block
        .as_object()
        .ok_or_else(|| bad("Each invitation section must be a typed object."))?;
    if !allowed_keys(object, &["id", "type", "enabled", "content", "bindings", "presentation", "originalType"]) {
        return Err(bad("An invitation section contains unsupported fields."));
    }
    let id = object.get("id").and_then(Value::as_str).unwrap_or("");
    if !valid_id(id) || !ids.insert(id.to_string()) {
        return Err(bad("Invitation section IDs must be unique and valid."));
    }
    let block_type = object.get("type").and_then(Value::as_str).unwrap_or("");
    let enabled = object.get("enabled").and_then(Value::as_bool).unwrap_or(false);
    if block_type == "unsupported" {
        if enabled {
            return Err(bad("Resolve unsupported invitation sections before saving."));
        }
        return Ok(false);
    }
    if !matches!(block_type, "hero" | "details" | "schedule" | "map" | "rsvp" | "photo" | "gallery" | "text") {
        return Err(bad("The invitation contains an unsupported section type."));
    }
    let content = object
        .get("content")
        .and_then(Value::as_object)
        .ok_or_else(|| bad("Each invitation section needs bounded content."))?;
    let valid_content = match block_type {
        "hero" => allowed_keys(content, &["heading", "introduction", "assetRef", "altText", "decorative", "rsvpJumpLabel"]),
        "details" => allowed_keys(content, &["dateText", "timeText", "timeZone", "venueName", "address", "dressGuidance", "transportAndParking", "accommodationLinks"]),
        "schedule" => allowed_keys(content, &["heading", "events"]),
        "map" => allowed_keys(content, &["heading", "venueName", "address", "directionsUrl"]),
        "rsvp" => allowed_keys(content, &["heading", "deadlineText", "helpText"]),
        "photo" => allowed_keys(content, &["assetRef", "altText", "decorative", "caption"]),
        "gallery" => allowed_keys(content, &["heading", "images"]),
        "text" => allowed_keys(content, &["heading", "paragraphs", "presentation", "links"]),
        _ => false,
    };
    if !valid_content || !bounded_tree(&Value::Object(content.clone()), 0) {
        return Err(bad("An invitation section contains unsupported or oversized content."));
    }
    if let Some(asset) = content.get("assetRef").and_then(Value::as_str) {
        if !asset.starts_with("public_wedding_asset:") || !valid_id(asset) {
            return Err(bad("Publish the selected photo before using it on the invitation."));
        }
    }
    if block_type == "gallery" {
        let images = content.get("images").and_then(Value::as_array).ok_or_else(|| bad("A gallery needs a bounded photo list."))?;
        if images.len() > 8 || images.iter().any(|image| {
            let Some(image) = image.as_object() else { return true; };
            !allowed_keys(image, &["assetRef", "altText", "decorative", "caption"])
                || !image.get("assetRef").and_then(Value::as_str).is_some_and(|asset| asset.starts_with("public_wedding_asset:") && valid_id(asset))
                || !bounded_tree(&Value::Object(image.clone()), 0)
        }) { return Err(bad("A gallery supports up to eight prepared public invitation photos.")); }
    }
    Ok(block_type == "rsvp")
}

fn validate_theme(site: &Value) -> bool {
    let Some(theme) = site.get("theme").and_then(Value::as_object) else {
        return false;
    };
    let tuple = (
        theme.get("id").and_then(Value::as_str).unwrap_or(""),
        theme
            .get("paletteId")
            .and_then(Value::as_str)
            .unwrap_or(""),
        theme
            .get("fontPairId")
            .and_then(Value::as_str)
            .unwrap_or(""),
    );
    matches!(
        tuple,
        ("modern_classic_garden", "eucalyptus_ivory", "classic_serif")
            | ("modern_classic_garden", "dusty_blue_ivory", "classic_serif")
            | ("modern_minimal", "editorial_ink", "editorial_serif")
            | ("soft_romantic", "romantic_sage", "gentle_serif")
    )
}

fn validate_site(site: &Value, plan: &str, workspace: &str) -> Result<(), (StatusCode, String)> {
    let bytes = serde_json::to_vec(site).map_err(|_| bad("The invitation draft is invalid."))?;
    if bytes.len() > MAX_SITE_BYTES || !bounded_tree(site, 0) {
        return Err(bad("The invitation draft is too large or contains unsupported content."));
    }
    let (site_id, site_plan, site_workspace) = scope_fields(site);
    if !valid_id(site_id) || site_plan != plan || site_workspace != workspace {
        return Err(bad("The invitation draft does not match this Wedding plan."));
    }
    if site.get("contractVersion").and_then(Value::as_i64) != Some(1)
        || !validate_theme(site)
    {
        return Err(bad("Choose a supported invitation template and style."));
    }
    if !matches!(site.get("motion").and_then(Value::as_str).unwrap_or("calm"), "calm" | "lively") {
        return Err(bad("Choose a supported invitation motion setting."));
    }
    if !matches!(site.get("accessMode").and_then(Value::as_str).unwrap_or("link"), "link" | "recipient_only") {
        return Err(bad("Choose a supported invitation access setting."));
    }
    let blocks = site
        .get("blocks")
        .and_then(Value::as_array)
        .ok_or_else(|| bad("The invitation needs at least one section."))?;
    if blocks.is_empty() || blocks.len() > MAX_BLOCKS {
        return Err(bad("The invitation must contain between 1 and 30 sections."));
    }
    let mut ids = HashSet::new();
    let mut rsvp_count = 0;
    for block in blocks {
        if validate_block(block, &mut ids)? {
            rsvp_count += 1;
        }
    }
    let collection = site
        .get("rsvpCollectionEnabled")
        .and_then(Value::as_bool)
        .unwrap_or(true);
    if rsvp_count > 1 || (collection && rsvp_count != 1) {
        return Err(bad("RSVP collection requires exactly one RSVP section."));
    }
    Ok(())
}

fn random_public_id() -> String {
    let mut entropy = [0_u8; 24];
    OsRng.fill_bytes(&mut entropy);
    URL_SAFE_NO_PAD.encode(entropy)
}

fn fingerprint(value: &Value) -> String {
    hex::encode(Sha256::digest(value.to_string().as_bytes()))
}

fn theme_tokens(theme: &Value) -> Option<Value> {
    let palette = theme.get("paletteId")?.as_str()?;
    let (background, surface, text, muted, accent, accent_text, display, body, botanical) = match palette {
        "eucalyptus_ivory" => ("#fffcf5", "#ffffff", "#183d36", "#4c625d", "#14665b", "#ffffff", "Young Serif, Georgia, serif", "DM Sans, Arial, sans-serif", true),
        "dusty_blue_ivory" => ("#fffdf8", "#ffffff", "#203743", "#52636c", "#315c73", "#ffffff", "Young Serif, Georgia, serif", "DM Sans, Arial, sans-serif", true),
        "editorial_ink" => ("#fffdf9", "#ffffff", "#171717", "#5d5a56", "#874131", "#ffffff", "Young Serif, Georgia, serif", "DM Sans, Arial, sans-serif", false),
        "romantic_sage" => ("#fff9f7", "#ffffff", "#3e2b2b", "#665657", "#76505a", "#ffffff", "Young Serif, Georgia, serif", "DM Sans, Arial, sans-serif", false),
        _ => return None,
    };
    Some(json!({
        "id": theme.get("id")?, "paletteId": palette,
        "fontPairId": theme.get("fontPairId")?, "background": background,
        "surface": surface, "text": text, "mutedText": muted, "accent": accent,
        "accentText": accent_text, "displayFont": display, "bodyFont": body,
        "botanicalDetail": botanical,
    }))
}

fn public_projection(site: &Value, public_id: &str, revision: i64) -> Result<Value, (StatusCode, String)> {
    let mut blocks = Vec::new();
    for block in site
        .get("blocks")
        .and_then(Value::as_array)
        .ok_or_else(|| bad("The invitation sections are unavailable."))?
    {
        if block.get("type").and_then(Value::as_str) == Some("unsupported") {
            return Err(bad("Resolve unsupported sections before publishing."));
        }
        if block.get("enabled").and_then(Value::as_bool) != Some(true) {
            continue;
        }
        blocks.push(json!({
            "id": block.get("id"), "type": block.get("type"), "enabled": true,
            "content": block.get("content"), "presentation": block.get("presentation"),
        }));
    }
    let template_id = match site.get("templateId").and_then(Value::as_str) {
        Some("editorial") => "editorial",
        Some("intimate") => "intimate",
        _ => "eucalyptus",
    };
    Ok(json!({
        "contractVersion": 1, "publicId": public_id, "revision": revision,
        "accessMode": if site.get("accessMode").and_then(Value::as_str) == Some("recipient_only") { "recipient_only" } else { "link" },
        "templateId": template_id, "motion": if site.get("motion").and_then(Value::as_str) == Some("lively") { "lively" } else { "calm" },
        "theme": theme_tokens(site.get("theme").unwrap_or(&Value::Null)).ok_or_else(|| bad("Choose a supported invitation style."))?,
        "blocks": blocks,
        "footer": {
            "logoAsset": "/wedding/assets/logo/omnyid-logo.png",
            "label": "Made with OmnyID Weddings", "href": "/wedding/",
            "privacyHref": "/wedding/privacy.html"
        }
    }))
}

fn tenant_table(owner_user_id: &str) -> String {
    format!("\"{}\".messages", tenant_schema_name(owner_user_id))
}

async fn append_afp(
    tx: &mut Transaction<'_, Postgres>,
    owner_user_id: &str,
    actor_user_id: &str,
    kind: &str,
    plan: &str,
    workspace: &str,
    content: &Value,
    idempotency_key: &str,
) -> Result<(), (StatusCode, String)> {
    let table = tenant_table(owner_user_id);
    let query = format!(
        "INSERT INTO {table} (id,thread_id,from_agent,to_agents,timestamp,type,kind,subtype,content,signature,store_in_relational,metadata,\"references\",supertags) VALUES ($1,$2,$3,$4,NOW(),'ledger',$5,$5,$6,'server:wedding-rsvp-site:v1',TRUE,$7,$8,$9) ON CONFLICT(id) DO NOTHING"
    );
    sqlx::query(&query)
        .bind(format!("wedding-rsvp-site-{}", Ulid::new()))
        .bind(format!("wedding_rsvp_invitation_site:{workspace}"))
        .bind(format!("user://{actor_user_id}"))
        .bind(json!(["agent://wedding-planning", "agent://knowledge-graph"]))
        .bind(kind)
        .bind(content)
        .bind(json!({
            "template":"wedding_planning", "weddingPlanId":plan,
            "responseWorkspaceId":workspace, "ownerUserId":owner_user_id,
            "actorUserId":actor_user_id, "idempotency_key":idempotency_key,
            "model_calls":0
        }))
        .bind(json!([
            {"type":"wedding_plan","target":plan,"label":"Wedding plan"},
            {"type":"response_workspace","target":workspace,"label":"Wedding workspace"}
        ]))
        .bind(vec!["template:wedding_planning", "event:wedding", "wedding_rsvp:invitation_site", "privacy:couple_only"])
        .execute(&mut **tx)
        .await
        .map_err(store_error)?;
    Ok(())
}

async fn replay(
    tx: &mut Transaction<'_, Postgres>,
    owner: &str,
    idempotency_key: &str,
    request_fingerprint: &str,
) -> Result<Option<SiteReply>, (StatusCode, String)> {
    let row = sqlx::query(
        "SELECT request_fingerprint,response FROM wedding_rsvp_invitation_site_commands WHERE owner_user_id=$1 AND idempotency_key=$2 FOR SHARE",
    )
    .bind(owner)
    .bind(idempotency_key)
    .fetch_optional(&mut **tx)
    .await
    .map_err(store_error)?;
    let Some(row) = row else { return Ok(None) };
    if row.get::<String, _>("request_fingerprint") != request_fingerprint {
        return Err(conflict("That save key was already used for different invitation changes."));
    }
    let value: Value = row.get("response");
    serde_json::from_value(value)
        .map(Some)
        .map_err(|_| store_error(sqlx::Error::Protocol("invalid RSVP site replay".into())))
}

async fn store_command(
    tx: &mut Transaction<'_, Postgres>,
    owner: &str,
    idempotency_key: &str,
    command_kind: &str,
    request_fingerprint: &str,
    reply: &SiteReply,
) -> Result<(), (StatusCode, String)> {
    sqlx::query("INSERT INTO wedding_rsvp_invitation_site_commands (owner_user_id,idempotency_key,command_kind,request_fingerprint,response) VALUES ($1,$2,$3,$4,$5)")
        .bind(owner).bind(idempotency_key).bind(command_kind).bind(request_fingerprint)
        .bind(serde_json::to_value(reply).unwrap_or(Value::Null))
        .execute(&mut **tx).await.map_err(store_error)?;
    Ok(())
}

async fn get_http(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Query(query): Query<ScopeQuery>,
) -> Result<Json<Option<SiteReply>>, (StatusCode, String)> {
    let user = authenticated_user(&state.db, &headers).await?;
    let scope = resolve_wedding_scope(&state.db, &user.id, &query.wedding_plan_id, &query.response_workspace_id).await?;
    if !owner_enabled(&scope.owner_user_id) { return Err(unavailable()) }
    let row = sqlx::query("SELECT draft_site,public_id,draft_revision,publication_status,published_revision,publication_receipt_id,published_at::text FROM wedding_rsvp_invitation_sites WHERE owner_user_id=$1 AND wedding_plan_id=$2 AND response_workspace_id=$3")
        .bind(&scope.owner_user_id).bind(&scope.wedding_plan_id).bind(&scope.response_workspace_id)
        .fetch_optional(&state.db.pool).await.map_err(store_error)?;
    Ok(Json(row.as_ref().map(row_reply)))
}

async fn key_recovery_http(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Query(query): Query<ScopeQuery>,
) -> Result<impl IntoResponse, (StatusCode, String)> {
    let user = authenticated_user(&state.db, &headers).await?;
    let scope = resolve_wedding_scope(&state.db, &user.id, &query.wedding_plan_id, &query.response_workspace_id).await?;
    if !owner_enabled(&scope.owner_user_id) { return Err(unavailable()) }
    let table = tenant_table(&scope.owner_user_id);
    let sql = format!("SELECT content FROM {table} WHERE kind='wedding_rsvp_key_recovery' AND content->>'status'='ready' AND COALESCE(metadata->>'weddingPlanId',metadata->>'wedding_plan_id')=$1 AND COALESCE(metadata->>'responseWorkspaceId',metadata->>'response_workspace_id')=$2 ORDER BY timestamp DESC,id DESC LIMIT 1");
    let recovery = sqlx::query_scalar::<_, Value>(&sql).bind(&scope.wedding_plan_id).bind(&scope.response_workspace_id)
        .fetch_optional(&state.db.pool).await.map_err(store_error)?;
    Ok(([(CACHE_CONTROL, "private, no-store")], Json(recovery)))
}

async fn save_http(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(request): Json<SaveRequest>,
) -> Result<Json<SiteReply>, (StatusCode, String)> {
    enforce_rate_limit(&state, authenticated_rate_limit_key("wedding_rsvp_site_save", &headers), RateLimitPolicy { max_requests: 30, window: Duration::from_secs(60) }).await?;
    let user = authenticated_user(&state.db, &headers).await?;
    if request.expected_revision < 0 || !valid_id(&request.idempotency_key) { return Err(bad("The invitation save revision is invalid.")) }
    let scope = resolve_wedding_scope(&state.db, &user.id, &request.wedding_plan_id, &request.response_workspace_id).await?;
    if !owner_enabled(&scope.owner_user_id) { return Err(unavailable()) }
    validate_site(&request.site, &scope.wedding_plan_id, &scope.response_workspace_id)?;
    let request_value = json!({"command":"save_draft","expected_revision":request.expected_revision,"site":request.site});
    let request_fingerprint = fingerprint(&request_value);
    let mut tx = state.db.pool.begin().await.map_err(store_error)?;
    if let Some(reply) = replay(&mut tx, &scope.owner_user_id, &request.idempotency_key, &request_fingerprint).await? { tx.commit().await.map_err(store_error)?; return Ok(Json(reply)); }
    let current = sqlx::query("SELECT draft_revision,public_id,publication_status,published_revision,publication_receipt_id,published_at::text FROM wedding_rsvp_invitation_sites WHERE owner_user_id=$1 AND wedding_plan_id=$2 AND response_workspace_id=$3 FOR UPDATE")
        .bind(&scope.owner_user_id).bind(&scope.wedding_plan_id).bind(&scope.response_workspace_id)
        .fetch_optional(&mut *tx).await.map_err(store_error)?;
    let current_revision = current.as_ref().map(|row| row.get::<i64,_>("draft_revision")).unwrap_or(0);
    if current_revision != request.expected_revision { return Err(conflict("A newer invitation draft is available. Reload it before saving.")) }
    let public_id = current.as_ref().map(|row| row.get::<String,_>("public_id")).unwrap_or_else(random_public_id);
    let revision = current_revision + 1;
    let mut site = request.site;
    if let Some(object) = site.as_object_mut() {
        object.insert("revision".into(), json!(revision));
        object.insert("publicId".into(), json!(public_id));
        object.insert("updatedAt".into(), json!(Utc::now().to_rfc3339()));
        object.insert("status".into(), json!("draft"));
    }
    let (site_id, _, _) = scope_fields(&site);
    append_afp(&mut tx, &scope.owner_user_id, &user.id, SITE_KIND, &scope.wedding_plan_id, &scope.response_workspace_id, &site, &request.idempotency_key).await?;
    let row = sqlx::query("INSERT INTO wedding_rsvp_invitation_sites (owner_user_id,wedding_plan_id,response_workspace_id,site_id,public_id,draft_revision,draft_site) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT(owner_user_id,wedding_plan_id,response_workspace_id) DO UPDATE SET site_id=EXCLUDED.site_id,draft_revision=EXCLUDED.draft_revision,draft_site=EXCLUDED.draft_site,updated_at=NOW() RETURNING draft_site,public_id,draft_revision,publication_status,published_revision,publication_receipt_id,published_at::text")
        .bind(&scope.owner_user_id).bind(&scope.wedding_plan_id).bind(&scope.response_workspace_id).bind(site_id).bind(&public_id).bind(revision).bind(&site)
        .fetch_one(&mut *tx).await.map_err(store_error)?;
    let reply = row_reply(&row);
    store_command(&mut tx, &scope.owner_user_id, &request.idempotency_key, "save_draft", &request_fingerprint, &reply).await?;
    tx.commit().await.map_err(store_error)?;
    Ok(Json(reply))
}

async fn recovery_ready(
    tx: &mut Transaction<'_, Postgres>,
    owner: &str,
    plan: &str,
    workspace: &str,
    key_id: &str,
) -> Result<bool, (StatusCode, String)> {
    let table = tenant_table(owner);
    let query = format!("SELECT EXISTS(SELECT 1 FROM {table} WHERE kind='wedding_rsvp_key_recovery' AND content->>'key_id'=$1 AND content->>'status'='ready' AND COALESCE(metadata->>'weddingPlanId',metadata->>'wedding_plan_id')=$2 AND COALESCE(metadata->>'responseWorkspaceId',metadata->>'response_workspace_id')=$3)");
    sqlx::query_scalar(&query).bind(key_id).bind(plan).bind(workspace).fetch_one(&mut **tx).await.map_err(store_error)
}

async fn setup_uses_key(
    tx: &mut Transaction<'_, Postgres>,
    owner: &str,
    plan: &str,
    workspace: &str,
    key_id: &str,
) -> Result<bool, (StatusCode, String)> {
    let table = tenant_table(owner);
    let query = format!("SELECT COALESCE((SELECT content->>'encryption_key_id' FROM {table} WHERE kind='wedding_rsvp_setup' AND COALESCE(metadata->>'weddingPlanId',metadata->>'wedding_plan_id')=$1 AND COALESCE(metadata->>'responseWorkspaceId',metadata->>'response_workspace_id')=$2 ORDER BY (content->>'revision')::bigint DESC,timestamp DESC LIMIT 1),'')=$3");
    sqlx::query_scalar(&query).bind(plan).bind(workspace).bind(key_id).fetch_one(&mut **tx).await.map_err(store_error)
}

async fn publish_http(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(request): Json<PublishRequest>,
) -> Result<Json<SiteReply>, (StatusCode, String)> {
    enforce_rate_limit(&state, authenticated_rate_limit_key("wedding_rsvp_site_publish", &headers), RateLimitPolicy { max_requests: 10, window: Duration::from_secs(60) }).await?;
    let user = authenticated_user(&state.db, &headers).await?;
    if request.expected_revision < 1 || !valid_id(&request.idempotency_key) || !valid_id(&request.encryption_key_id) { return Err(bad("The invitation publication request is invalid.")) }
    let scope = resolve_wedding_scope(&state.db, &user.id, &request.wedding_plan_id, &request.response_workspace_id).await?;
    if !owner_enabled(&scope.owner_user_id) { return Err(unavailable()) }
    let request_value = json!({"command":"publish","expected_revision":request.expected_revision,"encryption_key_id":request.encryption_key_id,"plan":scope.wedding_plan_id,"workspace":scope.response_workspace_id});
    let request_fingerprint = fingerprint(&request_value);
    let mut tx = state.db.pool.begin().await.map_err(store_error)?;
    if let Some(reply) = replay(&mut tx, &scope.owner_user_id, &request.idempotency_key, &request_fingerprint).await? { tx.commit().await.map_err(store_error)?; return Ok(Json(reply)); }
    let row = sqlx::query("SELECT draft_site,public_id,draft_revision,publication_status,published_revision,publication_receipt_id,published_at::text FROM wedding_rsvp_invitation_sites WHERE owner_user_id=$1 AND wedding_plan_id=$2 AND response_workspace_id=$3 FOR UPDATE")
        .bind(&scope.owner_user_id).bind(&scope.wedding_plan_id).bind(&scope.response_workspace_id)
        .fetch_optional(&mut *tx).await.map_err(store_error)?.ok_or_else(|| bad("Save the invitation draft before publishing."))?;
    let revision: i64 = row.get("draft_revision");
    if revision != request.expected_revision { return Err(conflict("A newer invitation draft is available. Reload it before publishing.")) }
    if !recovery_ready(&mut tx, &scope.owner_user_id, &scope.wedding_plan_id, &scope.response_workspace_id, &request.encryption_key_id).await?
        || !setup_uses_key(&mut tx, &scope.owner_user_id, &scope.wedding_plan_id, &scope.response_workspace_id, &request.encryption_key_id).await? {
        return Err(conflict("Create and verify an encrypted RSVP key recovery before publishing."));
    }
    let site: Value = row.get("draft_site");
    validate_site(&site, &scope.wedding_plan_id, &scope.response_workspace_id)?;
    let public_id: String = row.get("public_id");
    let projection = public_projection(&site, &public_id, revision)?;
    let receipt_id = format!("wedding-rsvp-site-publication-{}", Ulid::new());
    let published_at = Utc::now().to_rfc3339();
    let event = json!({"kind":RECEIPT_KIND,"contract_version":1,"site_id":scope_fields(&site).0,"public_id":public_id,"published_revision":revision,"publication_receipt_id":receipt_id,"encryption_key_id":request.encryption_key_id,"published_at":published_at});
    append_afp(&mut tx, &scope.owner_user_id, &user.id, RECEIPT_KIND, &scope.wedding_plan_id, &scope.response_workspace_id, &event, &request.idempotency_key).await?;
    let row = sqlx::query("UPDATE wedding_rsvp_invitation_sites SET publication_status='published',published_revision=$4,published_projection=$5,publication_receipt_id=$6,published_at=$7::timestamptz,updated_at=NOW() WHERE owner_user_id=$1 AND wedding_plan_id=$2 AND response_workspace_id=$3 RETURNING draft_site,public_id,draft_revision,publication_status,published_revision,publication_receipt_id,published_at::text")
        .bind(&scope.owner_user_id).bind(&scope.wedding_plan_id).bind(&scope.response_workspace_id).bind(revision).bind(projection).bind(&receipt_id).bind(&published_at)
        .fetch_one(&mut *tx).await.map_err(store_error)?;
    let reply = row_reply(&row);
    store_command(&mut tx, &scope.owner_user_id, &request.idempotency_key, "publish", &request_fingerprint, &reply).await?;
    tx.commit().await.map_err(store_error)?;
    Ok(Json(reply))
}

async fn unpublish_http(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(request): Json<UnpublishRequest>,
) -> Result<Json<SiteReply>, (StatusCode, String)> {
    let user = authenticated_user(&state.db, &headers).await?;
    if request.expected_revision < 1 || !valid_id(&request.idempotency_key) { return Err(bad("The invitation unpublish request is invalid.")) }
    let scope = resolve_wedding_scope(&state.db, &user.id, &request.wedding_plan_id, &request.response_workspace_id).await?;
    if !owner_enabled(&scope.owner_user_id) { return Err(unavailable()) }
    let request_value = json!({"command":"unpublish","expected_revision":request.expected_revision,"plan":scope.wedding_plan_id,"workspace":scope.response_workspace_id});
    let request_fingerprint = fingerprint(&request_value);
    let mut tx = state.db.pool.begin().await.map_err(store_error)?;
    if let Some(reply) = replay(&mut tx, &scope.owner_user_id, &request.idempotency_key, &request_fingerprint).await? { tx.commit().await.map_err(store_error)?; return Ok(Json(reply)); }
    let row = sqlx::query("SELECT draft_site,public_id,draft_revision,publication_status,published_revision,publication_receipt_id,published_at::text FROM wedding_rsvp_invitation_sites WHERE owner_user_id=$1 AND wedding_plan_id=$2 AND response_workspace_id=$3 FOR UPDATE")
        .bind(&scope.owner_user_id).bind(&scope.wedding_plan_id).bind(&scope.response_workspace_id)
        .fetch_optional(&mut *tx).await.map_err(store_error)?.ok_or_else(unavailable)?;
    if row.get::<i64,_>("draft_revision") != request.expected_revision { return Err(conflict("A newer invitation draft is available. Reload it before unpublishing.")) }
    let event = json!({"kind":RECEIPT_KIND,"contract_version":1,"action":"unpublished","site_id":scope_fields(&row.get::<Value,_>("draft_site")).0,"revision":request.expected_revision,"created_at":Utc::now().to_rfc3339()});
    append_afp(&mut tx, &scope.owner_user_id, &user.id, RECEIPT_KIND, &scope.wedding_plan_id, &scope.response_workspace_id, &event, &request.idempotency_key).await?;
    let row = sqlx::query("UPDATE wedding_rsvp_invitation_sites SET publication_status='unpublished',updated_at=NOW() WHERE owner_user_id=$1 AND wedding_plan_id=$2 AND response_workspace_id=$3 RETURNING draft_site,public_id,draft_revision,publication_status,published_revision,publication_receipt_id,published_at::text")
        .bind(&scope.owner_user_id).bind(&scope.wedding_plan_id).bind(&scope.response_workspace_id)
        .fetch_one(&mut *tx).await.map_err(store_error)?;
    let reply = row_reply(&row);
    store_command(&mut tx, &scope.owner_user_id, &request.idempotency_key, "unpublish", &request_fingerprint, &reply).await?;
    tx.commit().await.map_err(store_error)?;
    Ok(Json(reply))
}

async fn require_site_recipient(state: &AppState, headers: &HeaderMap, public_id: &str) -> Result<(), (StatusCode, String)> {
    let private: bool = sqlx::query_scalar("SELECT COALESCE(published_projection->>'accessMode','link')='recipient_only' FROM wedding_rsvp_invitation_sites WHERE public_id=$1 AND publication_status='published'")
        .bind(public_id).fetch_optional(&state.db.pool).await.map_err(store_error)?.ok_or_else(unavailable)?;
    if !private { return Ok(()) }
    let denied = || (StatusCode::FORBIDDEN, "Sign in with the verified email account invited by the couple, then reopen this invitation.".to_string());
    let user = authenticated_user(&state.db, headers).await.map_err(|_| denied())?;
    if !state.db.is_user_email_verified(&user.id).await.map_err(store_error)? { return Err(denied()) }
    let allowed: bool = sqlx::query_scalar("SELECT EXISTS(SELECT 1 FROM wedding_rsvp_capability_grants g JOIN wedding_rsvp_invitation_sites s ON s.owner_user_id=g.owner_user_id AND s.wedding_plan_id=g.wedding_plan_id AND s.response_workspace_id=g.response_workspace_id WHERE s.public_id=$1 AND lower(g.recipient_email)=lower($2) AND g.revoked_at IS NULL AND g.expires_at>NOW())")
        .bind(public_id).bind(&user.email).fetch_one(&state.db.pool).await.map_err(store_error)?;
    if !allowed { return Err(denied()) }
    Ok(())
}

async fn public_http(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Path(public_id): Path<String>,
) -> Result<impl IntoResponse, (StatusCode, String)> {
    enforce_rate_limit(&state, public_rate_limit_key("wedding_rsvp_site_public", &headers), RateLimitPolicy { max_requests: 120, window: Duration::from_secs(3600) }).await?;
    if !valid_public_id(&public_id) { return Err(unavailable()) }
    require_site_recipient(&state, &headers, &public_id).await?;
    let row = sqlx::query_as::<_, (Value, String)>("SELECT published_projection,owner_user_id FROM wedding_rsvp_invitation_sites WHERE public_id=$1 AND publication_status='published'")
        .bind(&public_id).fetch_optional(&state.db.pool).await.map_err(store_error)?.ok_or_else(unavailable)?;
    if !owner_enabled(&row.1) { return Err(unavailable()) }
    Ok(([
        (CACHE_CONTROL, "private, no-store"),
        (HeaderName::from_static("x-robots-tag"), "noindex, nofollow"),
    ], Json(row.0)))
}

async fn upload_asset_http(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    mut multipart: Multipart,
) -> Result<Json<Value>, (StatusCode, String)> {
    enforce_rate_limit(&state, authenticated_rate_limit_key("wedding_rsvp_site_asset", &headers), RateLimitPolicy { max_requests: 20, window: Duration::from_secs(3600) }).await?;
    let user = authenticated_user(&state.db, &headers).await?;
    let mut wedding_plan_id = None;
    let mut response_workspace_id = None;
    let mut alt_text = None;
    let mut bytes = None;
    let mut mime_type = None;
    while let Some(field) = multipart.next_field().await.map_err(|_| bad("The invitation photo upload is invalid."))? {
        match field.name() {
            Some("wedding_plan_id") => wedding_plan_id = Some(field.text().await.map_err(|_| bad("The Wedding plan is invalid."))?),
            Some("response_workspace_id") => response_workspace_id = Some(field.text().await.map_err(|_| bad("The Wedding workspace is invalid."))?),
            Some("alt_text") => alt_text = Some(field.text().await.map_err(|_| bad("The photo description is invalid."))?),
            Some("file") => {
                mime_type = field.content_type().map(str::to_string);
                bytes = Some(field.bytes().await.map_err(|_| bad("The invitation photo could not be read."))?.to_vec());
            }
            _ => {}
        }
    }
    let plan = wedding_plan_id.unwrap_or_default();
    let workspace = response_workspace_id.unwrap_or_default();
    let scope = resolve_wedding_scope(&state.db, &user.id, &plan, &workspace).await?;
    if !owner_enabled(&scope.owner_user_id) { return Err(unavailable()) }
    let source = bytes.filter(|value| !value.is_empty()).ok_or_else(|| bad("Choose a JPEG, PNG or WebP photo."))?;
    if source.len() > super::wedding_vendor_photo_routes::MAX_IMAGE_BYTES { return Err((StatusCode::PAYLOAD_TOO_LARGE, "The invitation photo exceeds 15 MB.".into())) }
    let format = match mime_type.as_deref() {
        Some("image/jpeg") => ImageFormat::Jpeg,
        Some("image/png") => ImageFormat::Png,
        Some("image/webp") => ImageFormat::WebP,
        _ => return Err(bad("Choose a JPEG, PNG or WebP photo.")),
    };
    let image = super::wedding_vendor_photo_routes::decode_upload(&source, format).map_err(|_| bad("The invitation photo is not readable."))?;
    let dimensions = image.dimensions();
    let prepared = super::wedding_vendor_photo_routes::encode_webp(&image, 1600).map_err(|_| bad("The invitation photo could not be prepared."))?;
    let alt = alt_text.unwrap_or_default().trim().to_string();
    if alt.chars().count() > 300 || alt.chars().any(char::is_control) { return Err(bad("Photo descriptions are limited to 300 characters.")) }
    let asset_id = Ulid::new().to_string();
    let object_key = format!("wedding-public/invitations/{}/{asset_id}.webp", scope.owner_user_id);
    let client = seaweedfs_client().ok_or_else(|| (StatusCode::SERVICE_UNAVAILABLE, "Public invitation photo storage is unavailable.".into()))?;
    if !upload_object_payload(&client, &object_key, prepared.clone(), "image/webp").await {
        return Err((StatusCode::SERVICE_UNAVAILABLE, "The invitation photo could not be stored.".into()));
    }
    let inserted = sqlx::query("INSERT INTO wedding_rsvp_invitation_site_assets (asset_id,owner_user_id,wedding_plan_id,response_workspace_id,object_key,alt_text,width,height,bytes) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)")
        .bind(&asset_id).bind(&scope.owner_user_id).bind(&scope.wedding_plan_id).bind(&scope.response_workspace_id)
        .bind(&object_key).bind((!alt.is_empty()).then_some(alt.clone())).bind(dimensions.0 as i32).bind(dimensions.1 as i32).bind(prepared.len() as i64)
        .execute(&state.db.pool).await;
    if inserted.is_err() {
        let _ = delete_object_payload(&client, &object_key).await;
        return Err((StatusCode::SERVICE_UNAVAILABLE, "The invitation photo record could not be saved.".into()));
    }
    Ok(Json(json!({
        "asset_ref": format!("public_wedding_asset:{asset_id}"),
        "asset_url": format!("/wedding/rsvp/sites/assets/public/{asset_id}"),
        "alt_text": (!alt.is_empty()).then_some(alt),
        "metadata_removed": true
    })))
}

async fn public_asset_http(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Path(asset_id): Path<String>,
) -> Result<Response, (StatusCode, String)> {
    enforce_rate_limit(&state, public_rate_limit_key("wedding_rsvp_site_public_asset", &headers), RateLimitPolicy { max_requests: 240, window: Duration::from_secs(3600) }).await?;
    if Ulid::from_string(&asset_id).is_err() { return Err(unavailable()) }
    let asset = sqlx::query_as::<_, (String, String, String)>(
        "SELECT a.object_key,a.owner_user_id,s.public_id FROM wedding_rsvp_invitation_site_assets a JOIN wedding_rsvp_invitation_sites s ON s.owner_user_id=a.owner_user_id AND s.wedding_plan_id=a.wedding_plan_id AND s.response_workspace_id=a.response_workspace_id WHERE a.asset_id=$1 AND a.status='live' AND s.publication_status='published' AND s.published_projection::text LIKE '%' || $2 || '%'"
    ).bind(&asset_id).bind(format!("public_wedding_asset:{asset_id}")).fetch_optional(&state.db.pool).await.map_err(store_error)?.ok_or_else(unavailable)?;
    if !owner_enabled(&asset.1) { return Err(unavailable()) }
    require_site_recipient(&state, &headers, &asset.2).await?;
    let client = seaweedfs_client().ok_or_else(unavailable)?;
    let bytes = download_object_payload(&client, &asset.0).await.map_err(|_| unavailable())?;
    Response::builder().status(StatusCode::OK)
        .header(CONTENT_TYPE, "image/webp").header(CACHE_CONTROL, "private, no-store")
        .header("x-content-type-options", "nosniff").body(Body::from(bytes))
        .map_err(|_| unavailable())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn valid_site() -> Value {
        json!({
            "siteId":"wedding_rsvp_invitation_site:plan-1","contractVersion":1,
            "weddingPlanId":"plan-1","responseWorkspaceId":"workspace-1",
            "theme":{"id":"modern_classic_garden","paletteId":"eucalyptus_ivory","fontPairId":"classic_serif"},
            "rsvpCollectionEnabled":true, "motion":"calm",
            "blocks":[{"id":"hero-1","type":"hero","enabled":true,"content":{"heading":"Alex & Sam","introduction":"Join us","assetRef":null,"altText":null,"decorative":false,"rsvpJumpLabel":"RSVP"},"bindings":[],"presentation":{"align":"center","tone":"soft"}},{"id":"rsvp-1","type":"rsvp","enabled":true,"content":{"heading":"Can you join us?","deadlineText":"1 October","helpText":"Use your private link."},"bindings":[],"presentation":{"align":"center","tone":"accent"}}]
        })
    }

    #[test]
    fn private_access_survives_public_projection() {
        let mut site = valid_site();
        site["accessMode"] = json!("recipient_only");
        assert_eq!(public_projection(&site,"abcdefghijklmnopqrstuvwx",1).unwrap()["accessMode"],"recipient_only");
        site["accessMode"] = json!("unknown");
        assert!(validate_site(&site,"plan-1","workspace-1").is_err());
    }

    #[test]
    fn draft_validation_rejects_scope_and_script_url_injection() {
        assert!(validate_site(&valid_site(), "plan-1", "workspace-1").is_ok());
        let mut foreign = valid_site();
        foreign["responseWorkspaceId"] = json!("workspace-2");
        assert!(validate_site(&foreign, "plan-1", "workspace-1").is_err());
        let mut unsafe_site = valid_site();
        unsafe_site["blocks"][0]["content"]["directionsUrl"] = json!("javascript:alert(1)");
        assert!(validate_site(&unsafe_site, "plan-1", "workspace-1").is_err());
    }

    #[test]
    fn public_projection_strips_bindings_and_enforces_footer() {
        let projection = public_projection(&valid_site(), "abcdefghijklmnopqrstuvwx", 3).unwrap();
        assert_eq!(projection["revision"], 3);
        assert_eq!(projection["templateId"], "eucalyptus");
        assert_eq!(projection["footer"]["label"], "Made with OmnyID Weddings");
        assert!(projection["blocks"][0].get("bindings").is_none());
        assert!(!projection.to_string().contains("workspace-1"));
    }

    #[test]
    fn gallery_and_motion_are_bounded_before_a_public_projection() {
        let mut site = valid_site();
        site["motion"] = json!("lively");
        site["blocks"].as_array_mut().unwrap().push(json!({
            "id":"gallery-1","type":"gallery","enabled":true,
            "content":{"heading":"Photos","images":[{"assetRef":"public_wedding_asset:gallery-photo-1","altText":"A garden ceremony","decorative":false,"caption":null}]},
            "bindings":[],"presentation":{"align":"left","tone":"plain"}
        }));
        assert!(validate_site(&site, "plan-1", "workspace-1").is_ok());
        let projection = public_projection(&site, "abcdefghijklmnopqrstuvwx", 3).unwrap();
        assert_eq!(projection["motion"], "lively");
        assert_eq!(projection["blocks"].as_array().unwrap().last().unwrap()["type"], "gallery");

        site["blocks"].as_array_mut().unwrap().last_mut().unwrap()["content"]["images"] = json!(vec![json!({"assetRef":"public_wedding_asset:photo-1"}); 9]);
        assert!(validate_site(&site, "plan-1", "workspace-1").is_err());
    }

    #[test]
    fn public_ids_are_opaque_and_bounded() {
        let first = random_public_id();
        let second = random_public_id();
        assert!(valid_public_id(&first));
        assert_ne!(first, second);
        assert!(!valid_public_id("alex-and-sam"));
    }

    #[test]
    fn pilot_allowlist_matches_only_an_exact_owner_id() {
        assert!(owner_is_allowlisted("owner-one, owner-two", "owner-two"));
        assert!(!owner_is_allowlisted("owner-one, owner-two", "owner"));
        assert!(!owner_is_allowlisted("", "owner-one"));
    }
}
