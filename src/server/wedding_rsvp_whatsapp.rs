//! Fail-closed primitives for the official WhatsApp Business RSVP adapter.
//!
//! This module deliberately has no HTTP route or provider client yet.  It is the
//! narrow, deterministic boundary used by the later signed-webhook and outbox
//! work: a configuration value cannot send a message by itself, and free-form
//! WhatsApp content cannot become an RSVP answer.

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
    /// Both explicit flags and the exact Wedding response workspace are needed
    /// before a later outbox implementation may make a provider request.
    pub(crate) fn outbound_allowed_for(&self, response_workspace_id: &str) -> bool {
        self.inbound && self.outbound && self.allowlisted_workspaces.contains(response_workspace_id)
    }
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
        provider_message_fingerprint, webhook_signature_matches, WhatsappAttendanceChoice,
        WhatsappConversationAction, WhatsappConversationState,
    };
    use hmac::{Hmac, Mac};
    use sha2::Sha256;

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
}
