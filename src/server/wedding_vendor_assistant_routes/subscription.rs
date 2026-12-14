use super::*;
#[derive(Deserialize)]
struct Input {
    vendor_slug: String,
}
fn key() -> Result<String, Error> {
    crate::secret_manager::read_process_secret_trimmed("OMNYID_STRIPE_SECRET_KEY")
        .or_else(|| crate::secret_manager::read_process_secret_trimmed("STRIPE_SECRET_KEY"))
        .ok_or((
            StatusCode::SERVICE_UNAVAILABLE,
            "Vendor subscription checkout is not configured.".into(),
        ))
}
fn portal_configuration() -> Option<String> {
    std::env::var("OMNYID_STRIPE_VENDOR_PORTAL_CONFIGURATION_ID")
        .ok()
        .filter(|v| {
            v.starts_with("bpc_") && v.chars().all(|c| c.is_ascii_alphanumeric() || c == '_')
        })
}
fn configured() -> bool {
    key().is_ok()
        && portal_configuration().is_some()
        && crate::secret_manager::read_process_secret_trimmed("OMNYID_STRIPE_WEBHOOK_SECRET")
            .is_some()
}
async fn stripe_get(path: &str) -> Result<Value, Error> {
    let r = reqwest::Client::new()
        .get(format!("https://api.stripe.com/v1/{path}"))
        .basic_auth(key()?, None::<String>)
        .timeout(Duration::from_secs(25))
        .send()
        .await
        .map_err(|_| bad("Payment status is unavailable."))?;
    if !r.status().is_success() {
        return Err(bad("Payment status is unavailable."));
    }
    r.json().await.map_err(|_| bad("Invalid payment status."))
}
pub(super) fn routes() -> Router<Arc<AppState>> {
    Router::new()
        .route("/api/wedding/vendor/assistant/subscription", get(status))
        .route("/api/wedding/vendor/assistant/checkout", post(checkout))
        .route("/api/wedding/vendor/assistant/billing-portal", post(portal))
}
async fn status(
    State(s): State<Arc<AppState>>,
    h: HeaderMap,
    Query(q): Query<Input>,
) -> Result<Json<Value>, Error> {
    let (_, v) = require_vendor_access(&s, &h, &q.vendor_slug, VendorPermission::View).await?;
    Ok(Json(
        json!({"active":management::paid(&s,&v.vendor_id).await.is_ok(),"amount_cents":1900,"currency":"AUD","interval":"month","quota_bytes":5000000,"checkout_available":configured()}),
    ))
}
async fn stripe(
    path: &str,
    params: &[(String, String)],
    idempotency: Option<&str>,
) -> Result<Value, Error> {
    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(25))
        .build()
        .map_err(|_| bad("Payment service unavailable."))?;
    let mut r = client
        .post(format!("https://api.stripe.com/v1/{path}"))
        .basic_auth(key()?, None::<String>)
        .form(params);
    if let Some(id) = idempotency {
        r = r.header("Idempotency-Key", id);
    }
    let r = r.send().await.map_err(|_| {
        (
            StatusCode::BAD_GATEWAY,
            "Payment service unavailable.".into(),
        )
    })?;
    if !r.status().is_success() {
        return Err((
            StatusCode::BAD_GATEWAY,
            "Payment service could not complete this request.".into(),
        ));
    }
    r.json().await.map_err(|_| bad("Invalid payment response."))
}
async fn checkout(
    State(s): State<Arc<AppState>>,
    h: HeaderMap,
    Json(b): Json<Input>,
) -> Result<Json<Value>, Error> {
    let (u, v) =
        require_vendor_access(&s, &h, &b.vendor_slug, VendorPermission::ManageTeam).await?;
    if !v.owner {
        return Err((
            StatusCode::FORBIDDEN,
            "Only the listing owner can manage billing.".into(),
        ));
    }
    if management::paid(&s, &v.vendor_id).await.is_ok() {
        return Err(bad(
            "This listing already has an active subscription. Use Manage subscription.",
        ));
    }
    if !configured() {
        return Err((
            StatusCode::SERVICE_UNAVAILABLE,
            "Subscription checkout is not available yet.".into(),
        ));
    }
    // Existing unpaid subscriptions must be resolved in the portal, not duplicated.
    let existing:Option<String>=sqlx::query_scalar("SELECT stripe_subscription_id FROM vendor_subscriptions WHERE vendor_id=$1 AND status<>'canceled'").bind(&v.vendor_id).fetch_optional(&s.db.pool).await.map_err(db_error)?.flatten();
    if existing.is_some() {
        return Err(bad(
            "Use Manage subscription to resolve the existing subscription.",
        ));
    }
    let mut tx = s.db.pool.begin().await.map_err(db_error)?;
    sqlx::query("SELECT vendor_id FROM wedding_vendors WHERE vendor_id=$1 FOR UPDATE")
        .bind(&v.vendor_id)
        .fetch_one(&mut *tx)
        .await
        .map_err(db_error)?;
    let old=sqlx::query("SELECT request_id,stripe_session_id,owner_user_id FROM wedding_vendor_checkout_intents WHERE vendor_id=$1").bind(&v.vendor_id).fetch_optional(&mut *tx).await.map_err(db_error)?;
    let mut nonce = ulid::Ulid::new().to_string();
    if let Some(old) = old {
        if old.get::<String, _>("owner_user_id") != u.id {
            return Err(bad("Billing ownership needs administrator review."));
        }
        nonce = old.get("request_id");
        if let Some(id) = old.get::<Option<String>, _>("stripe_session_id") {
            let current = stripe_get(&format!("checkout/sessions/{id}")).await?;
            match current["status"].as_str() {
                Some("open") => return Ok(Json(json!({"url":current["url"]}))),
                Some("expired") => nonce = ulid::Ulid::new().to_string(),
                _ => {
                    let canceled:bool=sqlx::query_scalar("SELECT EXISTS(SELECT 1 FROM vendor_subscriptions WHERE vendor_id=$1 AND status='canceled' AND stripe_subscription_id=$2)").bind(&v.vendor_id).bind(current["subscription"].as_str()).fetch_one(&mut *tx).await.map_err(db_error)?;
                    if canceled {
                        nonce = ulid::Ulid::new().to_string();
                    } else {
                        return Err(bad(
                            "Payment is being confirmed. Refresh subscription status shortly.",
                        ));
                    }
                }
            }
        }
    }
    sqlx::query("INSERT INTO wedding_vendor_checkout_intents(vendor_id,owner_user_id,request_id) VALUES($1,$2,$3) ON CONFLICT(vendor_id) DO UPDATE SET request_id=EXCLUDED.request_id,stripe_session_id=CASE WHEN wedding_vendor_checkout_intents.request_id=EXCLUDED.request_id THEN wedding_vendor_checkout_intents.stripe_session_id ELSE NULL END").bind(&v.vendor_id).bind(&u.id).bind(&nonce).execute(&mut *tx).await.map_err(db_error)?;
    tx.commit().await.map_err(db_error)?;
    let return_url = format!(
        "https://omnyid.com/workspace/vendor.html?vendor_slug={}&section=enquiries",
        urlencoding::encode(&b.vendor_slug)
    );
    let p = vec![
        ("mode".into(), "subscription".into()),
        ("customer_email".into(), u.email.clone()),
        (
            "success_url".into(),
            format!("{return_url}&subscription=success"),
        ),
        ("cancel_url".into(), return_url),
        ("line_items[0][price_data][currency]".into(), "aud".into()),
        (
            "line_items[0][price_data][unit_amount]".into(),
            "1900".into(),
        ),
        (
            "line_items[0][price_data][recurring][interval]".into(),
            "month".into(),
        ),
        (
            "line_items[0][price_data][product_data][name]".into(),
            "OmnyID Vendor Enquiries".into(),
        ),
        ("line_items[0][quantity]".into(), "1".into()),
        (
            "subscription_data[metadata][omnyid_vendor_id]".into(),
            v.vendor_id.clone(),
        ),
        (
            "subscription_data[metadata][omnyid_vendor_owner]".into(),
            u.id.clone(),
        ),
        ("metadata[omnyid_vendor_id]".into(), v.vendor_id.clone()),
    ];
    let id = format!("vendor-19-{}-{nonce}", v.vendor_id);
    let out = stripe("checkout/sessions", &p, Some(&id)).await?;
    sqlx::query("UPDATE wedding_vendor_checkout_intents SET stripe_session_id=$2 WHERE vendor_id=$1 AND request_id=$3").bind(&v.vendor_id).bind(out["id"].as_str()).bind(&nonce).execute(&s.db.pool).await.map_err(db_error)?;
    Ok(Json(json!({"url":out["url"]})))
}
async fn portal(
    State(s): State<Arc<AppState>>,
    h: HeaderMap,
    Json(b): Json<Input>,
) -> Result<Json<Value>, Error> {
    let (user, v) =
        require_vendor_access(&s, &h, &b.vendor_slug, VendorPermission::ManageTeam).await?;
    if !v.owner {
        return Err((StatusCode::FORBIDDEN, "Owner access required.".into()));
    }
    let customer: Option<String> = sqlx::query_scalar(
        "SELECT stripe_customer_id FROM vendor_subscriptions WHERE vendor_id=$1 AND user_id=$2",
    )
    .bind(&v.vendor_id)
    .bind(&user.id)
    .fetch_optional(&s.db.pool)
    .await
    .map_err(db_error)?
    .flatten();
    let customer =
        customer.ok_or_else(|| bad("No subscription customer exists for this listing."))?;
    let out = stripe(
        "billing_portal/sessions",
        &[
            ("customer".into(), customer),
            (
                "configuration".into(),
                portal_configuration()
                    .ok_or_else(|| bad("Vendor billing portal is not configured."))?,
            ),
            (
                "return_url".into(),
                format!(
                    "https://omnyid.com/workspace/vendor.html?vendor_slug={}",
                    urlencoding::encode(&b.vendor_slug)
                ),
            ),
        ],
        None,
    )
    .await?;
    Ok(Json(json!({"url":out["url"]})))
}
/// Called only after the existing Stripe signature verifier. Re-fetch current
/// subscription state so replayed/out-of-order events cannot restore old access.
pub(in crate::server) async fn webhook(s: &AppState, p: &Value) -> Result<bool, Error> {
    let obj = &p["data"]["object"];
    let Some(vendor) = obj
        .pointer("/metadata/omnyid_vendor_id")
        .and_then(Value::as_str)
    else {
        return Ok(false);
    };
    if p["livemode"] != true {
        return Ok(true);
    }
    let event = p["type"].as_str().unwrap_or("");
    if !event.starts_with("customer.subscription.") {
        return Ok(true);
    }
    let id = obj["id"]
        .as_str()
        .filter(|x| {
            x.starts_with("sub_") && x.chars().all(|c| c.is_ascii_alphanumeric() || c == '_')
        })
        .ok_or_else(|| bad("Invalid subscription reference."))?;
    let r = reqwest::Client::new()
        .get(format!("https://api.stripe.com/v1/subscriptions/{id}"))
        .basic_auth(key()?, None::<String>)
        .timeout(Duration::from_secs(25))
        .send()
        .await
        .map_err(|_| {
            (
                StatusCode::BAD_GATEWAY,
                "Could not verify current subscription.".into(),
            )
        })?;
    if !r.status().is_success() {
        return Err((
            StatusCode::BAD_GATEWAY,
            "Could not verify current subscription.".into(),
        ));
    }
    let current: Value = r.json().await.map_err(|_| bad("Invalid subscription."))?;
    apply_subscription(s, vendor, &current, p["created"].as_i64().unwrap_or(0)).await?;
    Ok(true)
}
async fn apply_subscription(
    s: &AppState,
    vendor: &str,
    c: &Value,
    created: i64,
) -> Result<(), Error> {
    let owner = c
        .pointer("/metadata/omnyid_vendor_owner")
        .and_then(Value::as_str)
        .ok_or_else(|| bad("Missing vendor binding."))?;
    if c.pointer("/metadata/omnyid_vendor_id")
        .and_then(Value::as_str)
        != Some(vendor)
    {
        return Err(bad("Vendor binding mismatch."));
    }
    let owned:bool=sqlx::query_scalar("SELECT EXISTS(SELECT 1 FROM wedding_vendors WHERE vendor_id=$1 AND claimed_by_user_id=$2 AND claim_status='verified')").bind(vendor).bind(owner).fetch_one(&s.db.pool).await.map_err(db_error)?;
    if !owned {
        return Err((StatusCode::FORBIDDEN, "Vendor ownership changed.".into()));
    }
    let item = &c["items"]["data"][0];
    let price = &item["price"];
    let valid = c["items"]["data"].as_array().is_some_and(|v| v.len() == 1)
        && price["unit_amount"] == 1900
        && price["currency"] == "aud"
        && price["recurring"]["interval"] == "month"
        && price["recurring"]["interval_count"] == 1
        && item["quantity"] == 1;
    let status = if valid && c["status"] == "active" {
        "active"
    } else if c["status"] == "past_due" {
        "past_due"
    } else {
        "canceled"
    };
    let end = c["current_period_end"]
        .as_i64()
        .or_else(|| item["current_period_end"].as_i64())
        .unwrap_or(0);
    sqlx::query("INSERT INTO vendor_subscriptions(vendor_id,user_id,tier,status,stripe_customer_id,stripe_subscription_id,current_period_end,last_stripe_event_at) VALUES($1,$2,'pro',$3,$4,$5,to_timestamp($6),$7) ON CONFLICT(vendor_id) DO UPDATE SET user_id=EXCLUDED.user_id,tier='pro',status=EXCLUDED.status,stripe_customer_id=EXCLUDED.stripe_customer_id,stripe_subscription_id=EXCLUDED.stripe_subscription_id,current_period_end=EXCLUDED.current_period_end,last_stripe_event_at=EXCLUDED.last_stripe_event_at,updated_at=NOW() WHERE vendor_subscriptions.last_stripe_event_at<=EXCLUDED.last_stripe_event_at")
 .bind(vendor).bind(owner).bind(status).bind(c["customer"].as_str()).bind(c["id"].as_str()).bind(end as f64).bind(created).execute(&s.db.pool).await.map_err(db_error)?;
    Ok(())
}
