//! Operator-managed public creative, aggregate clicks and branded planner configuration.
//! A portal membership never grants the vendor access to a couple's data.
use super::{AppState, auth::authenticated_user};
use axum::{
    Json, Router,
    extract::{DefaultBodyLimit, Path, Query, State},
    http::{HeaderMap, StatusCode},
    response::{IntoResponse, Response},
    routing::{get, post},
};
use base64::{Engine, engine::general_purpose::STANDARD};
use serde::Deserialize;
use serde_json::{Value, json};
use sqlx::Row;
use std::{io::Cursor, sync::Arc};
type Error = (StatusCode, String);
fn bad(message: &str) -> Error {
    (StatusCode::BAD_REQUEST, message.into())
}
fn db(_: sqlx::Error) -> Error {
    (
        StatusCode::SERVICE_UNAVAILABLE,
        "Partner content is unavailable.".into(),
    )
}
pub(super) fn routes() -> Router<Arc<AppState>> {
    Router::new()
        .route("/admin/wedding/partner-content", get(admin_list).post(save))
        .route("/wedding/partner-content", get(list))
        .route("/wedding/partner-content/{id}/image", get(photo))
        .route("/wedding/partner-content/{id}/click", post(click))
        .route("/wedding/partner-portal/{slug}", get(portal))
        .route("/wedding/partner-profile", get(profile).post(join))
        .layer(DefaultBodyLimit::max(3 * 1024 * 1024))
}
async fn operator(state: &AppState, headers: &HeaderMap) -> Result<(), Error> {
    let u = authenticated_user(&state.db, headers).await?;
    if !super::cost_controls::operator_access_allowed(&u.email) {
        return Err((
            StatusCode::FORBIDDEN,
            "Administrator access required.".into(),
        ));
    }
    Ok(())
}
pub(super) const FEATURES: &[&str] = &[
    "people",
    "rsvp",
    "plan",
    "budget",
    "response_queue",
    "memories",
    "registry",
    "documents",
    "seating",
    "experimental",
];
fn website(s: &str) -> Result<(), Error> {
    let u = reqwest::Url::parse(s).map_err(|_| bad("Use a complete HTTPS website address."))?;
    if u.scheme() != "https"
        || u.host_str().is_none()
        || !u.username().is_empty()
        || u.password().is_some()
    {
        return Err(bad(
            "Use a complete HTTPS website address without credentials.",
        ));
    }
    Ok(())
}
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Save {
    id: Option<String>,
    expected_revision: i64,
    kind: String,
    slug: Option<String>,
    active: bool,
    document: Value,
    image_base64: Option<String>,
}
fn validate(r: &Save) -> Result<(), Error> {
    if !["sponsor", "favour", "portal"].contains(&r.kind.as_str()) {
        return Err(bad("Unknown content type."));
    }
    for (key, max, required) in [
        ("heading", 120, true),
        ("subheading", 240, true),
        ("description", 2000, false),
        ("category", 80, r.kind == "sponsor"),
        ("website", 1000, true),
    ] {
        let s = r.document.get(key).and_then(Value::as_str).unwrap_or("");
        if s.len() > max || (required && s.trim().is_empty()) {
            return Err(bad(
                "Complete the required fields within their length limits.",
            ));
        }
    }
    website(r.document["website"].as_str().unwrap_or(""))?;
    if r.kind == "portal" {
        let slug = r.slug.as_deref().unwrap_or("");
        if slug.len() < 3
            || slug.len() > 60
            || !slug
                .bytes()
                .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-')
        {
            return Err(bad(
                "Portal slug must be 3–60 lowercase letters, numbers or hyphens.",
            ));
        }
        let features = r.document["features"]
            .as_array()
            .ok_or_else(|| bad("Select portal features."))?;
        if features
            .iter()
            .any(|v| !FEATURES.contains(&v.as_str().unwrap_or("")))
        {
            return Err(bad("Unknown portal feature."));
        }
    }
    if r.document.to_string().len() > 6000 {
        return Err(bad("Content is too large."));
    }
    Ok(())
}
fn projection(row: &sqlx::postgres::PgRow) -> Value {
    let id: String = row.get("id");
    let d: Value = row.get("document");
    let kind: String = row.get("kind");
    let mut v = json!({"id":id,"kind":kind,"revision":row.get::<i64,_>("revision"),"image_url":format!("/wedding/partner-content/{id}/image"),"website":d["website"],"category":d["category"]});
    if kind == "portal" {
        v["heading"] = d["heading"].clone();
        v["subheading"] = d["subheading"].clone();
        v["features"] = d["features"].clone();
        v["slug"] = json!(row.get::<Option<String>, _>("slug"));
    }
    v
}
async fn admin_list(State(s): State<Arc<AppState>>, h: HeaderMap) -> Result<Json<Value>, Error> {
    operator(&s, &h).await?;
    let rows=sqlx::query("SELECT id,kind,slug,revision,active,document FROM wedding_partner_content ORDER BY updated_at DESC LIMIT 200").fetch_all(&s.db.pool).await.map_err(db)?;
    let days=sqlx::query("SELECT content_id,to_char(clicked_at AT TIME ZONE 'UTC','YYYY-MM-DD') AS click_day,COUNT(*)::bigint clicks FROM wedding_partner_clicks WHERE clicked_at>NOW()-INTERVAL '90 days' GROUP BY content_id,click_day ORDER BY click_day").fetch_all(&s.db.pool).await.map_err(db)?;
    let recent=sqlx::query("SELECT content_id,clicked_at FROM wedding_partner_clicks ORDER BY clicked_at DESC LIMIT 100").fetch_all(&s.db.pool).await.map_err(db)?;
    Ok(Json(
        json!({"items":rows.iter().map(|r|json!({"id":r.get::<String,_>("id"),"kind":r.get::<String,_>("kind"),"slug":r.get::<Option<String>,_>("slug"),"revision":r.get::<i64,_>("revision"),"active":r.get::<bool,_>("active"),"document":r.get::<Value,_>("document")})).collect::<Vec<_>>(),"daily":days.iter().map(|r|json!({"id":r.get::<String,_>("content_id"),"day":r.get::<String,_>("click_day"),"clicks":r.get::<i64,_>("clicks")})).collect::<Vec<_>>(),"recent":recent.iter().map(|r|json!({"id":r.get::<String,_>("content_id"),"at":r.get::<chrono::DateTime<chrono::Utc>,_>("clicked_at")})).collect::<Vec<_>>()}),
    ))
}
async fn save(
    State(s): State<Arc<AppState>>,
    h: HeaderMap,
    Json(r): Json<Save>,
) -> Result<Json<Value>, Error> {
    operator(&s, &h).await?;
    validate(&r)?;
    let id =
        r.id.clone()
            .unwrap_or_else(|| ulid::Ulid::new().to_string());
    let image = if let Some(encoded) = r.image_base64 {
        let bytes = STANDARD
            .decode(encoded)
            .map_err(|_| bad("Invalid image."))?;
        if bytes.len() > 2 * 1024 * 1024 {
            return Err(bad("Image must be smaller than 2 MB."));
        }
        let reader = image::ImageReader::new(Cursor::new(&bytes))
            .with_guessed_format()
            .map_err(|_| bad("Invalid image."))?;
        if !matches!(
            reader.format(),
            Some(image::ImageFormat::Jpeg | image::ImageFormat::Png | image::ImageFormat::WebP)
        ) {
            return Err(bad("Choose a JPEG, PNG or WebP image."));
        }
        let (w, h) = reader
            .into_dimensions()
            .map_err(|_| bad("Invalid image."))?;
        if w == 0 || h == 0 || w > 4096 || h > 4096 {
            return Err(bad("Image dimensions must be within 4096 pixels."));
        }
        let img = image::load_from_memory(&bytes)
            .map_err(|_| bad("Invalid image."))?
            .thumbnail(1600, 900);
        let mut out = Cursor::new(Vec::new());
        img.write_to(&mut out, image::ImageFormat::Png)
            .map_err(|_| bad("Invalid image."))?;
        Some(out.into_inner())
    } else {
        None
    };
    let row=if r.expected_revision==0 {
  sqlx::query("INSERT INTO wedding_partner_content(id,kind,slug,active,document,image) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING RETURNING revision")
   .bind(&id).bind(&r.kind).bind(if r.kind=="portal"{r.slug.as_deref()}else{None}).bind(r.active).bind(&r.document).bind(image.ok_or_else(||bad("Choose a photo."))?).fetch_optional(&s.db.pool).await.map_err(db)?
 } else {
  sqlx::query("UPDATE wedding_partner_content SET slug=$3,active=$4,document=$5,image=COALESCE($6,image),revision=revision+1,updated_at=NOW() WHERE id=$1 AND revision=$2 AND kind=$7 RETURNING revision")
   .bind(&id).bind(r.expected_revision).bind(if r.kind=="portal"{r.slug.as_deref()}else{None}).bind(r.active).bind(&r.document).bind(image).bind(&r.kind).fetch_optional(&s.db.pool).await.map_err(db)?
 }.ok_or((StatusCode::CONFLICT,"Content changed or slug is taken. Reload before saving.".into()))?;
    Ok(Json(
        json!({"id":id,"revision":row.get::<i64,_>("revision")}),
    ))
}
#[derive(Deserialize)]
struct Filter {
    kind: String,
    category: Option<String>,
}
async fn list(
    State(s): State<Arc<AppState>>,
    h: HeaderMap,
    Query(q): Query<Filter>,
) -> Result<Json<Value>, Error> {
    authenticated_user(&s.db, &h).await?;
    let rows=sqlx::query("SELECT * FROM wedding_partner_content WHERE active AND kind=$1 AND kind IN ('sponsor','favour') AND ($1='favour' OR lower(document->>'category')=lower($2)) ORDER BY updated_at DESC LIMIT 1").bind(q.kind).bind(q.category.unwrap_or_default()).fetch_all(&s.db.pool).await.map_err(db)?;
    Ok(Json(
        json!({"items":rows.iter().map(projection).collect::<Vec<_>>()}),
    ))
}
async fn photo(
    State(s): State<Arc<AppState>>,
    h: HeaderMap,
    Path(id): Path<String>,
) -> Result<Response, Error> {
    let row = sqlx::query("SELECT image,active FROM wedding_partner_content WHERE id=$1")
        .bind(id)
        .fetch_optional(&s.db.pool)
        .await
        .map_err(db)?
        .ok_or((StatusCode::NOT_FOUND, "Photo unavailable.".into()))?;
    if !row.get::<bool, _>("active") {
        operator(&s, &h).await?;
    }
    let bytes: Vec<u8> = row.get("image");
    Ok((
        [
            ("content-type", "image/png"),
            ("cache-control", "no-store"),
            ("x-content-type-options", "nosniff"),
        ],
        bytes,
    )
        .into_response())
}
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Click {
    event_id: String,
    confirmed: bool,
}
async fn click(
    State(s): State<Arc<AppState>>,
    h: HeaderMap,
    Path(id): Path<String>,
    Json(r): Json<Click>,
) -> Result<Json<Value>, Error> {
    authenticated_user(&s.db, &h).await?;
    if !r.confirmed
        || !(ulid::Ulid::from_string(&r.event_id).is_ok()
            || (r.event_id.len() == 32 && r.event_id.bytes().all(|b| b.is_ascii_hexdigit())))
    {
        return Err(bad("Confirm the external visit first."));
    }
    super::auth::enforce_rate_limit(
        &s,
        super::auth::authenticated_rate_limit_key("partner-click", &h),
        super::RateLimitPolicy {
            max_requests: 30,
            window: std::time::Duration::from_secs(60),
        },
    )
    .await?;
    let url:Value=sqlx::query_scalar("SELECT document->'website' FROM wedding_partner_content WHERE id=$1 AND active AND kind IN ('sponsor','favour')").bind(&id).fetch_optional(&s.db.pool).await.map_err(db)?.ok_or((StatusCode::NOT_FOUND,"This listing is no longer available.".into()))?;
    sqlx::query("INSERT INTO wedding_partner_clicks(event_id,content_id) VALUES($1,$2) ON CONFLICT DO NOTHING").bind(r.event_id).bind(id).execute(&s.db.pool).await.map_err(db)?;
    Ok(Json(json!({"website":url})))
}
async fn portal(
    State(s): State<Arc<AppState>>,
    Path(slug): Path<String>,
) -> Result<Json<Value>, Error> {
    let row = sqlx::query(
        "SELECT * FROM wedding_partner_content WHERE slug=$1 AND kind='portal' AND active",
    )
    .bind(slug)
    .fetch_optional(&s.db.pool)
    .await
    .map_err(db)?
    .ok_or((StatusCode::NOT_FOUND, "This portal is unavailable.".into()))?;
    Ok(Json(projection(&row)))
}
async fn profile(State(s): State<Arc<AppState>>, h: HeaderMap) -> Result<Json<Value>, Error> {
    let u = authenticated_user(&s.db, &h).await?;
    let row=sqlx::query("SELECT c.* FROM wedding_partner_members m JOIN wedding_partner_content c ON c.id=m.portal_id WHERE m.user_id=$1").bind(u.id).fetch_optional(&s.db.pool).await.map_err(db)?;
    Ok(Json(
        row.map(|r| {
            let mut v = projection(&r);
            v["active"] = json!(r.get::<bool, _>("active"));
            v
        })
        .unwrap_or(Value::Null),
    ))
}
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Join {
    slug: String,
}
async fn join(
    State(s): State<Arc<AppState>>,
    h: HeaderMap,
    Json(r): Json<Join>,
) -> Result<Json<Value>, Error> {
    let u = authenticated_user(&s.db, &h).await?;
    let id: String = sqlx::query_scalar(
        "SELECT id FROM wedding_partner_content WHERE slug=$1 AND kind='portal' AND active",
    )
    .bind(r.slug)
    .fetch_optional(&s.db.pool)
    .await
    .map_err(db)?
    .ok_or((StatusCode::NOT_FOUND, "This portal is unavailable.".into()))?;
    sqlx::query("INSERT INTO wedding_partner_members(user_id,portal_id) VALUES($1,$2) ON CONFLICT(user_id) DO NOTHING").bind(u.id).bind(id).execute(&s.db.pool).await.map_err(db)?;
    profile(State(s), h).await
}

