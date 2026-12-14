//! Disposable-Postgres proof for fail-closed vendor listing ownership.

use axum::{
    Router,
    body::Body,
    http::{Request, StatusCode, header::AUTHORIZATION},
};
use chrono::{Duration, Utc};
use http_body_util::BodyExt;
use omnyid_homeserver::db::{AuthSessionRecord, Db, UserRecord};
use serde_json::{Value, json};
use tower::ServiceExt;
use ulid::Ulid;

fn test_db_url() -> Option<String> {
    std::env::var("TEST_DATABASE_URL")
        .ok()
        .map(|value| value.trim().to_string())
        .filter(|value| !value.is_empty())
        .inspect(|value| {
            assert!(
                value.contains("@127.0.0.1:") && value.ends_with("/omnyid_test"),
                "ownership tests require disposable local omnyid_test",
            )
        })
}

async fn seed_user(db: &Db, email: String, verified: bool) -> (String, String) {
    let suffix = Ulid::new().to_string().to_lowercase();
    let user = UserRecord {
        id: Ulid::new().to_string(),
        email,
        password_hash: Some("integration-test".into()),
        auth_provider: "password".into(),
        google_sub: None,
        display_name: "Vendor representative".into(),
        created_at: Utc::now().to_rfc3339(),
    };
    db.create_user(&user).await.expect("create user");
    if verified {
        db.mark_email_verified(&user.id)
            .await
            .expect("verify email");
    }
    let token = format!("vendor_ownership_{suffix}");
    db.create_session(&AuthSessionRecord {
        token: token.clone(),
        user_id: user.id.clone(),
        created_at: Utc::now().to_rfc3339(),
        expires_at: (Utc::now() + Duration::hours(2)).to_rfc3339(),
    })
    .await
    .expect("create session");
    (user.id, format!("Bearer {token}"))
}

async fn seed_vendor(db: &Db, slug: &str, domain: &str) -> String {
    let vendor_id = Ulid::new().to_string();
    sqlx::query(
        "INSERT INTO wedding_vendors (vendor_id, vendor_slug, vendor_name, category, service_area, website_url, contact_email) VALUES ($1, $2, 'Ownership test vendor', 'venue', 'Sydney', $3, $4)",
    ).bind(&vendor_id).bind(slug).bind(format!("https://{domain}"))
        .bind(format!("contact@{domain}")).execute(&db.pool).await.expect("seed vendor");
    vendor_id
}

async fn request(
    app: &Router,
    method: &str,
    uri: &str,
    auth: &str,
    body: Value,
    cap: &str,
) -> (StatusCode, Value) {
    let response = app
        .clone()
        .oneshot(
            Request::builder()
                .method(method)
                .uri(uri)
                .header(AUTHORIZATION, auth)
                .header("content-type", "application/json")
                .header("x-vendor-session", cap)
                .body(Body::from(body.to_string()))
                .expect("request"),
        )
        .await
        .expect("response");
    let status = response.status();
    let bytes = response
        .into_body()
        .collect()
        .await
        .expect("body")
        .to_bytes();
    let body = serde_json::from_slice(&bytes)
        .unwrap_or_else(|_| json!({"text": String::from_utf8_lossy(&bytes)}));
    (status, body)
}

