//! Fail-closed primitives for the official WhatsApp Business RSVP adapter.
//!
//! This primitive module has no live provider client. The signed route uses
//! the narrow, deterministic boundary used by the later signed-webhook and
//! outbox work: a configuration value cannot send a message by itself, and
//! free-form WhatsApp content cannot become an RSVP answer.

use crate::secret_manager::read_process_secret_trimmed;
use hmac::{Hmac, Mac};
use sha2::{Digest, Sha256};
use std::collections::BTreeSet;
use subtle::ConstantTimeEq;

type HmacSha256 = Hmac<Sha256>;

#[derive(Clone, Debug, PartialEq, Eq)]
pub(crate) struct WhatsappRsvpFeatures {
    pub(crate) inbound: bool,
    pub(crate) outbound: bool,
    allowlisted_workspaces: BTreeSet<String>,
}

fn enabled(value: Option<&str>) -> bool {
    value.is_some_and(|value| {
        matches!(
            value.trim().to_ascii_lowercase().as_str(),
            "1" | "true" | "yes" | "on"
        )
    })
}

fn workspace_allowlist(value: Option<&str>) -> BTreeSet<String> {
    value
        .into_iter()
        .flat_map(|value| value.split(','))
        .map(str::trim)
        .filter(|value| !value.is_empty())
        .filter(|value| {
            value.len() <= 200
                && value.chars().all(|character| {
                    character.is_ascii_alphanumeric() || "_:./-".contains(character)
                })
        })
        .map(str::to_owned)
        .collect()
}

pub(crate) fn features_from_values(
    inbound: Option<&str>,
    outbound: Option<&str>,
    allowlist: Option<&str>,
) -> WhatsappRsvpFeatures {
    WhatsappRsvpFeatures {
        inbound: enabled(inbound),
        outbound: enabled(outbound),
        allowlisted_workspaces: workspace_allowlist(allowlist),
    }
}

pub(crate) fn features_from_env() -> WhatsappRsvpFeatures {
    features_from_values(
        std::env::var("OMNYID_WEDDING_RSVP_WHATSAPP_ENABLED")
            .ok()
            .as_deref(),
        std::env::var("OMNYID_WEDDING_RSVP_WHATSAPP_OUTBOUND_ENABLED")
            .ok()
            .as_deref(),
        std::env::var("OMNYID_WEDDING_RSVP_WHATSAPP_ALLOWLIST")
            .ok()
            .as_deref(),
    )
}

impl WhatsappRsvpFeatures {
    pub(crate) fn inbound_allowed_for(&self, workspace: &str) -> bool {
        self.inbound && self.allowlisted_workspaces.contains(workspace)
    }

    /// Both explicit flags and the exact Wedding response workspace are needed
    /// before a later outbox implementation may make a provider request.
    pub(crate) fn outbound_allowed_for(&self, response_workspace_id: &str) -> bool {
        self.inbound && self.outbound && self.allowlisted_workspaces.contains(response_workspace_id)
    }
}

/// Redacted readiness information for the official Cloud API adapter.  This is
/// deliberately presence-only: it is safe for a startup diagnostic, but it
/// never contains a credential, a mounted secret path, a phone number, or a
/// Business Account identifier.
#[derive(Clone, Debug, PartialEq, Eq)]
pub(crate) struct WhatsappRsvpConfigurationDiagnostics {
    pub(crate) inbound_enabled: bool,
    pub(crate) outbound_enabled: bool,
    pub(crate) allowlisted_workspace_count: usize,
    pub(crate) phone_number_id_configured: bool,
    pub(crate) business_account_id_configured: bool,
    pub(crate) graph_api_version_configured: bool,
    pub(crate) access_token_configured: bool,
    pub(crate) app_secret_configured: bool,
    pub(crate) webhook_verify_token_configured: bool,
    pub(crate) transport_retention_configured: bool,
    pub(crate) inbound_ready: bool,
    pub(crate) outbound_ready: bool,
}

/// A deliberately explicit legal/privacy gate for the future operational
/// records.  Until an owner chooses this value, binding, receipt and outbox
/// writers must remain unavailable even if provider credentials are present.
/// The duration is never put into startup logs or UI diagnostics.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) struct WhatsappTransportRetention {
    days: u16,
}

