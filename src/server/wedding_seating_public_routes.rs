//! Explicit, expiring publication of a name-query projection, never a guest index.
use super::{canonical_messages, storage_error, PLAN_ARTIFACT_ID, seating_artifact_id};
use super::super::{AppState, RateLimitPolicy, auth::{authenticated_user, public_rate_limit_key}, enforce_rate_limit, wedding_scope::resolve_wedding_seating_scope};
use axum::{extract::{Path, Query, State}, http::{HeaderMap, StatusCode, header::CACHE_CONTROL}, routing::{get, post}, Json, Router};
use chrono::{DateTime, Utc};
use serde::Deserialize;
use serde_json::{json, Value};
use sqlx::Row;
use std::{sync::Arc, time::Duration};
use unicode_normalization::UnicodeNormalization;
use sha2::{Digest, Sha256};

pub(super) fn routes() -> Router<Arc<AppState>> {
    Router::new().route("/wedding/seating/publication", get(status).post(publish))
        .route("/wedding/seating/lookup/{public_id}", post(lookup))
}
type Error = (StatusCode, String);
fn bad(text: &str) -> Error { (StatusCode::BAD_REQUEST, text.into()) }
fn unavailable() -> Error { (StatusCode::NOT_FOUND, "This seating page is unavailable or has expired.".into()) }
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Scope { wedding_plan_id: String, response_workspace_id: String }
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Publish {
    wedding_plan_id: String, response_workspace_id: String, expected_revision: i64,
    enabled: bool, expires_at: String, title: String, event_information: String,
    show_chair: bool, show_tablemates: bool,
    #[serde(default)] show_meal: bool,
    #[serde(default)] link_name: String,
    #[serde(default)] guest_details: std::collections::HashMap<String, GuestDetail>,
}
#[derive(Deserialize, serde::Serialize)]
#[serde(deny_unknown_fields)]
struct GuestDetail { #[serde(default)] aliases: Vec<String>, #[serde(default)] meal: String }
async fn owner(state: &AppState, headers: &HeaderMap, plan: &str, workspace: &str) -> Result<String, Error> {
    let actor = authenticated_user(&state.db, headers).await?;
    let scope = resolve_wedding_seating_scope(&state.db, &actor.id, plan, workspace).await?;
    if scope.role != "owner" && scope.role != "co_owner" { return Err((StatusCode::FORBIDDEN, "Only the couple can publish guest lookup.".into())); }
    Ok(scope.owner_user_id)
}
fn response(row: &sqlx::postgres::PgRow) -> Value {
    json!({"public_id": row.get::<String,_>("public_id"), "revision": row.get::<i64,_>("revision"), "enabled": row.get::<bool,_>("enabled"), "expires_at": row.get::<DateTime<Utc>,_>("expires_at"), "settings": row.get::<Value,_>("settings")})
}
async fn status(State(state): State<Arc<AppState>>, headers: HeaderMap, Query(scope): Query<Scope>) -> Result<Json<Value>, Error> {
    let owner = owner(&state, &headers, &scope.wedding_plan_id, &scope.response_workspace_id).await?;
    let row = sqlx::query("SELECT * FROM wedding_seating_public_lookup WHERE owner_user_id=$1 AND wedding_plan_id=$2 AND response_workspace_id=$3")
        .bind(owner).bind(scope.wedding_plan_id).bind(scope.response_workspace_id).fetch_optional(&state.db.pool).await.map_err(storage_error)?;
    Ok(Json(row.as_ref().map(response).unwrap_or(json!({"revision":0,"enabled":false}))))
}
async fn publish(State(state): State<Arc<AppState>>, headers: HeaderMap, Json(input): Json<Publish>) -> Result<Json<Value>, Error> {
    let owner = owner(&state, &headers, &input.wedding_plan_id, &input.response_workspace_id).await?;
    let expiry = DateTime::parse_from_rfc3339(&input.expires_at).map_err(|_| bad("Choose a valid expiry date."))?.with_timezone(&Utc);
    if input.enabled && (expiry <= Utc::now() || expiry > Utc::now() + chrono::Duration::days(730)) { return Err(bad("Expiry must be in the future, within two years.")); }
    if input.title.trim().is_empty() || input.title.len() > 160 || input.event_information.len() > 2000 || input.expected_revision < 0 { return Err(bad("Check the title and event information.")); }
    if input.link_name.len() > 40 || !input.link_name.chars().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '-') || input.guest_details.len() > 1000 || input.guest_details.iter().any(|(id, detail)| id.len() > 160 || detail.meal.len() > 250 || detail.aliases.len() > 5 || detail.aliases.iter().any(|alias| alias.len() > 160 || normalized(alias).chars().count() < 3)) { return Err(bad("Check guest aliases, meals and the custom link name.")); }
    let mut tx = state.db.pool.begin().await.map_err(storage_error)?;
    sqlx::query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))").bind(format!("seat-publication:{owner}:{}:{}", input.wedding_plan_id, input.response_workspace_id)).execute(&mut *tx).await.map_err(storage_error)?;
    let previous = sqlx::query("SELECT revision,public_id FROM wedding_seating_public_lookup WHERE owner_user_id=$1 AND wedding_plan_id=$2 AND response_workspace_id=$3 FOR UPDATE")
        .bind(&owner).bind(&input.wedding_plan_id).bind(&input.response_workspace_id).fetch_optional(&mut *tx).await.map_err(storage_error)?;
    let revision = previous.as_ref().map(|r| r.get::<i64,_>("revision")).unwrap_or(0);
    if revision != input.expected_revision { return Err((StatusCode::CONFLICT, "Publication changed elsewhere. Reload before saving.".into())); }
    let id = previous.as_ref().map(|r| r.get::<String,_>("public_id")).unwrap_or_else(|| { let suffix = ulid::Ulid::new(); if input.link_name.is_empty() { suffix.to_string() } else { format!("{}-{suffix}", input.link_name) } });
    let settings = json!({"title":input.title.trim(),"event_information":input.event_information.trim(),"show_chair":input.show_chair,"show_tablemates":input.show_tablemates,"show_meal":input.show_meal,"guest_details":input.guest_details});
    let row = sqlx::query("INSERT INTO wedding_seating_public_lookup(owner_user_id,wedding_plan_id,response_workspace_id,public_id,revision,enabled,expires_at,settings) VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT(owner_user_id,wedding_plan_id,response_workspace_id) DO UPDATE SET revision=EXCLUDED.revision,enabled=EXCLUDED.enabled,expires_at=EXCLUDED.expires_at,settings=EXCLUDED.settings,updated_at=NOW() RETURNING *")
        .bind(owner).bind(input.wedding_plan_id).bind(input.response_workspace_id).bind(id).bind(revision + 1).bind(input.enabled).bind(expiry).bind(settings)
        .fetch_one(&mut *tx).await.map_err(storage_error)?;
    tx.commit().await.map_err(storage_error)?;
    Ok(Json(response(&row)))
}
fn normalized(value: &str) -> String {
    value.nfkd().filter(|c| !unicode_normalization::char::is_combining_mark(*c)).flat_map(char::to_lowercase)
        .map(|c| if c.is_alphanumeric() { c } else { ' ' }).collect::<String>().split_whitespace().collect::<Vec<_>>().join(" ")
}
fn name_matches(query: &str, name: &str) -> bool {
    let q = normalized(query); let n = normalized(name);
    if q == n { return true; }
    // Full names only: no prefix browsing. One typo is allowed for longer names.
    if q.chars().count() < 7 || q.split_whitespace().count() < 2 || n.split_whitespace().count() < 2 { return false; }
    let a: Vec<char> = q.chars().collect(); let b: Vec<char> = n.chars().collect();
    if a.len().abs_diff(b.len()) > 1 { return false; }
    let (mut i, mut j, mut edits) = (0, 0, 0);
    while i < a.len() && j < b.len() {
        if a[i] == b[j] { i += 1; j += 1; continue; }
        edits += 1; if edits > 1 { return false; }
        if i + 1 < a.len() && j + 1 < b.len() && a[i] == b[j + 1] && a[i + 1] == b[j] { i += 2; j += 2; continue; }
        if a.len() >= b.len() { i += 1; } if b.len() >= a.len() { j += 1; }
    }
    edits + (a.len() - i) + (b.len() - j) <= 1
}
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Search { name: String }
async fn lookup(State(state): State<Arc<AppState>>, headers: HeaderMap, Path(id): Path<String>, Json(search): Json<Search>) -> Result<([(axum::http::HeaderName, &'static str); 2], Json<Value>), Error> {
    enforce_rate_limit(&state, public_rate_limit_key("wedding_seat_lookup", &headers), RateLimitPolicy { max_requests: 1200, window: Duration::from_secs(3600) }).await?;
    if !(26..=67).contains(&id.len()) || !id.chars().all(|c| c.is_ascii_alphanumeric() || c == '-') { return Err(unavailable()); }
    if search.name.len() > 160 || (!search.name.is_empty() && normalized(&search.name).chars().count() < 3) { return Err(bad("Enter your full name.")); }
    if !search.name.is_empty() {
        let key = format!("{}:{}", public_rate_limit_key("wedding_seat_name", &headers), hex::encode(Sha256::digest(normalized(&search.name).as_bytes())));
        enforce_rate_limit(&state, key, RateLimitPolicy { max_requests: 20, window: Duration::from_secs(3600) }).await?;
    }
    let row = sqlx::query("SELECT owner_user_id,wedding_plan_id,response_workspace_id,settings FROM wedding_seating_public_lookup WHERE public_id=$1 AND enabled=true AND expires_at>NOW()")
        .bind(id).fetch_optional(&state.db.pool).await.map_err(storage_error)?.ok_or_else(unavailable)?;
    let settings: Value = row.get("settings");
    let messages = canonical_messages(&state, &row.get::<String,_>("owner_user_id"), &row.get::<String,_>("wedding_plan_id"), &row.get::<String,_>("response_workspace_id"), 1000).await?;
    let current = messages.iter().filter(|m| seating_artifact_id(m).as_deref() == Some(PLAN_ARTIFACT_ID)).max_by_key(|m| m.metadata.as_ref().and_then(|v| v.get("seating_revision").or_else(|| v.get("seatingRevision"))).and_then(Value::as_i64).unwrap_or(1));
    let empty = Vec::new();
    let assignments = current.and_then(|m| m.content.get("assignments")).and_then(Value::as_array).unwrap_or(&empty);
    let layout = current.and_then(|m| m.content.get("table_layout")).and_then(Value::as_array).unwrap_or(&empty);
    let matches: Vec<Value> = assignments.iter().filter(|a| {
        if search.name.is_empty() { return false; }
        if name_matches(&search.name, a["personLabel"].as_str().unwrap_or("")) { return true; }
        settings["guest_details"][a["personId"].as_str().unwrap_or("")]["aliases"].as_array()
            .is_some_and(|aliases| aliases.iter().any(|alias| alias.as_str().is_some_and(|alias| name_matches(&search.name, alias))))
    }).take(3).map(|a| {
        let table = a.get("tableId").and_then(Value::as_str).unwrap_or("");
        let position = layout.iter().find(|t| t.get("tableId").and_then(Value::as_str) == Some(table));
        let tablemates: Vec<String> = if settings["show_tablemates"] == true { assignments.iter().filter(|other| other["tableId"] == a["tableId"] && other["personId"] != a["personId"]).filter_map(|other| other["personLabel"].as_str()?.split_whitespace().next().map(str::to_string)).take(40).collect() } else { Vec::new() };
        json!({"name":a["personLabel"],"table":a["tableLabel"],"chair":if settings["show_chair"] == true { a.get("seatId").and_then(Value::as_str).and_then(|s| s.rsplit(":seat:").next()).filter(|s| s.chars().all(|c| c.is_ascii_digit())) } else { None },"meal": if settings["show_meal"] == true { settings["guest_details"][a["personId"].as_str().unwrap_or("")]["meal"].as_str() } else { None }, "tablemates":tablemates,"position":position.map(|p| json!({"x":p["x"],"y":p["y"]}))})
    }).collect();
    let map: Vec<Value> = layout.iter().map(|t| json!({"label":t["label"],"x":t["x"],"y":t["y"]})).collect();
    Ok(([(CACHE_CONTROL, "no-store"), (axum::http::HeaderName::from_static("x-robots-tag"), "noindex, nofollow")], Json(json!({"title":settings["title"],"event_information":settings["event_information"],"matches":matches,"map":map}))))
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test] fn lookup_matches_accents_and_one_typo_without_prefix_browsing() {
        assert!(name_matches("Jose Garcia", "José García"));
        assert!(name_matches("Jsoe Garcia", "José García"));
        assert!(name_matches("Jose Garci", "José García"));
        assert!(!name_matches("Jose", "José García"));
        assert!(!name_matches("Jo", "José García"));
        assert!(!name_matches("Jane Smith", "John Smith"));
    }
}
