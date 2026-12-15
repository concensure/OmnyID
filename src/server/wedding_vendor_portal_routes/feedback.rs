use super::{AppState, VendorPermission, database_failure, require_vendor_access};
use crate::server::{
    RateLimitPolicy,
    auth::{authenticated_user, enforce_rate_limit, public_rate_limit_key},
};
use axum::{
    Json, Router,
    extract::{DefaultBodyLimit, Path, Query, State},
    http::{HeaderMap, StatusCode},
    routing::{get, post},
};
use chrono::{NaiveDate, Utc};
use rand::RngCore;
use serde::Deserialize;
use serde_json::{Value, json};
use sha2::{Digest, Sha256};
use sqlx::Row;
use std::{sync::Arc, time::Duration};
use ulid::Ulid;
type Error = (StatusCode, String);
fn bad(s: &str) -> Error {
    (StatusCode::BAD_REQUEST, s.into())
}
fn digest(s: &str) -> String {
    hex::encode(Sha256::digest(s.as_bytes()))
}
fn token() -> String {
    let mut x = [0u8; 32];
    rand::rng().fill_bytes(&mut x);
    hex::encode(x)
}
fn missing() -> Error {
    (
        StatusCode::NOT_FOUND,
        "This private feedback form is unavailable.".into(),
    )
}
#[derive(Deserialize)]
struct VendorQuery {
    vendor_slug: String,
}
#[derive(Deserialize)]
struct Settings {
    vendor_slug: String,
    review_url: String,
    delay_days: i32,
    enabled: bool,
    #[serde(default)]
    consent_enabled: Option<bool>,
    #[serde(default)]
    private_feedback_enabled: Option<bool>,
    #[serde(default)]
    testimonials_enabled: Option<bool>,
    #[serde(default)]
    review_tracking_enabled: Option<bool>,

}
#[derive(Deserialize)]
struct Booking {
    vendor_slug: String,
    session_id: String,
    event_date: String,
}
#[derive(Deserialize)]
struct Action {
    vendor_slug: String,
    action: String,
    expected_revision: i64,
}
#[derive(Deserialize)]
struct Response {
    expected_revision: i64,
    request_opt_in: bool,
    allow_testimonial: bool,
    allow_names: bool,
    allow_photos: bool,
    channels: Vec<String>,
    display_name: String,
    rights_confirmed: bool,
    feedback: String,
    rating: Option<i32>,
    testimonial: String,
}
#[derive(Deserialize)]
struct ReviewNote {
    vendor_slug: String,
    review_url: String,
    review_text: String,
    rating: i32,
}
pub(super) fn routes() -> Router<Arc<AppState>> {
    Router::new()
        .route("/api/wedding/vendor/portal/feedback", get(dashboard))
        .route(
            "/api/wedding/vendor/portal/feedback/settings",
            post(settings),
        )
        .route(
            "/api/wedding/vendor/portal/feedback/bookings",
            post(booking),
        )
        .route("/api/wedding/vendor/portal/feedback/{id}", post(action))
        .route(
            "/api/wedding/vendor/portal/feedback/{id}/export",
            get(export),
        )
        .route("/api/wedding/vendor/portal/review-notes", post(review_note))
        .route(
            "/api/wedding/vendor/portal/review-notes/{id}/handled",
            post(review_handled),
        )
        .route("/wedding/my-vendor-feedback", get(mine))
        .route("/wedding/vendor-feedback/{id}", get(form).post(respond))
        .layer(DefaultBodyLimit::max(20000))
        .layer(axum::middleware::map_response(private_response))
}
async fn private_response(mut r: axum::response::Response) -> axum::response::Response {
    r.headers_mut()
        .insert("cache-control", "no-store".parse().unwrap());
    r.headers_mut()
        .insert("referrer-policy", "no-referrer".parse().unwrap());
    r
}
fn google_url(s: &str) -> bool {
    if s.is_empty() {
        return true;
    }
    let Ok(u) = reqwest::Url::parse(s) else {
        return false;
    };
    u.scheme() == "https"
        && u.username().is_empty()
        && u.password().is_none()
        && u.port().is_none()
        && s.len() <= 1500
        && match u.host_str() {
            Some("g.page") => u.path().ends_with("/review") || u.path().starts_with("/r/"),
            Some("maps.app.goo.gl") => u.path().len() > 1,
            Some("search.google.com") => u.path() == "/local/writereview",
            Some("www.google.com") => u.path().starts_with("/maps"),
            Some("maps.google.com") => u.path().starts_with("/maps") || u.path() == "/",
            _ => false,
        }
}
async fn settings(
    State(s): State<Arc<AppState>>,
    h: HeaderMap,
    Json(b): Json<Settings>,
) -> Result<Json<Value>, Error> {
    let (_, v) = require_vendor_access(&s, &h, &b.vendor_slug, VendorPermission::Enquiries).await?;
    if !google_url(&b.review_url) || !(2..=30).contains(&b.delay_days) {
        return Err(bad(
            "Use a direct HTTPS Google review link and a delay from 2 to 30 days.",
        ));
    }
    sqlx::query("INSERT INTO wedding_vendor_feedback_settings(vendor_id,review_url,delay_days,enabled,consent_enabled,private_feedback_enabled,testimonials_enabled,review_tracking_enabled) VALUES($1,$2,$3,$4,COALESCE($5,true),COALESCE($6,true),COALESCE($7,true),COALESCE($8,true)) ON CONFLICT(vendor_id) DO UPDATE SET review_url=$2,delay_days=$3,enabled=$4,consent_enabled=COALESCE($5,wedding_vendor_feedback_settings.consent_enabled),private_feedback_enabled=COALESCE($6,wedding_vendor_feedback_settings.private_feedback_enabled),testimonials_enabled=COALESCE($7,wedding_vendor_feedback_settings.testimonials_enabled),review_tracking_enabled=COALESCE($8,wedding_vendor_feedback_settings.review_tracking_enabled)").bind(v.vendor_id).bind(b.review_url).bind(b.delay_days).bind(b.enabled).bind(b.consent_enabled).bind(b.private_feedback_enabled).bind(b.testimonials_enabled).bind(b.review_tracking_enabled).execute(&s.db.pool).await.map_err(database_failure)?;
    Ok(Json(json!({"saved":true})))
}
async fn dashboard(
    State(s): State<Arc<AppState>>,
    h: HeaderMap,
    Query(q): Query<VendorQuery>,
) -> Result<Json<Value>, Error> {
    let (_, v) = require_vendor_access(&s, &h, &q.vendor_slug, VendorPermission::Enquiries).await?;
    let settings:Option<Value>=sqlx::query_scalar("SELECT json_build_object('review_url',review_url,'delay_days',delay_days,'enabled',enabled,'consent_enabled',consent_enabled,'private_feedback_enabled',private_feedback_enabled,'testimonials_enabled',testimonials_enabled,'review_tracking_enabled',review_tracking_enabled) FROM wedding_vendor_feedback_settings WHERE vendor_id=$1").bind(&v.vendor_id).fetch_optional(&s.db.pool).await.map_err(database_failure)?;
    let items:Vec<Value>=sqlx::query_scalar("SELECT to_jsonb(f)-'token_digest' FROM wedding_vendor_feedback f WHERE vendor_id=$1 ORDER BY created_at DESC LIMIT 200").bind(&v.vendor_id).fetch_all(&s.db.pool).await.map_err(database_failure)?;
    // Metadata only; does not bypass the paid conversation-body boundary.
    let eligible:Vec<Value>=sqlx::query_scalar("SELECT json_build_object('session_id',a.session_id,'created_at',a.created_at) FROM wedding_vendor_assistant_sessions a JOIN wedding_vendor_sales_journeys j ON j.vendor_id=a.vendor_id AND j.enquiry_thread_id=a.session_id WHERE a.vendor_id=$1 AND a.shared_at IS NOT NULL AND a.owner_user_id IS NOT NULL AND j.current_stage='booked' ORDER BY a.created_at DESC LIMIT 100").bind(&v.vendor_id).fetch_all(&s.db.pool).await.map_err(database_failure)?;
    let reviews:Vec<Value>=sqlx::query_scalar("SELECT to_jsonb(r) FROM wedding_vendor_review_notes r WHERE vendor_id=$1 ORDER BY created_at DESC LIMIT 100").bind(&v.vendor_id).fetch_all(&s.db.pool).await.map_err(database_failure)?;
    Ok(Json(
        json!({"settings":settings.unwrap_or(json!({"review_url":"","delay_days":3,"enabled":false,"consent_enabled":true,"private_feedback_enabled":true,"testimonials_enabled":true,"review_tracking_enabled":true})),"items":items,"eligible":eligible,"reviews":reviews,"google_connected":false}),
    ))
}
async fn feature_enabled(s: &AppState, vendor_id: &str, feature: &str) -> Result<bool, Error> {
    let settings: Option<Value> = sqlx::query_scalar("SELECT to_jsonb(t) FROM wedding_vendor_feedback_settings t WHERE vendor_id=$1")
        .bind(vendor_id).fetch_optional(&s.db.pool).await.map_err(database_failure)?;
    Ok(settings.as_ref().and_then(|v| v.get(feature)).and_then(Value::as_bool).unwrap_or(feature != "enabled"))
}
async fn require_feature(s: &AppState, vendor_id: &str, feature: &str) -> Result<(), Error> {
    if !feature_enabled(s,vendor_id,feature).await? { return Err(bad("This tool is switched off. Enable it in feedback settings first.")) } Ok(())
}
async fn booking(
    State(s): State<Arc<AppState>>,
    h: HeaderMap,
    Json(b): Json<Booking>,
) -> Result<Json<Value>, Error> {
    let (_, v) = require_vendor_access(&s, &h, &b.vendor_slug, VendorPermission::Enquiries).await?;
    if !feature_enabled(&s,&v.vendor_id,"consent_enabled").await? && !feature_enabled(&s,&v.vendor_id,"private_feedback_enabled").await? && !feature_enabled(&s,&v.vendor_id,"testimonials_enabled").await? && !feature_enabled(&s,&v.vendor_id,"enabled").await? {
        return Err(bad("Enable at least one client feedback tool before creating an intake form."));
    }
    let date = NaiveDate::parse_from_str(&b.event_date, "%Y-%m-%d")
        .map_err(|_| bad("Choose the wedding date."))?;
    if date < Utc::now().date_naive() - chrono::Duration::days(90)
        || date > Utc::now().date_naive() + chrono::Duration::days(1826)
    {
        return Err(bad("Choose a recent or future wedding date."));
    }
    let secret = token();
    let id = Ulid::new().to_string();
    let n=sqlx::query("INSERT INTO wedding_vendor_feedback(id,vendor_id,session_id,event_date,token_digest) SELECT $1,$2,a.session_id,$4,$5 FROM wedding_vendor_assistant_sessions a JOIN wedding_vendor_sales_journeys j ON j.vendor_id=a.vendor_id AND j.enquiry_thread_id=a.session_id WHERE a.session_id=$3 AND a.vendor_id=$2 AND a.shared_at IS NOT NULL AND a.owner_user_id IS NOT NULL AND j.current_stage='booked' ON CONFLICT(vendor_id,session_id) DO NOTHING").bind(&id).bind(&v.vendor_id).bind(&b.session_id).bind(date).bind(digest(&secret)).execute(&s.db.pool).await.map_err(database_failure)?;
    if n.rows_affected() != 1 {
        return Err(bad(
            "Use a booked, account-linked enquiry without an existing intake form.",
        ));
    }
    Ok(Json(
        json!({"id":id,"intake_url":format!("https://omnyid.com/workspace/vendor-feedback.html?id={id}#token={secret}")}),
    ))
}
async fn action(
    State(s): State<Arc<AppState>>,
    h: HeaderMap,
    Path(id): Path<String>,
    Json(b): Json<Action>,
) -> Result<Json<Value>, Error> {
    let permission = if b.action == "approve_testimonial" {
        VendorPermission::Publish
    } else {
        VendorPermission::Enquiries
    };
    let (_, v) = require_vendor_access(&s, &h, &b.vendor_slug, permission).await?;
    if b.action == "approve_testimonial" { require_feature(&s,&v.vendor_id,"testimonials_enabled").await?; }
    let secret = token();
    let mut tx = s.db.pool.begin().await.map_err(database_failure)?;
    let row = sqlx::query(
        "SELECT * FROM wedding_vendor_feedback WHERE id=$1 AND vendor_id=$2 FOR UPDATE",
    )
    .bind(&id)
    .bind(&v.vendor_id)
    .fetch_optional(&mut *tx)
    .await
    .map_err(database_failure)?
    .ok_or_else(missing)?;
    if row.get::<i64, _>("revision") != b.expected_revision {
        return Err((
            StatusCode::CONFLICT,
            "This record changed. Refresh before trying again.".into(),
        ));
    }
    let sql = match b.action.as_str() {
        "cancel" => {
            "UPDATE wedding_vendor_feedback SET active=false,testimonial_approved=false,revision=revision+1 WHERE id=$1"
        }
        "rotate_link" => {
            "UPDATE wedding_vendor_feedback SET token_digest=$2,revision=revision+1 WHERE id=$1 AND active"
        }
        "approve_testimonial" => {
            if !row.get::<bool, _>("active")
                || !row.get::<bool, _>("allow_testimonial")
                || row.get::<String, _>("testimonial").trim().is_empty()
            {
                return Err(bad(
                    "A submitted testimonial and current client consent are required.",
                ));
            }
            "UPDATE wedding_vendor_feedback SET testimonial_approved=true,revision=revision+1 WHERE id=$1"
        }
        "unapprove_testimonial" => {
            "UPDATE wedding_vendor_feedback SET testimonial_approved=false,revision=revision+1 WHERE id=$1"
        }
        _ => return Err(bad("Unknown action.")),
    };
    let query = sqlx::query(sql).bind(&id);
    if b.action == "rotate_link" {
        query.bind(digest(&secret)).execute(&mut *tx).await
    } else {
        query.execute(&mut *tx).await
    }
    .map_err(database_failure)?;
    tx.commit().await.map_err(database_failure)?;
    Ok(Json(
        json!({"saved":true,"intake_url":if b.action=="rotate_link"{Some(format!("https://omnyid.com/workspace/vendor-feedback.html?id={id}#token={secret}"))}else{None}}),
    ))
}
async fn authorised(
    s: &AppState,
    h: &HeaderMap,
    id: &str,
) -> Result<(sqlx::postgres::PgRow, bool), Error> {
    enforce_rate_limit(
        s,
        public_rate_limit_key("vendor-feedback", h),
        RateLimitPolicy {
            max_requests: 40,
            window: Duration::from_secs(60),
        },
    )
    .await?;
    let row=sqlx::query("SELECT f.*,v.vendor_name,a.owner_user_id,COALESCE(t.review_url,'') AS review_url,COALESCE(t.delay_days,3) AS delay_days, COALESCE(to_jsonb(t),'{}'::jsonb) AS tool_settings FROM wedding_vendor_feedback f JOIN wedding_vendors v ON v.vendor_id=f.vendor_id JOIN wedding_vendor_assistant_sessions a ON a.session_id=f.session_id AND a.vendor_id=f.vendor_id LEFT JOIN wedding_vendor_feedback_settings t ON t.vendor_id=f.vendor_id WHERE f.id=$1 AND f.active AND v.claim_status='verified' AND v.status='active'").bind(id).fetch_optional(&s.db.pool).await.map_err(database_failure)?.ok_or_else(missing)?;
    let user = authenticated_user(&s.db, h).await.map_err(|_| missing())?;
    if row.get::<Option<String>, _>("owner_user_id").as_deref() != Some(user.id.as_str()) {
        return Err(missing());
    }
    Ok((row, true))
}
async fn form(
    State(s): State<Arc<AppState>>,
    h: HeaderMap,
    Path(id): Path<String>,
) -> Result<Json<Value>, Error> {
    let (r, _) = authorised(&s, &h, &id).await?;
    let can_submit = authenticated_user(&s.db, &h).await.ok().is_some_and(|u| {
        r.get::<Option<String>, _>("owner_user_id").as_deref() == Some(u.id.as_str())
    });
    let due = r.get::<NaiveDate, _>("event_date")
        + chrono::Duration::days(r.get::<i32, _>("delay_days") as i64)
        <= Utc::now().date_naive();
    Ok(Json(
        json!({"id":id,"can_submit":can_submit,"tools":r.get::<Value,_>("tool_settings"),"vendor_name":r.get::<String,_>("vendor_name"),"event_date":r.get::<NaiveDate,_>("event_date").to_string(),"revision":r.get::<i64,_>("revision"),"due":due,"review_url":if due{r.get::<String,_>("review_url")}else{String::new()},"request_opt_in":r.get::<bool,_>("request_opt_in"),"allow_testimonial":r.get::<bool,_>("allow_testimonial"),"allow_names":r.get::<bool,_>("allow_names"),"allow_photos":r.get::<bool,_>("allow_photos"),"channels":r.get::<Value,_>("channels"),"display_name":r.get::<String,_>("display_name"),"feedback":r.get::<String,_>("feedback"),"rating":r.get::<Option<i32>,_>("rating"),"testimonial":r.get::<String,_>("testimonial"),"consent_at":r.get::<Option<chrono::DateTime<Utc>>,_>("consent_at")}),
    ))
}
async fn respond(
    State(s): State<Arc<AppState>>,
    h: HeaderMap,
    Path(id): Path<String>,
    Json(b): Json<Response>,
) -> Result<Json<Value>, Error> {
    let (authorised_row, _) = authorised(&s, &h, &id).await?;
    let client = authenticated_user(&s.db, &h).await?;
    if authorised_row
        .get::<Option<String>, _>("owner_user_id")
        .as_deref()
        != Some(client.id.as_str())
    {
        return Err(missing());
    }
    // Disabled tools retain existing records and always permit withdrawal, but cannot accept new content/permission.
    let settings = authorised_row.get::<Value,_>("tool_settings");
    let on = |key: &str| settings.get(key).and_then(Value::as_bool).unwrap_or(key != "enabled");
    let new_permission = |key: &str, value: bool| value && !authorised_row.get::<bool,_>(key);
    if (!on("consent_enabled") && (new_permission("allow_testimonial",b.allow_testimonial) || new_permission("allow_names",b.allow_names) || new_permission("allow_photos",b.allow_photos) || b.channels.iter().any(|c| !authorised_row.get::<Value,_>("channels").as_array().is_some_and(|a| a.contains(&json!(c))))))
        || (!on("enabled") && new_permission("request_opt_in",b.request_opt_in))
        || (!on("private_feedback_enabled") && ((!b.feedback.is_empty() && b.feedback != authorised_row.get::<String,_>("feedback")) || (b.rating.is_some() && b.rating != authorised_row.get::<Option<i32>,_>("rating"))))
        || (!on("testimonials_enabled") && ((!b.testimonial.is_empty() && b.testimonial != authorised_row.get::<String,_>("testimonial")) || new_permission("allow_testimonial",b.allow_testimonial))) {
        return Err(bad("A selected tool has been switched off. Reload the form; you can still withdraw existing permissions."));
    }
    let account = true;
    if (b.allow_names && b.display_name.trim().is_empty())
        || b.feedback.len() > 4000
        || b.testimonial.len() > 2000
        || b.display_name.len() > 200
        || b.channels.len() > 2
        || b.channels
            .iter()
            .any(|c| !matches!(c.as_str(), "website" | "instagram"))
        || b.rating.is_some_and(|v| !(1..=5).contains(&v))
        || ((b.allow_names || b.allow_photos) && !b.rights_confirmed)
    {
        return Err(bad("Check the lengths, sharing choices and permissions."));
    }
    if (b.allow_testimonial || b.allow_photos) && b.channels.is_empty() {
        return Err(bad(
            "Choose where your testimonial may be used, or leave consent off.",
        ));
    }
    let mut tx = s.db.pool.begin().await.map_err(database_failure)?;
    let row = sqlx::query(
        "SELECT revision,event_date,active FROM wedding_vendor_feedback WHERE id=$1 FOR UPDATE",
    )
    .bind(&id)
    .fetch_one(&mut *tx)
    .await
    .map_err(database_failure)?;
    if !row.get::<bool, _>("active") || row.get::<i64, _>("revision") != b.expected_revision {
        return Err((
            StatusCode::CONFLICT,
            "This form changed. Reload before saving.".into(),
        ));
    }
    if row.get::<NaiveDate, _>("event_date") > Utc::now().date_naive()
        && (!b.feedback.trim().is_empty() || !b.testimonial.trim().is_empty() || b.rating.is_some())
    {
        return Err(bad(
            "You can set permissions now and share feedback after the wedding.",
        ));
    }
    let consent = json!({"version":"vendor-feedback-1","request_opt_in":b.request_opt_in,"testimonial":b.allow_testimonial,"names":b.allow_names,"photos":b.allow_photos,"channels":b.channels,"display_name":b.display_name,"rights_confirmed":b.rights_confirmed});
    sqlx::query("INSERT INTO wedding_vendor_feedback_consents(id,feedback_id,choices,actor_kind) VALUES($1,$2,$3,$4)").bind(Ulid::new().to_string()).bind(&id).bind(consent).bind(if account{"account"}else{"intake_link"}).execute(&mut *tx).await.map_err(database_failure)?;
    sqlx::query("UPDATE wedding_vendor_feedback SET request_opt_in=$2,allow_testimonial=$3,allow_names=$4,allow_photos=$5,channels=$6,display_name=$7,feedback=$8,rating=$9,testimonial=$10,consent_at=NOW(),submitted_at=CASE WHEN $8<>'' OR $10<>'' OR $9 IS NOT NULL THEN NOW() ELSE submitted_at END,testimonial_approved=false,revision=revision+1,updated_at=NOW() WHERE id=$1").bind(&id).bind(b.request_opt_in).bind(b.allow_testimonial).bind(b.allow_names).bind(b.allow_photos).bind(json!(b.channels)).bind(b.display_name.trim()).bind(b.feedback.trim()).bind(b.rating).bind(b.testimonial.trim()).execute(&mut *tx).await.map_err(database_failure)?;
    tx.commit().await.map_err(database_failure)?;
    Ok(Json(json!({"saved":true})))
}
async fn mine(State(s): State<Arc<AppState>>, h: HeaderMap) -> Result<Json<Value>, Error> {
    let user = authenticated_user(&s.db, &h).await?;
    let items:Vec<Value>=sqlx::query_scalar("SELECT json_build_object('id',f.id,'vendor_name',v.vendor_name,'event_date',f.event_date,'requested_at',f.requested_at) FROM wedding_vendor_feedback f JOIN wedding_vendor_assistant_sessions a ON a.session_id=f.session_id JOIN wedding_vendors v ON v.vendor_id=f.vendor_id WHERE a.owner_user_id=$1 AND f.active ORDER BY f.event_date DESC LIMIT 100").bind(user.id).fetch_all(&s.db.pool).await.map_err(database_failure)?;
    Ok(Json(json!({"items":items})))
}
async fn export(
    State(s): State<Arc<AppState>>,
    h: HeaderMap,
    Path(id): Path<String>,
    Query(q): Query<VendorQuery>,
) -> Result<Json<Value>, Error> {
    let (_, v) = require_vendor_access(&s, &h, &q.vendor_slug, VendorPermission::Publish).await?;
    require_feature(&s,&v.vendor_id,"testimonials_enabled").await?;
    let r=sqlx::query("SELECT testimonial,allow_names,display_name,channels,consent_at FROM wedding_vendor_feedback WHERE id=$1 AND vendor_id=$2 AND active AND allow_testimonial AND testimonial_approved AND testimonial<>''").bind(id).bind(v.vendor_id).fetch_optional(&s.db.pool).await.map_err(database_failure)?.ok_or_else(missing)?;
    Ok(Json(
        json!({"quote":r.get::<String,_>("testimonial"),"attribution":if r.get::<bool,_>("allow_names"){r.get::<String,_>("display_name")}else{"A couple".into()},"channels":r.get::<Value,_>("channels"),"consent_at":r.get::<Option<chrono::DateTime<Utc>>,_>("consent_at"),"notice":"Check current consent before publishing. Photos need separate approval and photographer rights. Downloaded copies cannot be recalled automatically after withdrawal."}),
    ))
}
async fn review_note(
    State(s): State<Arc<AppState>>,
    h: HeaderMap,
    Json(b): Json<ReviewNote>,
) -> Result<Json<Value>, Error> {
    let (_, v) = require_vendor_access(&s, &h, &b.vendor_slug, VendorPermission::Enquiries).await?;
    require_feature(&s,&v.vendor_id,"review_tracking_enabled").await?;
    if b.review_url.is_empty()
        || !google_url(&b.review_url)
        || b.review_text.trim().is_empty()
        || b.review_text.len() > 4000
        || !(1..=5).contains(&b.rating)
    {
        return Err(bad("Enter the Google review link, text and rating."));
    }
    sqlx::query("INSERT INTO wedding_vendor_review_notes(id,vendor_id,review_url,review_text,rating) VALUES($1,$2,$3,$4,$5)").bind(Ulid::new().to_string()).bind(v.vendor_id).bind(b.review_url).bind(b.review_text.trim()).bind(b.rating).execute(&s.db.pool).await.map_err(database_failure)?;
    Ok(Json(json!({"saved":true})))
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn review_links_reject_foreign_hosts_credentials_and_scripts() {
        for s in [
            "javascript:alert(1)",
            "https://google.com.evil.test/",
            "https://user@g.page/review",
            "http://g.page/review",
        ] {
            assert!(!google_url(s));
        }
        assert!(google_url("https://g.page/r/example/review"));
    }
}