impl WhatsappTransportRetention {
    pub(crate) fn days(self) -> u16 {
        self.days
    }
}

fn transport_retention_from_value(value: Option<&str>) -> Option<WhatsappTransportRetention> {
    let value = value?.trim();
    if value.is_empty() || !value.bytes().all(|byte| byte.is_ascii_digit()) {
        return None;
    }
    let days = value.parse::<u16>().ok()?;
    (1..=365)
        .contains(&days)
        .then_some(WhatsappTransportRetention { days })
}

pub(crate) fn transport_retention_from_env() -> Option<WhatsappTransportRetention> {
    transport_retention_from_value(
        std::env::var("OMNYID_WEDDING_RSVP_WHATSAPP_RETENTION_DAYS")
            .ok()
            .as_deref(),
    )
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub(crate) struct WhatsappProviderConfiguration {
    phone_number_id_configured: bool,
    business_account_id_configured: bool,
    graph_api_version_configured: bool,
    access_token_configured: bool,
    app_secret_configured: bool,
    webhook_verify_token_configured: bool,
}

fn valid_provider_identifier(value: Option<&str>) -> bool {
    value.is_some_and(|value| {
        let value = value.trim();
        (1..=128).contains(&value.len()) && value.bytes().all(|byte| byte.is_ascii_digit())
    })
}

fn valid_graph_api_version(value: Option<&str>) -> bool {
    let Some(value) = value.map(str::trim) else {
        return false;
    };
    let Some(version) = value.strip_prefix('v') else {
        return false;
    };
    let Some((major, minor)) = version.split_once('.') else {
        return false;
    };
    !major.is_empty()
        && !minor.is_empty()
        && major.len() <= 3
        && minor.len() <= 3
        && major.bytes().all(|byte| byte.is_ascii_digit())
        && minor.bytes().all(|byte| byte.is_ascii_digit())
}

fn secret_configured(value: Option<&str>) -> bool {
    value.is_some_and(|value| !value.trim().is_empty())
}

fn provider_configuration_from_values(
    phone_number_id: Option<&str>,
    business_account_id: Option<&str>,
    graph_api_version: Option<&str>,
    access_token: Option<&str>,
    app_secret: Option<&str>,
    webhook_verify_token: Option<&str>,
) -> WhatsappProviderConfiguration {
    WhatsappProviderConfiguration {
        phone_number_id_configured: valid_provider_identifier(phone_number_id),
        business_account_id_configured: valid_provider_identifier(business_account_id),
        graph_api_version_configured: valid_graph_api_version(graph_api_version),
        access_token_configured: secret_configured(access_token),
        app_secret_configured: secret_configured(app_secret),
        webhook_verify_token_configured: secret_configured(webhook_verify_token),
    }
}

fn provider_configuration_from_env() -> WhatsappProviderConfiguration {
    let access_token = read_process_secret_trimmed("OMNYID_WHATSAPP_ACCESS_TOKEN");
    let app_secret = read_process_secret_trimmed("OMNYID_WHATSAPP_APP_SECRET");
    let webhook_verify_token = read_process_secret_trimmed("OMNYID_WHATSAPP_WEBHOOK_VERIFY_TOKEN");
    provider_configuration_from_values(
        std::env::var("OMNYID_WHATSAPP_PHONE_NUMBER_ID").ok().as_deref(),
        std::env::var("OMNYID_WHATSAPP_BUSINESS_ACCOUNT_ID")
            .ok()
            .as_deref(),
        std::env::var("OMNYID_WHATSAPP_GRAPH_API_VERSION")
            .ok()
            .as_deref(),
        access_token.as_deref(),
        app_secret.as_deref(),
        webhook_verify_token.as_deref(),
    )
}

impl WhatsappProviderConfiguration {
    fn inbound_ready(&self) -> bool {
        self.phone_number_id_configured
            && self.business_account_id_configured
            && self.graph_api_version_configured
            && self.app_secret_configured
            && self.webhook_verify_token_configured
    }

    fn outbound_ready(&self) -> bool {
        self.inbound_ready() && self.access_token_configured
    }

    fn diagnostics(
        &self,
        features: &WhatsappRsvpFeatures,
        transport_retention: Option<WhatsappTransportRetention>,
    ) -> WhatsappRsvpConfigurationDiagnostics {
        WhatsappRsvpConfigurationDiagnostics {
            inbound_enabled: features.inbound,
            outbound_enabled: features.outbound,
            allowlisted_workspace_count: features.allowlisted_workspaces.len(),
            phone_number_id_configured: self.phone_number_id_configured,
            business_account_id_configured: self.business_account_id_configured,
            graph_api_version_configured: self.graph_api_version_configured,
            access_token_configured: self.access_token_configured,
            app_secret_configured: self.app_secret_configured,
            webhook_verify_token_configured: self.webhook_verify_token_configured,
            transport_retention_configured: transport_retention.is_some(),
            inbound_ready: features.inbound && self.inbound_ready(),
            outbound_ready: features.outbound && self.outbound_ready(),
        }
    }
}

/// This reads configuration solely to expose an intentionally redacted startup
/// state.  It does not register a route, construct an HTTP client, or contact
/// Meta; disabled or incomplete configuration remains inert.
pub(crate) fn configuration_diagnostics_from_env() -> WhatsappRsvpConfigurationDiagnostics {
    let features = features_from_env();
    provider_configuration_from_env().diagnostics(&features, transport_retention_from_env())
}

/// The later outbox may use this narrow interface, but this slice intentionally
/// supplies no live Cloud API implementation.  Keeping the interface free of
/// free-form copy makes it impossible for a caller to turn an arbitrary RSVP
/// answer into a provider message.
pub(crate) trait WhatsappCloudProvider {
    fn submit_approved_template(
        &self,
        request: &WhatsappTemplateSendRequest,
    ) -> Result<WhatsappProviderReceipt, WhatsappProviderError>;
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub(crate) struct WhatsappTemplateSendRequest {
    pub(crate) response_workspace_id: String,
    pub(crate) approved_template_id: String,
    pub(crate) recipient_e164: String,
    pub(crate) idempotency_key: String,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub(crate) struct WhatsappProviderReceipt {
    /// This must be a one-way provider-message fingerprint, never the raw
    /// provider identifier.  The future outbox owns the raw provider response.
    pub(crate) provider_message_fingerprint: String,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum WhatsappProviderError {
    Disabled,
    ConfigurationIncomplete,
    InvalidRequest,
    ProviderRejected,
}

fn valid_template_id(value: &str) -> bool {
    (1..=128).contains(&value.len())
        && value
            .bytes()
            .all(|byte| byte.is_ascii_alphanumeric() || matches!(byte, b'_' | b'-' | b'.'))
}

fn valid_e164(value: &str) -> bool {
    let Some(number) = value.strip_prefix('+') else {
        return false;
    };
    (8..=15).contains(&number.len()) && number.bytes().all(|byte| byte.is_ascii_digit())
}

fn valid_idempotency_key(value: &str) -> bool {
    (16..=200).contains(&value.len())
        && value.bytes().all(|byte| {
            byte.is_ascii_alphanumeric() || matches!(byte, b'_' | b'-' | b':' | b'.')
        })
}

/// Guards the only future template-send seam.  The provider is not called
/// unless both independent flags, the exact workspace allowlist, all required
/// configuration presence checks and the bounded approved-template request pass.
pub(crate) fn submit_approved_template<P: WhatsappCloudProvider>(
    features: &WhatsappRsvpFeatures,
    configuration: &WhatsappProviderConfiguration,
    provider: &P,
    request: &WhatsappTemplateSendRequest,
) -> Result<WhatsappProviderReceipt, WhatsappProviderError> {
    if !features.outbound_allowed_for(&request.response_workspace_id) {
        return Err(WhatsappProviderError::Disabled);
    }
    if !configuration.outbound_ready() {
        return Err(WhatsappProviderError::ConfigurationIncomplete);
    }
    if !valid_template_id(&request.approved_template_id)
        || !valid_e164(&request.recipient_e164)
        || !valid_idempotency_key(&request.idempotency_key)
    {
        return Err(WhatsappProviderError::InvalidRequest);
    }
    provider.submit_approved_template(request)
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum WhatsappAttendanceChoice {
    Yes,
    No,
    Maybe,
}

impl WhatsappAttendanceChoice {
    pub(crate) fn confirmation_text(self) -> &'static str {
        match self {
            Self::Yes => "CONFIRM YES",
            Self::No => "CONFIRM NO",
            Self::Maybe => "CONFIRM MAYBE",
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum WhatsappConversationState {
    Unbound,
    ChoicePending(WhatsappAttendanceChoice),
    Confirmed,
    Unavailable,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum WhatsappConversationAction {
    BindAndPrompt,
    PromptConfirmation(WhatsappAttendanceChoice),
    Confirm(WhatsappAttendanceChoice),
    Ignore,
    Unavailable,
}

/// The MVP only understands the exact RSVP grammar.  This prevents a casual
/// sentence, a dietary requirement or an accidental forward from becoming a
/// durable response.  Provider interactive buttons are normalised to the same
/// small tokens before calling this function.
pub(crate) fn parse_attendance_choice(raw: &str) -> Option<WhatsappAttendanceChoice> {
    let value = raw.trim();
    if value.is_empty() || value.len() > 32 || !value.is_ascii() {
        return None;
    }
    match value.to_ascii_uppercase().as_str() {
        "YES" | "Y" | "1" => Some(WhatsappAttendanceChoice::Yes),
        "NO" | "N" | "2" => Some(WhatsappAttendanceChoice::No),
        "MAYBE" | "3" => Some(WhatsappAttendanceChoice::Maybe),
        _ => None,
    }
}

pub(crate) fn conversation_action(
    state: WhatsappConversationState,
    raw: &str,
) -> WhatsappConversationAction {
    match state {
        WhatsappConversationState::Unavailable => WhatsappConversationAction::Unavailable,
        WhatsappConversationState::Confirmed => parse_attendance_choice(raw)
            .map(WhatsappConversationAction::PromptConfirmation)
            .unwrap_or(WhatsappConversationAction::Ignore),
        WhatsappConversationState::Unbound => {
            if raw.trim().is_empty() || raw.len() > 32 {
                WhatsappConversationAction::Ignore
            } else {
                WhatsappConversationAction::BindAndPrompt
            }
        }
        WhatsappConversationState::ChoicePending(choice) => {
            if raw.trim().eq_ignore_ascii_case(choice.confirmation_text()) {
                WhatsappConversationAction::Confirm(choice)
            } else {
                parse_attendance_choice(raw)
                    .map(WhatsappConversationAction::PromptConfirmation)
                    .unwrap_or(WhatsappConversationAction::Ignore)
            }
        }
    }
}

/// Computes the Meta `sha256=<hex>` signature over the unmodified request body.
/// The caller must check this before decoding JSON or touching any RSVP record.
pub(crate) fn webhook_signature_matches(secret: &[u8], body: &[u8], header: &str) -> bool {
    let Some(hex_value) = header.strip_prefix("sha256=") else {
        return false;
    };
    let Ok(provided) = hex::decode(hex_value) else {
        return false;
    };
    let Ok(mut mac) = HmacSha256::new_from_slice(secret) else {
        return false;
    };
    mac.update(body);
    let expected = mac.finalize().into_bytes();
    expected.as_slice().ct_eq(provided.as_slice()).into()
}

/// A provider message ID remains transport metadata.  Store only this digest in
/// receipts and AFP provenance; never persist the raw ID, sender, body or token.
pub(crate) fn provider_message_fingerprint(
    phone_number_id: &str,
    provider_message_id: &str,
) -> String {
    let mut digest = Sha256::new();
    digest.update(b"omnyid:rsvp-whatsapp-message:v1\0");
    digest.update(phone_number_id.as_bytes());
    digest.update([0]);
    digest.update(provider_message_id.as_bytes());
    hex::encode(digest.finalize())
}

#[cfg(test)]
mod tests {
    use super::{
        conversation_action, features_from_values, parse_attendance_choice,
        provider_configuration_from_values, provider_message_fingerprint,
        submit_approved_template, webhook_signature_matches, WhatsappAttendanceChoice,
        WhatsappCloudProvider, WhatsappConversationAction, WhatsappConversationState,
        WhatsappProviderError, WhatsappProviderReceipt, WhatsappTemplateSendRequest,
        transport_retention_from_value,
    };
    use hmac::{Hmac, Mac};
    use sha2::Sha256;
    use std::cell::Cell;

    struct FakeProvider {
        call_count: Cell<u8>,
    }

    impl WhatsappCloudProvider for FakeProvider {
        fn submit_approved_template(
            &self,
            _request: &WhatsappTemplateSendRequest,
        ) -> Result<WhatsappProviderReceipt, WhatsappProviderError> {
            self.call_count.set(self.call_count.get() + 1);
            Ok(WhatsappProviderReceipt {
                provider_message_fingerprint: "a".repeat(64),
            })
        }
    }

    #[test]
    fn flags_default_closed_and_require_an_exact_workspace_allowlist() {
        let closed = features_from_values(None, None, None);
        assert!(!closed.inbound);
        assert!(!closed.outbound_allowed_for("response_workspace:demo"));

        let enabled = features_from_values(
            Some("true"),
            Some("yes"),
            Some("response_workspace:demo, invalid workspace, response_workspace:other"),
        );
        assert!(enabled.outbound_allowed_for("response_workspace:demo"));
        assert!(enabled.outbound_allowed_for("response_workspace:other"));
        assert!(!enabled.outbound_allowed_for("invalid workspace"));
        assert!(!enabled.outbound_allowed_for("response_workspace:guessed"));
    }

    #[test]
    fn parser_is_deliberately_tiny_and_never_interprets_sensitive_prose() {
        assert_eq!(
            parse_attendance_choice(" YES "),
            Some(WhatsappAttendanceChoice::Yes)
        );
        assert_eq!(
            parse_attendance_choice("2"),
            Some(WhatsappAttendanceChoice::No)
        );
        assert_eq!(
            parse_attendance_choice("MAYBE"),
            Some(WhatsappAttendanceChoice::Maybe)
        );
        assert_eq!(
            parse_attendance_choice("Yes, and I am allergic to nuts"),
            None
        );
        assert_eq!(parse_attendance_choice("👍"), None);
    }

    #[test]
    fn confirmation_cannot_be_skipped_or_replaced_by_a_forwarded_choice() {
        assert_eq!(
            conversation_action(WhatsappConversationState::Unbound, "hello"),
            WhatsappConversationAction::BindAndPrompt
        );
        assert_eq!(
            conversation_action(
                WhatsappConversationState::ChoicePending(WhatsappAttendanceChoice::Yes),
                "NO"
            ),
            WhatsappConversationAction::PromptConfirmation(WhatsappAttendanceChoice::No)
        );
        assert_eq!(
            conversation_action(
                WhatsappConversationState::ChoicePending(WhatsappAttendanceChoice::No),
                "confirm no"
            ),
            WhatsappConversationAction::Confirm(WhatsappAttendanceChoice::No)
        );
        assert_eq!(
            conversation_action(WhatsappConversationState::Unavailable, "CONFIRM YES"),
            WhatsappConversationAction::Unavailable
        );
    }

    #[test]
    fn webhook_hmac_requires_the_raw_body_and_exact_header_shape() {
        let secret = b"test-whatsapp-secret";
        let body = br#"{\"entry\":[{\"id\":\"safe\"}]}"#;
        let mut mac = Hmac::<Sha256>::new_from_slice(secret).expect("HMAC accepts a key");
        mac.update(body);
        let header = format!("sha256={}", hex::encode(mac.finalize().into_bytes()));
        assert!(webhook_signature_matches(secret, body, &header));
        assert!(!webhook_signature_matches(secret, b"{}", &header));
        assert!(!webhook_signature_matches(secret, body, "bad=signature"));
    }

    #[test]
    fn provider_fingerprint_is_stable_but_scope_sensitive() {
        let first = provider_message_fingerprint("phone-a", "message-1");
        assert_eq!(first.len(), 64);
        assert_eq!(first, provider_message_fingerprint("phone-a", "message-1"));
        assert_ne!(first, provider_message_fingerprint("phone-b", "message-1"));
    }

    #[test]
    fn configuration_diagnostics_are_presence_only_and_require_every_secret() {
        let features = features_from_values(Some("true"), Some("true"), Some("response_workspace:demo"));
        let incomplete = provider_configuration_from_values(
            Some("123456"),
            Some("987654"),
            Some("v22.0"),
            Some("access-token"),
            None,
            Some("verify-token"),
        );
        let diagnostics = incomplete.diagnostics(&features, None);
        assert!(diagnostics.phone_number_id_configured);
        assert!(diagnostics.access_token_configured);
        assert!(!diagnostics.app_secret_configured);
        assert!(!diagnostics.inbound_ready);
        assert!(!diagnostics.outbound_ready);

        let complete = provider_configuration_from_values(
            Some("123456"),
            Some("987654"),
            Some("v22.0"),
            Some("access-token"),
            Some("app-secret"),
            Some("verify-token"),
        );
        let complete_diagnostics = complete.diagnostics(
            &features,
            transport_retention_from_value(Some("90")),
        );
        assert!(complete_diagnostics.inbound_ready);
        assert!(complete_diagnostics.outbound_ready);
        assert!(complete_diagnostics.transport_retention_configured);
        assert_eq!(complete_diagnostics.allowlisted_workspace_count, 1);
    }

    #[test]
    fn retention_is_a_bounded_explicit_gate_not_an_implicit_default() {
        assert_eq!(transport_retention_from_value(None), None);
        assert_eq!(transport_retention_from_value(Some("")), None);
        assert_eq!(transport_retention_from_value(Some("0")), None);
        assert_eq!(transport_retention_from_value(Some("366")), None);
        assert_eq!(transport_retention_from_value(Some("90 days")), None);
        assert_eq!(
            transport_retention_from_value(Some("90")).map(|value| value.days()),
            Some(90)
        );
    }

    #[test]
    fn transport_schema_cannot_become_a_parallel_rsvp_or_guest_status_store() {
        let transport = include_str!("../../postgres/migrations/0184_wedding_rsvp_whatsapp_transport_controls.sql");
        for forbidden in [
            "wedding_rsvp_whatsapp_responses",
            "guest_status",
            "invitation_status",
            "rsvp_yes",
            "rsvp_no",
        ] {
            assert!(
                !transport.contains(forbidden),
                "WhatsApp transport controls must not persist {forbidden}"
            );
        }
        assert!(transport.contains("encrypted_recipient_e164"));
        assert!(transport.contains("provider_message_fingerprint"));
        assert!(transport.contains("idempotency_key"));
    }

    #[test]
    fn provider_boundary_is_fail_closed_before_any_provider_call() {
        let request = WhatsappTemplateSendRequest {
            response_workspace_id: "response_workspace:demo".into(),
            approved_template_id: "rsvp_invitation_v1".into(),
            recipient_e164: "+61412345678".into(),
            idempotency_key: "whatsapp-outbox:example-unique-key".into(),
        };
        let configuration = provider_configuration_from_values(
            Some("123456"),
            Some("987654"),
            Some("v22.0"),
            Some("access-token"),
            Some("app-secret"),
            Some("verify-token"),
        );
        let provider = FakeProvider {
            call_count: Cell::new(0),
        };
        let disabled = features_from_values(Some("false"), Some("true"), Some("response_workspace:demo"));
        assert_eq!(
            submit_approved_template(&disabled, &configuration, &provider, &request),
            Err(WhatsappProviderError::Disabled)
        );
        assert_eq!(provider.call_count.get(), 0);

        let enabled = features_from_values(Some("true"), Some("true"), Some("response_workspace:demo"));
        let incomplete = provider_configuration_from_values(
            Some("123456"),
            Some("987654"),
            Some("v22.0"),
            None,
            Some("app-secret"),
            Some("verify-token"),
        );
        assert_eq!(
            submit_approved_template(&enabled, &incomplete, &provider, &request),
            Err(WhatsappProviderError::ConfigurationIncomplete)
        );
        assert_eq!(provider.call_count.get(), 0);

        let receipt = submit_approved_template(&enabled, &configuration, &provider, &request)
            .expect("valid, allowlisted configuration reaches only the fake boundary");
        assert_eq!(receipt.provider_message_fingerprint.len(), 64);
        assert_eq!(provider.call_count.get(), 1);
    }
}