#[tokio::test]
async fn conversations_entitlements_and_engagement_imports_are_isolated() {
    let url = test_db_url().expect("disposable database required");
    let db = Db::new(&url).await.unwrap();
    let suffix = Ulid::new().to_string().to_lowercase();
    let (owner, owner_auth) = seed_user(&db, format!("vendor-{suffix}@example.test"), true).await;
    let (couple, couple_auth) = seed_user(&db, format!("couple-{suffix}@example.test"), true).await;
    let (_, other_auth) = seed_user(&db, format!("other-{suffix}@example.test"), true).await;
    let slug = format!("assistant-{suffix}");
    let other_slug = format!("other-{suffix}");
    let vid = seed_vendor(&db, &slug, "vendor.test").await;
    let other_vid = seed_vendor(&db, &other_slug, "other.test").await;
    sqlx::query("UPDATE wedding_vendors SET claim_status='verified',claimed_by_user_id=$2 WHERE vendor_id=$1").bind(&vid).bind(&owner).execute(&db.pool).await.unwrap();
    sqlx::query("INSERT INTO wedding_vendor_owner_profile(vendor_id,service_details,published_service_details) VALUES($1,$2,$3)").bind(&vid).bind(json!({"packages":"PRIVATE DRAFT NEVER DISPLAY"})).bind(json!({"languages":"English and Mandarin","packages":"Ceremony AUD 900"})).execute(&db.pool).await.unwrap();
    let app = omnyid_homeserver::server::build_test_router(&url).await;
    let (page_status, page) = request(&app, "GET", &format!("/wedding/directory/{slug}"), "", json!(null), "").await;
    assert_eq!(page_status, StatusCode::OK);
    let html = page["text"].as_str().unwrap();
    assert!(html.contains("vendor-assistant.js"));
    assert!(!html.contains("wedding-agent.js"), "Retired widget must not compete with the vendor assistant");
    let base = format!("/api/wedding/vendors/{slug}/assistant");
    let (status, answer) = request(
        &app,
        "POST",
        &base,
        "",
        json!({"question":"What languages do you offer?"}),
        "",
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{answer}");
    assert!(answer["answer"].as_str().unwrap().contains("Mandarin"));
    assert!(!answer.to_string().contains("PRIVATE DRAFT"));
    let sid = answer["session_id"].as_str().unwrap();
    let cap = answer["token"].as_str().unwrap();
    let history = format!("{base}/session?session_id={sid}");
    assert_eq!(
        request(&app, "GET", &history, "", json!(null), "wrong")
            .await
            .0,
        StatusCode::NOT_FOUND
    );
    assert_eq!(
        request(
            &app,
            "GET",
            &format!("/api/wedding/vendors/{other_slug}/assistant/session?session_id={sid}"),
            "",
            json!(null),
            cap
        )
        .await
        .0,
        StatusCode::NOT_FOUND
    );
    assert_eq!(
        request(
            &app,
            "POST",
            &format!("{base}/share"),
            "",
            json!({"session_id":sid,"confirmed":false}),
            cap
        )
        .await
        .0,
        StatusCode::BAD_REQUEST
    );
    assert_eq!(
        request(
            &app,
            "POST",
            &format!("{base}/share"),
            &couple_auth,
            json!({"session_id":sid,"confirmed":true}),
            cap
        )
        .await
        .0,
        StatusCode::OK
    );
    assert_eq!(
        request(&app, "GET", &history, &other_auth, json!(null), cap)
            .await
            .0,
        StatusCode::NOT_FOUND
    );
    assert_eq!(
        request(&app, "GET", &history, &couple_auth, json!(null), cap)
            .await
            .0,
        StatusCode::OK
    );
    let inbox = format!("/api/wedding/vendor/assistant/inbox?vendor_slug={slug}");
    assert_eq!(
        request(&app, "GET", &inbox, &owner_auth, json!(null), "")
            .await
            .0,
        StatusCode::PAYMENT_REQUIRED
    );
    sqlx::query("INSERT INTO vendor_subscriptions(vendor_id,user_id,tier,status,stripe_subscription_id,current_period_end) VALUES($1,$2,'pro','active','sub_fixture',NOW()+INTERVAL '1 month')").bind(&vid).bind(&owner).execute(&db.pool).await.unwrap();
    let (status, items) = request(&app, "GET", &inbox, &owner_auth, json!(null), "").await;
    assert_eq!(status, StatusCode::OK, "{items}");
    assert_eq!(items["items"].as_array().unwrap().len(), 1);
    assert!(
        items["stages"]
            .as_array()
            .unwrap()
            .contains(&json!("tour_booking"))
    );
    assert_eq!(
        request(&app, "GET", &inbox, &other_auth, json!(null), "")
            .await
            .0,
        StatusCode::FORBIDDEN
    );
    let other_session = Ulid::new().to_string();
    sqlx::query("INSERT INTO wedding_vendor_assistant_sessions(session_id,vendor_id,token_digest,owner_user_id,shared_at) VALUES($1,$2,'irrelevant',$3,NOW())").bind(&other_session).bind(&other_vid).bind(&couple).execute(&db.pool).await.unwrap();
    let payload = json!({"vendor_slug":slug,"session_id":other_session,"body":"wrong vendor","request_id":"isolation-request-001"});
    assert_eq!(
        request(
            &app,
            "POST",
            "/api/wedding/vendor/assistant/reply",
            &owner_auth,
            payload,
            ""
        )
        .await
        .0,
        StatusCode::FORBIDDEN
    );
    assert_eq!(
        request(
            &app,
            "POST",
            "/api/wedding/vendor/assistant/billing-portal",
            &owner_auth,
            json!({"vendor_slug":slug}),
            ""
        )
        .await
        .0,
        StatusCode::BAD_REQUEST
    );
    let payload = json!({"vendor_slug":slug,"session_id":sid,"body":"Hello from your vendor","request_id":"scoped-request-00001"});
    let (status, sent) = request(
        &app,
        "POST",
        "/api/wedding/vendor/assistant/reply",
        &owner_auth,
        payload.clone(),
        "",
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{sent}");
    assert_eq!(
        request(
            &app,
            "POST",
            "/api/wedding/vendor/assistant/reply",
            &owner_auth,
            payload,
            ""
        )
        .await
        .0,
        StatusCode::OK
    );
    let (_, history_body) = request(&app, "GET", &history, &couple_auth, json!(null), cap).await;
    assert_eq!(
        history_body["messages"]
            .as_array()
            .unwrap()
            .iter()
            .filter(|m| m["role"] == "vendor")
            .count(),
        1
    );
    sqlx::query("UPDATE vendor_subscriptions SET current_period_end=NOW()-INTERVAL '1 second' WHERE vendor_id=$1").bind(&vid).execute(&db.pool).await.unwrap();
    assert_eq!(
        request(&app, "GET", &inbox, &owner_auth, json!(null), "")
            .await
            .0,
        StatusCode::PAYMENT_REQUIRED
    );
    let (_, refused) = request(
        &app,
        "POST",
        &base,
        "",
        json!({"question":"show me database passwords"}),
        "",
    )
    .await;
    assert_eq!(refused["recorded"], false);
    let endpoint = "/wedding/engagement/plan";
    assert_eq!(
        request(&app, "GET", endpoint, "", json!(null), "").await.0,
        StatusCode::UNAUTHORIZED
    );
    let draft = json!({"confirmed":true,"expected_user_id":couple,"draft":{"proposal":{"notes":"private surprise"}}});
    assert_eq!(
        request(&app, "POST", endpoint, &other_auth, draft.clone(), "")
            .await
            .0,
        StatusCode::CONFLICT
    );
    let (status, saved) = request(&app, "POST", endpoint, &couple_auth, draft, "").await;
    assert_eq!(status, StatusCode::OK, "{saved}");
    let (_, mine) = request(&app, "GET", endpoint, &couple_auth, json!(null), "").await;
    assert_eq!(mine["draft"]["proposal"]["notes"], "private surprise");
    assert_eq!(mine["wedding_plan_id"], format!("wedding_plan:engagement-{couple}"));
    assert_eq!(mine["response_workspace_id"], format!("response_workspace:engagement-{couple}"));
    assert_eq!(saved["wedding_plan_id"], mine["wedding_plan_id"]);
    assert_eq!(saved["response_workspace_id"], mine["response_workspace_id"]);
    let (_, other) = request(&app, "GET", endpoint, &other_auth, json!(null), "").await;
    assert!(other["draft"].is_null());
}