async fn review_handled(
    State(s): State<Arc<AppState>>,
    h: HeaderMap,
    Path(id): Path<String>,
    Json(q): Json<VendorQuery>,
) -> Result<Json<Value>, Error> {
    let (_, v) = require_vendor_access(&s, &h, &q.vendor_slug, VendorPermission::Enquiries).await?;
    let n = sqlx::query(
        "UPDATE wedding_vendor_review_notes SET reviewed_at=NOW() WHERE id=$1 AND vendor_id=$2",
    )
    .bind(id)
    .bind(v.vendor_id)
    .execute(&s.db.pool)
    .await
    .map_err(database_failure)?;
    if n.rows_affected() != 1 {
        return Err(missing());
    }
    Ok(Json(json!({"saved":true})))
}

/// One neutral invitation per opted-in booking. Provider failures are visible and never silently retried.
pub(crate) async fn delivery_loop(s: Arc<AppState>) {
    loop {
        if std::env::var("OMNYID_VENDOR_FEEDBACK_DELIVERY_ENABLED").unwrap_or_default() != "false" {
            if let Err(_) = deliver_one(&s).await {
                tracing::warn!("vendor feedback delivery unavailable");
            }
        }
        tokio::time::sleep(Duration::from_secs(60)).await;
    }
}
async fn deliver_one(s: &AppState) -> Result<(), Error> {
    let mut tx = s.db.pool.begin().await.map_err(database_failure)?;
    let row=sqlx::query("SELECT f.id,f.session_id,v.vendor_name,u.email,t.review_url FROM wedding_vendor_feedback f JOIN wedding_vendor_feedback_settings t ON t.vendor_id=f.vendor_id JOIN wedding_vendors v ON v.vendor_id=f.vendor_id JOIN wedding_vendor_assistant_sessions a ON a.session_id=f.session_id AND a.vendor_id=f.vendor_id JOIN users u ON u.id=a.owner_user_id WHERE f.active AND f.request_opt_in AND f.request_state='pending' AND f.submitted_at IS NULL AND t.enabled AND f.event_date+t.delay_days<=CURRENT_DATE AND f.event_date>=CURRENT_DATE-90 AND v.claim_status='verified' AND v.status='active' ORDER BY f.event_date LIMIT 1 FOR UPDATE OF f SKIP LOCKED").fetch_optional(&mut *tx).await.map_err(database_failure)?;
    let Some(r) = row else { return Ok(()) };
    let id: String = r.get("id");
    let session: String = r.get("session_id");
    let mut body = format!(
        "Thank you for choosing {} for your wedding. If you would like, share private feedback or an honest public review. Both are optional, and all feedback is welcome. No incentive is offered. Your sharing permissions remain your choice. Sign in to open your private form: https://omnyid.com/workspace/vendor-feedback.html?id={}",
        r.get::<String, _>("vendor_name"),
        id
    );
    let review_url: String = r.get("review_url");
    if !review_url.is_empty() && google_url(&review_url) {
        body.push_str(&format!("\n\nOr write an honest review directly on Google: {review_url}\nNo private feedback or testimonial is required."));
    }
    sqlx::query(
        "UPDATE wedding_vendor_feedback SET request_state='sending',requested_at=NOW() WHERE id=$1",
    )
    .bind(&id)
    .execute(&mut *tx)
    .await
    .map_err(database_failure)?;
    sqlx::query("INSERT INTO wedding_vendor_assistant_messages(message_id,session_id,role,body) VALUES($1,$2,'vendor',$3) ON CONFLICT(message_id) DO NOTHING").bind(format!("feedback-request:{id}")).bind(session).bind(&body).execute(&mut *tx).await.map_err(database_failure)?;
    tx.commit().await.map_err(database_failure)?;
    let still_allowed:bool=sqlx::query_scalar("SELECT EXISTS(SELECT 1 FROM wedding_vendor_feedback f JOIN wedding_vendor_feedback_settings t USING(vendor_id) WHERE f.id=$1 AND f.active AND f.request_opt_in AND t.enabled)").bind(&id).fetch_one(&s.db.pool).await.map_err(database_failure)?;
    let sent = if still_allowed {
        tokio::time::timeout(
            Duration::from_secs(25),
            crate::gateway::smtp_out::send_transactional_email(
                &r.get::<String, _>("email"),
                "Your wedding feedback invitation",
                &body,
            ),
        )
        .await
        .is_ok_and(|r| r.is_ok())
    } else {
        false
    };
    sqlx::query("UPDATE wedding_vendor_feedback SET request_state=$2 WHERE id=$1 AND request_state='sending'").bind(id).bind(if sent{"sent"}else{"failed"}).execute(&s.db.pool).await.map_err(database_failure)?;
    Ok(())
}
