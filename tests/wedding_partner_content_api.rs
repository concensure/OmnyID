//! Disposable-Postgres proof for canonical two-person Wedding membership.

use axum::{
    Router,
    body::Body,
    http::{Method, Request, StatusCode, header::AUTHORIZATION},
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
                "Wedding partner tests require disposable local omnyid_test",
            )
        })
}

fn tenant_schema_name(user_id: &str) -> String {
    let suffix: String = user_id
        .chars()
        .flat_map(|character| character.to_lowercase())
        .map(|character| {
            if character.is_ascii_alphanumeric() {
                character
            } else {
                '_'
            }
        })
        .take(55)
        .collect();
    format!("user_{suffix}")
}

async fn seed_user(db: &Db, email: String) -> (String, String) {
    let user = UserRecord {
        id: Ulid::new().to_string(),
        email,
        password_hash: Some("integration-test".into()),
        auth_provider: "password".into(),
        google_sub: None,
        display_name: "Partner tester".into(),
        created_at: Utc::now().to_rfc3339(),
    };
    db.create_user(&user).await.expect("create user");
    db.mark_email_verified(&user.id)
        .await
        .expect("verify email");
    let token = format!("wedding_partner_{}", Ulid::new().to_string().to_lowercase());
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

async fn request_json(
    app: &Router,
    method: Method,
    uri: &str,
    auth: &str,
    body: Option<&Value>,
) -> (StatusCode, Value) {
    let response = app
        .clone()
        .oneshot(
            Request::builder()
                .method(method)
                .uri(uri)
                .header(AUTHORIZATION, auth)
                .header("content-type", "application/json")
                .body(Body::from(body.map(Value::to_string).unwrap_or_default()))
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
        .unwrap_or_else(|_| json!({"text":String::from_utf8_lossy(&bytes)}));
    (status, body)
}

#[tokio::test]
async fn partner_content_is_operator_owned_private_and_revisioned() {
    let db_url = test_db_url().expect("disposable database required");
    let db = Db::new(&db_url).await.unwrap();
    let suffix = Ulid::new().to_string().to_lowercase();
    let (_, admin) = seed_user(&db, format!("operator-{suffix}@omnyid.test")).await;
    let (_, couple) = seed_user(&db, format!("couple-{suffix}@omnyid.test")).await;
    let (_, other) = seed_user(&db, format!("other-{suffix}@omnyid.test")).await;
    unsafe {
        std::env::set_var(
            "OMNYID_ADMIN_EMAILS",
            format!("operator-{suffix}@omnyid.test"),
        );
    }
    let app = omnyid_homeserver::server::build_test_router(&db_url).await;
    let endpoint = "/admin/wedding/partner-content";
    assert_eq!(
        request_json(&app, Method::GET, endpoint, &couple, None)
            .await
            .0,
        StatusCode::FORBIDDEN
    );
    let mut bytes = std::io::Cursor::new(Vec::new());
    image::DynamicImage::new_rgb8(16, 8)
        .write_to(&mut bytes, image::ImageFormat::Png)
        .unwrap();
    use base64::Engine;
    let picture = base64::engine::general_purpose::STANDARD.encode(bytes.into_inner());
    let mut input = json!({"kind":"sponsor","expected_revision":0,"active":true,"document":{"heading":"PRIVATE ADMIN HEADING","subheading":"PRIVATE NOTES","description":"PRIVATE DESCRIPTION","website":"https://example.com","category":"venue"},"image_base64":picture});
    assert_eq!(
        request_json(&app, Method::POST, endpoint, &couple, Some(&input))
            .await
            .0,
        StatusCode::FORBIDDEN
    );
    let (status, saved) = request_json(&app, Method::POST, endpoint, &admin, Some(&input)).await;
    assert_eq!(status, StatusCode::OK, "{saved}");
    let id = saved["id"].as_str().unwrap();
    let (_, public) = request_json(
        &app,
        Method::GET,
        "/wedding/partner-content?kind=sponsor&category=venue",
        &couple,
        None,
    )
    .await;
    assert!(!public.to_string().contains("PRIVATE"));
    assert_eq!(public["items"][0]["id"], id);
    let (_, empty) = request_json(
        &app,
        Method::GET,
        "/wedding/partner-content?kind=sponsor&category=florist",
        &couple,
        None,
    )
    .await;
    assert_eq!(empty["items"], json!([]));
    let click = format!("/wedding/partner-content/{id}/click");
    let event = json!({"event_id":Ulid::new().to_string(),"confirmed":true});
    let mut denied = event.clone();
    denied["confirmed"] = json!(false);
    assert_eq!(
        request_json(&app, Method::POST, &click, &couple, Some(&denied))
            .await
            .0,
        StatusCode::BAD_REQUEST
    );
    for _ in 0..2 {
        assert_eq!(
            request_json(&app, Method::POST, &click, &couple, Some(&event))
                .await
                .0,
            StatusCode::OK
        );
    }
    let count: i64 =
        sqlx::query_scalar("SELECT COUNT(*) FROM wedding_partner_clicks WHERE content_id=$1")
            .bind(id)
            .fetch_one(&db.pool)
            .await
            .unwrap();
    assert_eq!(count, 1);
    input["id"] = json!(id);
    input["expected_revision"] = json!(1);
    input["active"] = json!(false);
    input.as_object_mut().unwrap().remove("image_base64");
    assert_eq!(
        request_json(&app, Method::POST, endpoint, &admin, Some(&input))
            .await
            .0,
        StatusCode::OK
    );
    assert_eq!(
        request_json(&app, Method::POST, endpoint, &admin, Some(&input))
            .await
            .0,
        StatusCode::CONFLICT
    );
    assert_eq!(
        request_json(&app, Method::POST, &click, &couple, Some(&event))
            .await
            .0,
        StatusCode::NOT_FOUND
    );
    let slug = format!("venue-{suffix}");
    let portal = json!({"kind":"portal","slug":slug,"expected_revision":0,"active":true,"document":{"heading":"Venue One","subheading":"Your private planner","website":"https://example.com","features":["people","plan"]},"image_base64":picture});
    let (status, p) = request_json(&app, Method::POST, endpoint, &admin, Some(&portal)).await;
    assert_eq!(status, StatusCode::OK, "{p}");
    assert_eq!(
        request_json(
            &app,
            Method::GET,
            &format!("/wedding/partner-portal/{slug}"),
            "",
            None
        )
        .await
        .0,
        StatusCode::OK
    );
    let (_, joined) = request_json(
        &app,
        Method::POST,
        "/wedding/partner-profile",
        &couple,
        Some(&json!({"slug":slug})),
    )
    .await;
    assert_eq!(joined["id"], p["id"]);
    assert_eq!(
        request_json(&app, Method::GET, "/wedding/partner-profile", &other, None)
            .await
            .1,
        Value::Null
    );
    let (status, blocked) = request_json(
        &app,
        Method::GET,
        "/wedding/seating/projections?wedding_plan_id=x&response_workspace_id=y",
        &couple,
        None,
    )
    .await;
    assert_eq!(status, StatusCode::FORBIDDEN);
    assert!(blocked.to_string().contains("not included"));
    let (status, admin_view) = request_json(&app, Method::GET, endpoint, &admin, None).await;
    assert_eq!(status, StatusCode::OK, "{admin_view}");
    assert!(
        admin_view["recent"]
            .as_array()
            .unwrap()
            .iter()
            .any(|v| v["id"] == id)
    );
}
