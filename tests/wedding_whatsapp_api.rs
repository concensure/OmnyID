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

use hmac::{Hmac, Mac};
use sha2::Sha256;
async fn deliver(
    app: &Router,
    nonce: &str,
    command: &str,
    id: &str,
    from: &str,
    time: i64,
    valid: bool,
) -> (StatusCode, Value) {
    let body=json!({"object":"whatsapp_business_account","entry":[{"id":"123","changes":[{"field":"messages","value":{"metadata":{"phone_number_id":"456"},"messages":[{"id":format!("{nonce}:{id}"),"from":from,"timestamp":time.to_string(),"type":"text","text":{"body":format!("{nonce} {command}")}}]}}]}]}).to_string();
    let mut mac = Hmac::<Sha256>::new_from_slice(b"test-app-secret").unwrap();
    mac.update(body.as_bytes());
    let signature = format!("sha256={}", hex::encode(mac.finalize().into_bytes()));
    let response = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::POST)
                .uri("/wedding/rsvp/whatsapp/webhook")
                .header("content-type", "application/json")
                .header(
                    "x-hub-signature-256",
                    if valid {
                        signature
                    } else {
                        "sha256=bad".into()
                    },
                )
                .body(Body::from(body))
                .unwrap(),
        )
        .await
        .unwrap();
    let status = response.status();
    let bytes = response.into_body().collect().await.unwrap().to_bytes();
    (
        status,
        serde_json::from_slice(&bytes).unwrap_or(json!(null)),
    )
}
#[tokio::test]
async fn signed_confirmations_use_one_scoped_revisioned_rsvp_writer() {
    let db_url = test_db_url().expect("TEST_DATABASE_URL must name a disposable database");
    let db = Db::new(&db_url).await.unwrap();
    let suffix = Ulid::new().to_string().to_lowercase();
    let (owner, auth) = seed_user(&db, format!("wa-{suffix}@omnyid.test")).await;
    let (outsider, outsider_auth) = seed_user(&db, format!("outside-{suffix}@omnyid.test")).await;
    let plan = format!("plan-{suffix}");
    let workspace = format!("workspace-{suffix}");
    for (key, value) in [
        ("OMNYID_WEDDING_RSVP_WHATSAPP_ENABLED", "true"),
        ("OMNYID_WEDDING_RSVP_WHATSAPP_ALLOWLIST", workspace.as_str()),
        ("OMNYID_WHATSAPP_PHONE_NUMBER_ID", "456"),
        ("OMNYID_WHATSAPP_BUSINESS_ACCOUNT_ID", "123"),
        ("OMNYID_WHATSAPP_GRAPH_API_VERSION", "v23.0"),
        ("OMNYID_WHATSAPP_APP_SECRET", "test-app-secret"),
        ("OMNYID_WHATSAPP_WEBHOOK_VERIFY_TOKEN", "test-verify"),
        (
            "OMNYID_WEDDING_RSVP_WHATSAPP_IDENTITY_PEPPER",
            "12345678901234567890123456789012",
        ),
        (
            "OMNYID_WEDDING_RSVP_WHATSAPP_ENCRYPTION_KEY",
            "1111111111111111111111111111111111111111111111111111111111111111",
        ),
        (
            "OMNYID_WEDDING_RSVP_WHATSAPP_CONSENT_VERSION",
            "test-consent-v1",
        ),
        ("OMNYID_WEDDING_RSVP_WHATSAPP_TEMPLATE_ID", "test-template"),
        ("OMNYID_WEDDING_RSVP_WHATSAPP_RETENTION_DAYS", "7"),
    ] {
        unsafe {
            std::env::set_var(key, value);
        }
    }
    sqlx::query("INSERT INTO wedding_user_onboarding_state(user_id,wedding_plan_id,intake_variant,entry_source) VALUES($1,$2,'wedding_site','wedding_site')").bind(&owner).bind(&plan).execute(&db.pool).await.unwrap();
    db.ensure_user_private_schema(&owner).await.unwrap();
    let table = format!("\"{}\".messages", tenant_schema_name(&owner));
    for (kind, content) in [
        (
            "wedding_boundary_event_invitation",
            json!({"invitation_id":"invite-one","person_id":"guest-one","event_id":"event-one","response_revision":0}),
        ),
        (
            "wedding_rsvp_setup",
            json!({"event_id":"event-one","revision":1,"questions":[{"id":"attendance","enabled":true},{"id":"meal_choice","enabled":true,"required":true,"options":["vegan"]}]}),
        ),
    ] {
        sqlx::query(&format!("INSERT INTO {table}(id,thread_id,from_agent,to_agents,timestamp,type,kind,content,signature,store_in_relational,metadata) VALUES($1,'test','test','[]',NOW(),'ledger',$2,$3,'test',TRUE,$4)"))
 .bind(Ulid::new().to_string()).bind(kind).bind(content).bind(json!({"weddingPlanId":plan,"responseWorkspaceId":workspace})).execute(&db.pool).await.unwrap();
    }
    let app = omnyid_homeserver::server::build_test_router(&db_url).await;
    let input = json!({"wedding_plan_id":plan,"response_workspace_id":workspace,"invitation_id":"invite-one","person_id":"guest-one","event_id":"event-one","recipient_e164":"+61400000001","consent_version":"test-consent-v1","consent_confirmed":true,"expected_revision":0});
    assert_eq!(
        request_json(
            &app,
            Method::POST,
            "/wedding/rsvp/whatsapp/bindings",
            &outsider_auth,
            Some(&input)
        )
        .await
        .0,
        StatusCode::FORBIDDEN
    );
    let (status, prepared) = request_json(
        &app,
        Method::POST,
        "/wedding/rsvp/whatsapp/bindings",
        &auth,
        Some(&input),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{prepared}");
    let nonce = prepared["enrolment_nonce"].as_str().unwrap();
    let t = Utc::now().timestamp() - 20;
    assert_eq!(
        deliver(&app, nonce, "YES", "bad-signature", "61400000001", t, false)
            .await
            .0,
        StatusCode::FORBIDDEN
    );
    assert_eq!(
        deliver(&app, nonce, "YES", "wrong-phone", "61400000002", t, true)
            .await
            .1["processed"],
        0
    );
    assert_eq!(
        deliver(
            &app,
            nonce,
            "CONFIRM YES",
            "unprompted",
            "61400000001",
            t,
            true
        )
        .await
        .1["processed"],
        0
    );
    assert_eq!(
        deliver(&app, nonce, "YES", "choice-one", "61400000001", t, true)
            .await
            .1["processed"],
        1
    );
    // Draft choice is not attendance.
    let n: i64 = sqlx::query_scalar(&format!(
        "SELECT COUNT(*) FROM {table} WHERE kind='wedding_rsvp_response'"
    ))
    .fetch_one(&db.pool)
    .await
    .unwrap();
    assert_eq!(n, 0);
    assert_eq!(
        deliver(&app, nonce, "YES", "choice-one", "61400000001", t, true)
            .await
            .1["processed"],
        0
    );
    let confirm = deliver(
        &app,
        nonce,
        "CONFIRM YES",
        "confirm-one",
        "61400000001",
        t + 1,
        true,
    )
    .await;
    assert_eq!(confirm.1["processed"], 1, "{confirm:?}");
    assert_eq!(
        deliver(
            &app,
            nonce,
            "CONFIRM YES",
            "confirm-one",
            "61400000001",
            t + 1,
            true
        )
        .await
        .1["processed"],
        1
    );
    let responses: Vec<Value> = sqlx::query_scalar(&format!(
        "SELECT content FROM {table} WHERE kind='wedding_rsvp_response'"
    ))
    .fetch_all(&db.pool)
    .await
    .unwrap();
    assert_eq!(responses.len(), 1);
    assert_eq!(responses[0]["attendance"], "attending");
    assert_eq!(responses[0]["revision"], 1);
    assert_eq!(responses[0]["complete"], false);
    assert!(!responses[0].to_string().contains("61400000001"));
    assert!(!responses[0].to_string().contains(nonce));
    assert_eq!(
        deliver(&app, nonce, "NO", "older", "61400000001", t - 1, true)
            .await
            .1["processed"],
        0
    );

    // A newer manual response defeats a stale chat confirmation.
    assert_eq!(
        deliver(&app, nonce, "NO", "choice-two", "61400000001", t + 2, true)
            .await
            .1["processed"],
        1
    );
    let manual = json!({"wedding_plan_id":plan,"response_workspace_id":workspace,"invitation_id":"invite-one","person_id":"guest-one","event_id":"event-one","attendance":"not_attending","expected_revision":1,"idempotency_key":"test-manual-newer-response"});
    let (saved, reply) = request_json(
        &app,
        Method::POST,
        "/wedding/rsvp/responses",
        &auth,
        Some(&manual),
    )
    .await;
    assert_eq!(saved, StatusCode::OK, "{reply}");
    assert_eq!(
        deliver(
            &app,
            nonce,
            "CONFIRM NO",
            "stale-confirm",
            "61400000001",
            t + 3,
            true
        )
        .await
        .1["processed"],
        0
    );
    assert_eq!(
        deliver(
            &app,
            nonce,
            "MAYBE",
            "choice-three",
            "61400000001",
            t + 4,
            true
        )
        .await
        .1["processed"],
        1
    );
    assert_eq!(
        deliver(
            &app,
            nonce,
            "CONFIRM MAYBE",
            "confirm-three",
            "61400000001",
            t + 5,
            true
        )
        .await
        .1["processed"],
        1
    );
    let latest:Value=sqlx::query_scalar(&format!("SELECT content FROM {table} WHERE kind='wedding_rsvp_response' ORDER BY (content->>'revision')::bigint DESC LIMIT 1")).fetch_one(&db.pool).await.unwrap();
    assert_eq!(latest["attendance"], "pending");
    assert_eq!(latest["revision"], 3);
    let revoke = json!({"wedding_plan_id":plan,"response_workspace_id":workspace,"binding_id":prepared["binding_id"]});
    assert_eq!(
        request_json(
            &app,
            Method::POST,
            "/wedding/rsvp/whatsapp/revoke",
            &outsider_auth,
            Some(&revoke)
        )
        .await
        .0,
        StatusCode::FORBIDDEN
    );
    assert_eq!(
        request_json(
            &app,
            Method::POST,
            "/wedding/rsvp/whatsapp/revoke",
            &auth,
            Some(&revoke)
        )
        .await
        .0,
        StatusCode::OK
    );
    assert_eq!(
        deliver(&app, nonce, "NO", "revoked", "61400000001", t + 2, true)
            .await
            .1["processed"],
        0
    );
    let sent:i64=sqlx::query_scalar("SELECT COUNT(*) FROM wedding_rsvp_whatsapp_outbox WHERE owner_user_id=$1 AND delivery_state NOT IN ('paused','revoked')").bind(&owner).fetch_one(&db.pool).await.unwrap();
    assert_eq!(sent, 0);

    // An unrelated account cannot acquire couple permissions via a seating role.
    sqlx::query("INSERT INTO wedding_plan_memberships(wedding_owner_user_id,wedding_plan_id,response_workspace_id,member_user_id,role,invited_by_user_id) VALUES($1,$2,$3,$4,'seating_viewer',$1)").bind(&owner).bind(&plan).bind(&workspace).bind(&outsider).execute(&db.pool).await.unwrap();
    let query = format!("wedding_plan_id={plan}&response_workspace_id={workspace}");
    for path in [
        "/wedding/partners",
        "/wedding/budget/projections",
        "/wedding/rsvp/whatsapp/status",
        "/wedding/rsvp/sites",
    ] {
        let (status, body) = request_json(
            &app,
            Method::GET,
            &format!("{path}?{query}"),
            &outsider_auth,
            None,
        )
        .await;
        assert_eq!(status, StatusCode::FORBIDDEN, "restricted {path}: {body}");
    }
    let message = json!({"id":Ulid::new().to_string(),"thread_id":Ulid::new().to_string(),"from":"system://wedding-planning","to":["agent://wedding-planning"],"timestamp":Utc::now().to_rfc3339(),"type":"ledger","kind":"wedding_seating_optimization","subtype":"wedding_seating_optimization","content":{"ledger_kind":"wedding_seating_optimization","assignment_fingerprint":"guest-one:table-one","assignments":[{"personId":"guest-one","personLabel":"Guest","tableId":"table-one","reasonLabels":["PRIVATE RELATIONSHIP"]}],"private_note":"PRIVATE RELATIONSHIP"},"metadata":{"weddingPlanId":plan,"responseWorkspaceId":workspace,"private_note":"PRIVATE RELATIONSHIP"},"supertags":["wedding_seating"],"references":[{"type":"wedding_plan","target":plan},{"type":"response_workspace","target":workspace}],"store_in_relational":true,"signature":"test"});
    let seating = json!({"wedding_plan_id":plan,"response_workspace_id":workspace,"expected_revision":0,"message":message});
    assert_eq!(
        request_json(
            &app,
            Method::POST,
            "/wedding/seating/projections",
            &outsider_auth,
            Some(&seating)
        )
        .await
        .0,
        StatusCode::FORBIDDEN
    );
    let (saved, body) = request_json(
        &app,
        Method::POST,
        "/wedding/seating/projections",
        &auth,
        Some(&seating),
    )
    .await;
    assert_eq!(saved, StatusCode::OK, "{body}");

    // Private records cannot consume the collaborator page or reveal their count.
    sqlx::query(&format!("INSERT INTO {table}(id,thread_id,from_agent,to_agents,timestamp,type,kind,subtype,content,signature,store_in_relational,metadata,supertags) SELECT $1||n::text,'private','test','[]',NOW(),'ledger','wedding_seating_constraint','wedding_seating_constraint',$2,'test',TRUE,$3,ARRAY['wedding_seating'] FROM generate_series(1,251) n"))
        .bind(format!("private-{suffix}-"))
        .bind(json!({"ledger_kind":"wedding_seating_constraint","constraint_id":"private-rule","constraint_kind":"keep_apart","instruction":"PRIVATE RELATIONSHIP","private_note":"PRIVATE RELATIONSHIP"}))
        .bind(json!({"weddingPlanId":plan,"responseWorkspaceId":workspace})).execute(&db.pool).await.unwrap();
    let (status, view) = request_json(
        &app,
        Method::GET,
        &format!("/wedding/seating/projections?{query}"),
        &outsider_auth,
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{view}");
    assert!(view.to_string().contains("Guest"));
    assert_eq!(view["messages"][0]["metadata"]["seatingRevision"], 1);
    assert_eq!(view["has_more"], false);
    assert_eq!(view["count"], 1);
    assert!(!view.to_string().contains("PRIVATE RELATIONSHIP"));
    let wrong = format!(
        "/wedding/seating/projections?wedding_plan_id={plan}&response_workspace_id=other-workspace"
    );
    assert_eq!(
        request_json(&app, Method::GET, &wrong, &outsider_auth, None)
            .await
            .0,
        StatusCode::FORBIDDEN
    );
    sqlx::query("UPDATE wedding_plan_memberships SET status='revoked',revoked_at=NOW(),membership_revision=membership_revision+1 WHERE member_user_id=$1").bind(&outsider).execute(&db.pool).await.unwrap();
    assert_eq!(
        request_json(
            &app,
            Method::GET,
            &format!("/wedding/seating/projections?{query}"),
            &outsider_auth,
            None
        )
        .await
        .0,
        StatusCode::FORBIDDEN
    );
    sqlx::query("DELETE FROM users WHERE id=$1 OR id=$2")
        .bind(owner)
        .bind(outsider)
        .execute(&db.pool)
        .await
        .unwrap();
}
