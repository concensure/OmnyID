use super::*;
use axum::response::{IntoResponse, Response};
use base64::Engine;
#[derive(Deserialize)]
struct VendorQuery {
    vendor_slug: String,
}
#[derive(Deserialize)]
struct Reply {
    vendor_slug: String,
    session_id: String,
    body: String,
    attachment_id: Option<String>,
    request_id: String,
}
#[derive(Deserialize)]
struct Stage {
    vendor_slug: String,
    session_id: String,
    stage: String,
}
#[derive(Deserialize)]
struct Upload {
    vendor_slug: String,
    filename: String,
    content_base64: String,
}
pub(super) fn routes() -> Router<Arc<AppState>> {
    Router::new()
        .route("/api/wedding/vendor/assistant/inbox", get(inbox))
        .route("/api/wedding/vendor/assistant/reply", post(reply))
        .route("/api/wedding/vendor/assistant/stage", post(stage))
        .route(
            "/api/wedding/vendor/assistant/files",
            get(files).post(upload),
        )
        .route(
            "/api/wedding/vendor/assistant/files/{id}",
            get(download).delete(remove),
        )
}
pub(super) async fn paid(state: &AppState, id: &str) -> Result<(), Error> {
    let yes:bool=sqlx::query_scalar("SELECT EXISTS(SELECT 1 FROM vendor_subscriptions s JOIN wedding_vendors v ON v.vendor_id=s.vendor_id AND v.claimed_by_user_id=s.user_id AND v.claim_status='verified' WHERE s.vendor_id=$1 AND s.tier IN ('pro','founding') AND s.status='active' AND s.current_period_end>NOW() AND s.stripe_subscription_id IS NOT NULL)").bind(id).fetch_one(&state.db.pool).await.map_err(db_error)?;
    if yes {
        Ok(())
    } else {
        Err((
            StatusCode::PAYMENT_REQUIRED,
            "Enquiry management and package storage require the AUD $19/month vendor subscription."
                .into(),
        ))
    }
}
async fn inbox(
    State(s): State<Arc<AppState>>,
    h: HeaderMap,
    Query(q): Query<VendorQuery>,
) -> Result<Json<Value>, Error> {
    let (_, v) = require_vendor_access(&s, &h, &q.vendor_slug, VendorPermission::Enquiries).await?;
    paid(&s, &v.vendor_id).await?;
    let rows=sqlx::query("SELECT a.session_id,a.created_at::text,a.owner_user_id IS NOT NULL AS can_reply,COALESCE(j.current_stage,'enquiry_received') AS stage FROM wedding_vendor_assistant_sessions a LEFT JOIN wedding_vendor_sales_journeys j ON j.vendor_id=a.vendor_id AND j.enquiry_thread_id=a.session_id WHERE a.vendor_id=$1 AND a.shared_at IS NOT NULL AND a.expires_at>NOW() ORDER BY a.created_at DESC LIMIT 100").bind(&v.vendor_id).fetch_all(&s.db.pool).await.map_err(db_error)?;
    let mut out = vec![];
    for r in rows {
        let id: String = r.get("session_id");
        out.push(json!({"session_id":id,"created_at":r.get::<String,_>("created_at"),"can_reply":r.get::<bool,_>("can_reply"),"stage":r.get::<String,_>("stage"),"messages":messages(&s,&id).await?}));
    }
    Ok(Json(
        json!({"items":out,"category":v.category,"stages":stages(&v.category)}),
    ))
}
fn stages(category: &str) -> Vec<&'static str> {
    let mut x = vec!["enquiry_received", "awaiting_reply", "call_booked"];
    if category.to_lowercase().contains("venue") {
        x.push("tour_booking");
    }
    x.extend(["tailored_quote", "follow_up", "booked", "declined"]);
    x
}
async fn stage(
    State(s): State<Arc<AppState>>,
    h: HeaderMap,
    Json(b): Json<Stage>,
) -> Result<Json<Value>, Error> {
    let (_, v) = require_vendor_access(&s, &h, &b.vendor_slug, VendorPermission::Enquiries).await?;
    paid(&s, &v.vendor_id).await?;
    if !stages(&v.category).contains(&b.stage.as_str()) {
        return Err(bad("Choose a stage for this vendor type."));
    }
    let r=sqlx::query("UPDATE wedding_vendor_sales_journeys SET current_stage=$3,revision=revision+1,updated_at=NOW() WHERE vendor_id=$1 AND enquiry_thread_id=$2 AND EXISTS(SELECT 1 FROM wedding_vendor_assistant_sessions WHERE session_id=$2 AND vendor_id=$1 AND shared_at IS NOT NULL AND expires_at>NOW())").bind(&v.vendor_id).bind(&b.session_id).bind(&b.stage).execute(&s.db.pool).await.map_err(db_error)?;
    if r.rows_affected() != 1 {
        return Err((StatusCode::NOT_FOUND, "Enquiry unavailable.".into()));
    }
    Ok(Json(json!({"saved":true})))
}
async fn reply(
    State(s): State<Arc<AppState>>,
    h: HeaderMap,
    Json(b): Json<Reply>,
) -> Result<Json<Value>, Error> {
    let (user, v) =
        require_vendor_access(&s, &h, &b.vendor_slug, VendorPermission::Enquiries).await?;
    paid(&s, &v.vendor_id).await?;
    if b.body.trim().is_empty()
        || b.body.len() > 8000
        || b.request_id.len() > 80
        || b.request_id.len() < 16
    {
        return Err(bad(
            "Use a message of up to 8,000 bytes and a valid request ID.",
        ));
    }
    let owner:Option<String>=sqlx::query_scalar("SELECT owner_user_id FROM wedding_vendor_assistant_sessions WHERE session_id=$1 AND vendor_id=$2 AND shared_at IS NOT NULL AND expires_at>NOW()").bind(&b.session_id).bind(&v.vendor_id).fetch_optional(&s.db.pool).await.map_err(db_error)?.flatten();
    let owner = owner.ok_or((
        StatusCode::FORBIDDEN,
        "The couple must link an OmnyID account before receiving replies.".into(),
    ))?;
    if let Some(id) = &b.attachment_id {
        let exists:bool=sqlx::query_scalar("SELECT EXISTS(SELECT 1 FROM wedding_vendor_package_files WHERE file_id=$1 AND vendor_id=$2)").bind(id).bind(&v.vendor_id).fetch_one(&s.db.pool).await.map_err(db_error)?;
        if !exists {
            return Err(bad("Choose a package belonging to this vendor."));
        }
    }
    let mid = format!(
        "vendor-reply-{}",
        hash(&format!(
            "{}:{}:{}",
            v.vendor_id, b.session_id, b.request_id
        ))
    );
    let mut reply_tx = s.db.pool.begin().await.map_err(db_error)?;
    sqlx::query("SELECT pg_advisory_xact_lock(hashtext($1))")
        .bind(&mid)
        .execute(&mut *reply_tx)
        .await
        .map_err(db_error)?;
    if let Some(old) = sqlx::query(
        "SELECT body,attachment_id FROM wedding_vendor_assistant_messages WHERE message_id=$1",
    )
    .bind(&mid)
    .fetch_optional(&mut *reply_tx)
    .await
    .map_err(db_error)?
    {
        if old.get::<String, _>("body") != b.body.trim()
            || old.get::<Option<String>, _>("attachment_id") != b.attachment_id
        {
            return Err((
                StatusCode::CONFLICT,
                "This reply ID was already used. Review the conversation before retrying.".into(),
            ));
        }
        return Ok(Json(json!({"message_id":mid})));
    }
    // Replay-safe canonical AFP messages in each participant's private account store.
    let content = json!({"text":b.body.trim(),"vendor_id":v.vendor_id,"vendor_name":v.vendor_name,"session_id":b.session_id,"attachment_id":b.attachment_id});
    let m=crate::afp::Message{protocol:"afp/1.0".into(),id:mid.clone(),thread_id:b.session_id.clone(),from:format!("vendor:{}",v.vendor_id),to:vec![owner.clone()],timestamp:chrono::Utc::now().to_rfc3339(),r#type:"wedding_enquiry_response".into(),kind:Some("message".into()),content:content.to_string(),metadata:json!({"store":true,"source":"vendor_assistant","actor_user_id":user.id,"vendor_id":v.vendor_id}).to_string(),store_in_relational:true,..Default::default()};
    s.db.ensure_user_private_schema(&owner)
        .await
        .map_err(db_error)?;
    s.db.store_private_message(&owner, &m, content.clone())
        .await
        .map_err(db_error)?;
    s.db.ensure_user_private_schema(&user.id)
        .await
        .map_err(db_error)?;
    s.db.store_private_message(&user.id, &m, content)
        .await
        .map_err(db_error)?;
    sqlx::query("INSERT INTO wedding_vendor_assistant_messages(message_id,session_id,role,body,attachment_id) VALUES($1,$2,'vendor',$3,$4) ON CONFLICT(message_id) DO NOTHING").bind(&mid).bind(&b.session_id).bind(b.body.trim()).bind(&b.attachment_id).execute(&mut *reply_tx).await.map_err(db_error)?;
    reply_tx.commit().await.map_err(db_error)?;
    Ok(Json(json!({"message_id":mid})))
}
async fn files(
    State(s): State<Arc<AppState>>,
    h: HeaderMap,
    Query(q): Query<VendorQuery>,
) -> Result<Json<Value>, Error> {
    let (_, v) = require_vendor_access(&s, &h, &q.vendor_slug, VendorPermission::Enquiries).await?;
    paid(&s, &v.vendor_id).await?;
    let rows=sqlx::query("SELECT file_id,filename,octet_length(content) AS bytes FROM wedding_vendor_package_files WHERE vendor_id=$1 ORDER BY created_at DESC").bind(&v.vendor_id).fetch_all(&s.db.pool).await.map_err(db_error)?;
    Ok(Json(
        json!({"quota_bytes":5000000,"items":rows.iter().map(|r|json!({"id":r.get::<String,_>("file_id"),"filename":r.get::<String,_>("filename"),"bytes":r.get::<i32,_>("bytes")})).collect::<Vec<_>>()}),
    ))
}
async fn upload(
    State(s): State<Arc<AppState>>,
    h: HeaderMap,
    Json(b): Json<Upload>,
) -> Result<Json<Value>, Error> {
    let (_, v) = require_vendor_access(&s, &h, &b.vendor_slug, VendorPermission::Enquiries).await?;
    paid(&s, &v.vendor_id).await?;
    let bytes = base64::engine::general_purpose::STANDARD
        .decode(&b.content_base64)
        .map_err(|_| bad("Invalid PDF upload."))?;
    if bytes.len() > 5_000_000
        || !bytes.starts_with(b"%PDF-")
        || !b.filename.to_lowercase().ends_with(".pdf")
    {
        return Err(bad("Upload a PDF within the 5 MB total allowance."));
    }
    super::super::wedding_message_attachment::scan_wedding_message_attachment(&bytes).await?;
    let mut tx = s.db.pool.begin().await.map_err(db_error)?;
    let entitled=sqlx::query("SELECT vendor_id FROM vendor_subscriptions WHERE vendor_id=$1 AND tier IN ('pro','founding') AND status='active' AND current_period_end>NOW() AND stripe_subscription_id IS NOT NULL FOR UPDATE").bind(&v.vendor_id).fetch_optional(&mut *tx).await.map_err(db_error)?;
    if entitled.is_none() {
        return Err((
            StatusCode::PAYMENT_REQUIRED,
            "Subscription access has expired.".into(),
        ));
    }
    let used:i64=sqlx::query_scalar("SELECT COALESCE(SUM(octet_length(content)),0)::bigint FROM wedding_vendor_package_files WHERE vendor_id=$1").bind(&v.vendor_id).fetch_one(&mut *tx).await.map_err(db_error)?;
    if used + bytes.len() as i64 > 5_000_000 {
        return Err((
            StatusCode::PAYLOAD_TOO_LARGE,
            "The 5 MB vendor allowance is full. Remove an old package first.".into(),
        ));
    }
    let id = ulid::Ulid::new().to_string();
    let name = b
        .filename
        .chars()
        .filter(|c| c.is_alphanumeric() || " ._-".contains(*c))
        .take(120)
        .collect::<String>();
    sqlx::query("INSERT INTO wedding_vendor_package_files(file_id,vendor_id,filename,content) VALUES($1,$2,$3,$4)").bind(&id).bind(&v.vendor_id).bind(&name).bind(bytes).execute(&mut *tx).await.map_err(db_error)?;
    tx.commit().await.map_err(db_error)?;
    Ok(Json(json!({"id":id,"filename":name})))
}
async fn download(
    State(s): State<Arc<AppState>>,
    Path(id): Path<String>,
    h: HeaderMap,
) -> Result<Response, Error> {
    let u = authenticated_user(&s.db, &h).await?;
    let row=sqlx::query("SELECT f.vendor_id,f.filename,f.content,v.vendor_slug FROM wedding_vendor_package_files f JOIN wedding_vendors v ON v.vendor_id=f.vendor_id WHERE file_id=$1").bind(&id).fetch_optional(&s.db.pool).await.map_err(db_error)?.ok_or((StatusCode::NOT_FOUND,"Package unavailable.".into()))?;
    let vid: String = row.get("vendor_id");
    paid(&s, &vid).await?;
    let vendor = require_vendor_access(
        &s,
        &h,
        &row.get::<String, _>("vendor_slug"),
        VendorPermission::Enquiries,
    )
    .await
    .is_ok();
    let couple:bool=sqlx::query_scalar("SELECT EXISTS(SELECT 1 FROM wedding_vendor_assistant_messages m JOIN wedding_vendor_assistant_sessions a ON a.session_id=m.session_id WHERE m.attachment_id=$1 AND a.vendor_id=$2 AND a.owner_user_id=$3 AND a.shared_at IS NOT NULL AND a.expires_at>NOW())").bind(&id).bind(&vid).bind(&u.id).fetch_one(&s.db.pool).await.map_err(db_error)?;
    if !vendor && !couple {
        return Err((StatusCode::NOT_FOUND, "Package unavailable.".into()));
    }
    Ok((
        [
            ("content-type", "application/pdf"),
            (
                "content-disposition",
                "attachment; filename=service-package.pdf",
            ),
            ("cache-control", "private, no-store"),
            ("x-content-type-options", "nosniff"),
        ],
        row.get::<Vec<u8>, _>("content"),
    )
        .into_response())
}
async fn remove(
    State(s): State<Arc<AppState>>,
    Path(id): Path<String>,
    h: HeaderMap,
    Query(q): Query<VendorQuery>,
) -> Result<Json<Value>, Error> {
    let (_, v) = require_vendor_access(&s, &h, &q.vendor_slug, VendorPermission::Enquiries).await?;
    sqlx::query("DELETE FROM wedding_vendor_package_files WHERE file_id=$1 AND vendor_id=$2")
        .bind(&id)
        .bind(&v.vendor_id)
        .execute(&s.db.pool)
        .await
        .map_err(db_error)?;
    Ok(Json(json!({"removed":true})))
}
