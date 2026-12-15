//! Conservative combined allowance: every HTTP attempt reserves before sending.
use std::sync::Arc;
use axum::{extract::State, http::{HeaderMap, StatusCode}, routing::get, Json, Router};
use serde_json::{json, Value};
use sqlx::Row;
use super::AppState;

pub(super) fn routes() -> Router<Arc<AppState>> {
    Router::new().route("/admin/places-allowance", get(status))
}
fn month() -> String {
    chrono::Utc::now().with_timezone(&chrono_tz::America::Los_Angeles).format("%Y-%m").to_string()
}
async fn ensure(db: &crate::db::Db, month: &str) -> Result<(), sqlx::Error> {
    sqlx::query("INSERT INTO google_places_allowance(billing_month) VALUES($1) ON CONFLICT DO NOTHING").bind(month).execute(&db.pool).await?;
    Ok(())
}
pub(super) async fn reserve(db: &crate::db::Db) -> Result<(), String> {
    let month = month();
    ensure(db, &month).await.map_err(|_| "Places allowance is unavailable; request stopped.".to_string())?;
    let used = sqlx::query("UPDATE google_places_allowance SET requests_reserved=requests_reserved+1 WHERE billing_month=$1 AND requests_reserved<request_limit RETURNING requests_reserved,request_limit")
        .bind(&month).fetch_optional(&db.pool).await.map_err(|_| "Places allowance is unavailable; request stopped.".to_string())?;
    let near = used.as_ref().is_none_or(|row| row.get::<i64,_>("requests_reserved") * 100 >= row.get::<i64,_>("request_limit") * 80);
    if near {
        // Lease allows a failed send to retry without concurrent duplicate mail.
        let claimed = sqlx::query("UPDATE google_places_allowance SET email_claimed_at=NOW() WHERE billing_month=$1 AND email_sent_at IS NULL AND (email_claimed_at IS NULL OR email_claimed_at<NOW()-INTERVAL '1 hour') RETURNING billing_month")
            .bind(&month).fetch_optional(&db.pool).await.ok().flatten().is_some();
        if claimed && std::env::var("OMNYID_PLACES_ALERT_EMAIL_ENABLED").as_deref() == Ok("true") {
            let sent = crate::gateway::smtp_out::send_transactional_email("concensure@gmail.com", "OmnyID Google Places allowance alert", &format!("Google Places is near its configured allowance or stopped for {month}. Open the admin growth dashboard. Requests stop at the cap. Reconcile billing-account usage before allocating further free requests; a new month starts blocked until reconciled.")).await.is_ok();
            if sent { let _ = sqlx::query("UPDATE google_places_allowance SET email_sent_at=NOW() WHERE billing_month=$1").bind(&month).execute(&db.pool).await; }
        }
    }
    used.map(|_| ()).ok_or_else(|| "Google Places is paused to protect the free allowance. Saved vendor information remains available.".to_string())
}
async fn status(State(state): State<Arc<AppState>>, headers: HeaderMap) -> Result<Json<Value>, (StatusCode, String)> {
    let actor = super::auth::authenticated_user(&state.db, &headers).await?;
    if !super::cost_controls::operator_access_allowed(&actor.email) { return Err((StatusCode::FORBIDDEN, "Operator access required".into())); }
    let month = month();
    ensure(&state.db, &month).await.map_err(|_| (StatusCode::SERVICE_UNAVAILABLE, "Allowance unavailable".into()))?;
    let row = sqlx::query("SELECT requests_reserved,request_limit,email_sent_at IS NOT NULL AS email_sent FROM google_places_allowance WHERE billing_month=$1").bind(&month).fetch_one(&state.db.pool).await.map_err(|_| (StatusCode::SERVICE_UNAVAILABLE, "Allowance unavailable".into()))?;
    let used: i64 = row.get("requests_reserved"); let limit: i64 = row.get("request_limit");
    Ok(Json(json!({"month":month,"used":used,"limit":limit,"alert":limit==0 || used*100>=limit*80,"email_sent":row.get::<bool,_>("email_sent")})))
}