fn route_feature(path: &str) -> Option<&'static str> {
    for (prefix, feature) in [
        ("/wedding/seating", "seating"),
        ("/wedding/rsvp/sites", "rsvp"),
        ("/wedding/budget", "budget"),
        ("/wedding/photo-wall", "memories"),
        ("/wedding/runsheet", "plan"),
    ] {
        if path == prefix || path.starts_with(&format!("{prefix}/")) {
            return Some(feature);
        }
    }
    None
}
pub(super) async fn feature_gate(
    State(s): State<Arc<AppState>>,
    request: axum::extract::Request,
    next: axum::middleware::Next,
) -> Response {
    if let Some(feature) = route_feature(request.uri().path()) {
        if let Ok(u) = authenticated_user(&s.db, request.headers()).await {
            let result=sqlx::query("SELECT c.active,c.document FROM wedding_partner_members m JOIN wedding_partner_content c ON c.id=m.portal_id WHERE m.user_id=$1").bind(u.id).fetch_optional(&s.db.pool).await;
            match result {
                Err(e) => return db(e).into_response(),
                Ok(Some(row)) => {
                    let d: Value = row.get("document");
                    let features = d["features"].as_array();
                    let has =
                        |f: &str| features.is_some_and(|v| v.iter().any(|x| x.as_str() == Some(f)));
                    if !row.get::<bool, _>("active")
                        || !has(feature)
                        || (["rsvp", "memories", "registry"].contains(&feature)
                            && !has("experimental"))
                    {
                        return (
                            StatusCode::FORBIDDEN,
                            "This feature is not included in your partner portal.",
                        )
                            .into_response();
                    }
                }
                Ok(None) => {}
            }
        }
    }
    next.run(request).await
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn destination_and_configuration_are_bounded() {
        for u in [
            "javascript:alert(1)",
            "http://example.com",
            "https://user:pass@example.com",
        ] {
            assert!(website(u).is_err());
        }
        assert!(website("https://example.com/custom").is_ok());
        let mut r = Save {
            id: None,
            expected_revision: 0,
            kind: "portal".into(),
            slug: Some("venue-one".into()),
            active: false,
            document: json!({"heading":"Venue","subheading":"Your planner","website":"https://example.com","features":["seating"]}),
            image_base64: None,
        };
        assert!(validate(&r).is_ok());
        r.document["features"] = json!(["admin"]);
        assert!(validate(&r).is_err());
    }
    #[test]
    fn feature_routes_match_complete_prefixes() {
        assert_eq!(
            route_feature("/wedding/seating/projections"),
            Some("seating")
        );
        assert_eq!(route_feature("/wedding/seating-other"), None);
    }
}
