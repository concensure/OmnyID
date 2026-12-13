# RSVP Connect — official WhatsApp Business integration specification

Status: provider-independent implementation; external/provider gates remain  
Work item: WED-445  
Baseline inspected: `f28ec38ca583e4575d095dd0530634d3f0de5dfe` on `agent/codex/WED-429`  
Source brief: `RSVP Whatsapp integration prompt.md`  
Extends: `wedding-rsvp-spec.md`, `rsvp-invitation-website-builder-spec.md`, and the released RSVP capability/response implementation

## WED-461 implementation reconciliation — 14 December 2026

Continues WED-445 from the released WED-460 lineage. Production remains disabled;
no Meta request, credential provisioning or guest message is part of this release.

- Implemented: signed raw-body bounded webhook and verification handshake; exact
  configured business/phone identities; scoped consented preparation/status/revoke;
  encrypted recipient, HMAC sender identity and random expiring nonce; deterministic
  choice then confirmation; atomic fingerprint receipts, counters and paused prompt/
  acknowledgement intents; the existing AFP command owns every attendance change.
- Replay and ordering: owner/invitation advisory lock plus binding row lock, expected
  revision, expiring consent binding and exact sender/nonce. A choice is not attendance.
  A stale confirmation cannot overwrite a newer manual/web response. No model is called.
- Required private/meal questions remain incomplete until the protected form is used.
  Existing fully encrypted response envelopes require that form for updates: the
  adapter refuses to create a conflicting plaintext attendance over an opaque envelope.
- Added experimental badges and contextual, explicitly not-connected WhatsApp guidance.
- Readiness still requires external WABA/number/app/template credentials and approved
  consent/retention/entitlement policy. Live Cloud API sends, price/spend resolution,
  operational UI, scheduled TTL sweeper and provider delivery receipts remain pending.
  Preparation currently caps 100 bindings per owner/day and expires them after one hour;
  expired retained bindings are deleted on subsequent preparation. This is not a paid
  entitlement resolver. Production enablement must finish these gates first.
- Additional secrets: `OMNYID_WEDDING_RSVP_WHATSAPP_IDENTITY_PEPPER` (at least 32
  characters), `OMNYID_WEDDING_RSVP_WHATSAPP_ENCRYPTION_KEY` (32-byte hex), using the
  existing process-secret/file mechanism. Consent/template IDs are explicit server
  settings; no production values have been provisioned.
- Transport protocol test IDs are `<nonce> YES|NO|MAYBE` followed by
  `<nonce> CONFIRM YES|NO|MAYBE`; interactive IDs may carry these values. No raw nonce,
  phone, provider message ID or message text is appended to AFP. This is a synthetic
  adapter protocol pending approved provider templates, not a currently usable chat bot.
- Verification: `tests/wedding_whatsapp_api.rs` exercises a disposable PostgreSQL
  router with signed synthetic provider payloads; no request leaves for Meta.
  Release evidence is recorded under `Documents/verification/WED-461*`.

Official signature reference: [Meta webhook setup](https://developers.facebook.com/docs/graph-api/webhooks/getting-started).


## Outcome and boundary

**RSVP Connect** lets an invited guest reply to an official OmnyID WhatsApp Business conversation and have a confirmed attendance answer appear in the correct couple's existing RSVP projections. It is a channel adapter, not another RSVP product: the authoritative answer remains an append-only `wedding_rsvp_response` AFP message, written by the existing response command and consumed by the existing Guest Operations, Home, seating, catering, reminder and final-count projectors.

This specification deliberately does not enable WhatsApp, provision a Meta application, send a message, import a phone number, or change a guest response. It remains false-by-default until OmnyID has its own approved Business Account, number, credentials, templates and a separately reviewed implementation/release.

## Repository facts the implementation must preserve

- `src/server/wedding_rsvp_response_routes.rs` is the only RSVP writer. It takes a scoped invitation/person/event, serialises per-invitation changes with a PostgreSQL advisory transaction lock, validates the expected revision, detects idempotent replays, appends `wedding_rsvp_response` plus `wedding_rsvp_impact_receipt`, and derives all dependent effects.
- `wedding_rsvp_capability_grants` stores only a digest of an expiring, revocable, household-scoped 256-bit public RSVP capability. Its token stays fragment-only in the browser flow.
- RSVP response objects have an AFP thread, typed references to plan/workspace/invitation/person/event, `wedding_rsvp:response` supertag, provenance metadata, encrypted private envelope support and no parallel response table.
- The invitation-site table is a public-document index only; it is not a guest or RSVP authority. Existing invitation-site sharing is prepare-only, not provider delivery.
- Guest answer payloads may include private dietary, allergy, accessibility and contact detail. WhatsApp is not an acceptable input for any of those fields in the first release.

## Product flow

1. A couple uses the existing RSVP/Guest Operations surface to select an already-invited person or household, explicitly confirms WhatsApp consent and supplies/reviews a phone number. The UI previews the approved template, recipient and cost/quota effect. It does not silently message a guest.
2. An approved server-side sender submits a Meta-approved template from OmnyID's official Business number. The template contains no diet, accessibility, event-detail or guest-list information. It asks the recipient to reply with a bounded response (for example `YES`, `NO`, `MAYBE`) or to open the existing protected RSVP link.
3. The server creates a **pending WhatsApp binding** for exactly that invitation/guest/event scope. It has a high-entropy, one-time enrolment nonce, expiry, message correlation and a digest of the normalised recipient identity; it is unusable until a reply from the same WhatsApp identity proves possession. It must never be derived from a name, phone suffix, plan identifier or sequential code.
4. Meta posts the inbound webhook. The adapter verifies the raw-body HMAC before parsing, deduplicates the provider message, resolves exactly one active binding and reads only the small deterministic RSVP grammar.
5. `YES`, `NO` and `MAYBE` produce a draft confirmation inside the conversation. The guest confirms through an approved interactive reply/button where available, or an exact fallback such as `CONFIRM YES`. Unrecognised text never changes a response and receives a generic link to the protected RSVP page.
6. On confirmation, the adapter calls an internal, channel-aware entry point to the existing canonical RSVP command. The resulting AFP event carries `source: "whatsapp"`, the binding/capability reference and the provider message fingerprint; it retains the existing expected-revision, invitation lock and impact-receipt rules.
7. Only after that transaction commits does the provider outbox send a neutral acknowledgement. Failed acknowledgement delivery does not roll back the stored RSVP. A couple sees normal RSVP provenance plus a content-light delivery/audit status.

`MAYBE` maps only to the existing `Pending` attendance state if that is an allowed RSVP choice; otherwise it remains a WhatsApp draft and the recipient is directed to the protected web form. WhatsApp must never infer meals, companions, contact details, sensitive needs or a household-wide answer.

## Deterministic conversation state machine

The MVP has no model call and no free-form natural-language interpretation.

| State | Accepted inbound command | Result |
| --- | --- | --- |
| `unbound` | a reply tied to one pending binding | bind sender identity; prompt with the allowed choices |
| `choice_pending` | `YES`, `NO`, `MAYBE`, approved button/list reply | replace the unconfirmed draft and show an exact confirmation |
| `confirm_pending` | `CONFIRM YES`, `CONFIRM NO`, `CONFIRM MAYBE`, matching interactive confirmation | call canonical RSVP writer once |
| `confirmed` | another exact choice before RSVP lock | start a new confirmation using the current revision |
| `expired`, `revoked`, `ambiguous`, `locked` | any | no response change; return generic protected-link/help path |

Commands are case-folded, Unicode-normalised and strictly length-bounded. Emoji, prose, forwarded content, media, location, contact cards and reaction events are ignored for RSVP purposes. The adapter stores no conversational free text; it retains a short hash/fingerprint and classified command for abuse, idempotency and support only.

## AFP, storage and concurrency contract

There is one domain write: the existing `wedding_rsvp_response` AFP append. Add `ResponseSource::Whatsapp` (or an equivalent typed channel provenance) to the existing writer rather than creating a WhatsApp response endpoint, RSVP table, guest table or count projector. The response must retain all existing references and supertags and add only bounded provenance such as `channel: whatsapp`, a binding id and a one-way provider message fingerprint. Never place raw phone/WhatsApp IDs, message text, bearer capabilities or private detail in AFP content, metadata, logs or analytics.

Small relational operational records are permitted only as non-authoritative transport controls:

- `wedding_rsvp_whatsapp_bindings`: owner/plan/workspace/invitation/person/event scope, binding nonce digest, HMAC-peppered normalised sender-identity digest, consent/template version, expiry/revocation, latest confirmed response revision and timestamps;
- `whatsapp_webhook_receipts`: provider message id digest, body digest, received/processed status, bounded failure code and expiry; unique provider identity makes duplicate delivery harmless;
- `whatsapp_outbox`: idempotency key, approved template id/version, scope/binding reference, provider delivery reference and redacted status; it is a delivery queue, not response truth;
- account-scoped usage counters/limits for approved sends and inbound processing.

The binding and webhook receipt transaction must acquire the same invitation lock semantics as the RSVP writer. A duplicate webhook returns success without a second append. Out-of-order messages use the current response revision and become a safe conflict/review rather than overwriting an intervening web, manual or WhatsApp amendment. A persistence failure acknowledges no RSVP and keeps the receipt retryable; a completed RSVP plus failed acknowledgement is retryable from outbox only.

## Security, privacy and tenancy

- The public webhook is unauthenticated at the HTTP layer but accepts only Meta verification traffic and signed POSTs. Verify `X-Hub-Signature-256` over the unmodified raw body with a timing-safe comparison before JSON parsing; enforce a small body limit, timestamp/replay policy where Meta provides it, bounded request rate and generic acknowledgements.
- Resolve account ownership from a cryptographically random pending binding plus the configured OmnyID phone-number identity, never from user-supplied plan, guest name, phone number or a WhatsApp profile name. A binding must match one owner, plan, workspace, invitation, person and event.
- Store normalised phone / WhatsApp identifiers only as HMAC-peppered digests where possible. If provider delivery requires an E.164 value, encrypt it with the account/Wedding key and keep it outside AFP content. Redact it from errors, tracing and support exports.
- Consent is explicit, granular and versioned: the couple confirms they are entitled to contact that number and the guest opts into this RSVP channel through the template/reply. Consent may be withdrawn; revocation cancels pending binds/outbox and stops future messages. Never use RSVP numbers for marketing.
- An inbound message cannot discover whether an invitation, wedding or person exists. All unknown, expired, revoked and ambiguous paths give the same generic response/link when a response is appropriate.
- The feature accepts attendance only. Dietary/allergy, accessibility, contact details, custom answers, children/plus-one creation and guest-name corrections remain in the protected web RSVP flow. Do not copy their plaintext to Meta.
- Enforce invitation deadline/lock, existing capability revocation, workspace membership and household limits before every command. Couple-facing setup/revoke/history routes use existing `resolve_wedding_scope` and normal owner/partner permission checks.

## Meta and operational controls

Use only the official WhatsApp Business Cloud API with an OmnyID-owned number. Do not automate personal accounts, WhatsApp Web, browser sessions or unofficial libraries. Before enabling, OmnyID must complete the then-current Meta business/app/phone-number verification, webhook subscription, approved template and policy requirements; verify current requirements against Meta's official documentation at setup time.

Feature flags and secrets are separate from code and default disabled:

```text
OMNYID_WEDDING_RSVP_WHATSAPP_ENABLED=false
OMNYID_WEDDING_RSVP_WHATSAPP_OUTBOUND_ENABLED=false
OMNYID_WEDDING_RSVP_WHATSAPP_ALLOWLIST=
OMNYID_WEDDING_RSVP_WHATSAPP_RETENTION_DAYS=
OMNYID_WHATSAPP_PHONE_NUMBER_ID=
OMNYID_WHATSAPP_BUSINESS_ACCOUNT_ID=
OMNYID_WHATSAPP_GRAPH_API_VERSION=
OMNYID_WHATSAPP_ACCESS_TOKEN_FILE=
OMNYID_WHATSAPP_APP_SECRET_FILE=
OMNYID_WHATSAPP_WEBHOOK_VERIFY_TOKEN_FILE=
```

Secrets are mounted read-only from the deployment secret store, never committed or returned by diagnostics. The positive whole-day `OMNYID_WEDDING_RSVP_WHATSAPP_RETENTION_DAYS` value is deliberately unset until the privacy/legal owner approves the retention period; a future binding/receipt/outbox writer must refuse to operate without it. A feature flag off rejects couple setup and suppresses all outbound calls; a missing credential fails closed. Separate configurable limits cover per-workspace sends, per-phone sends, daily account spend, template use, queue depth, retry budget and inbound abuse. Admin monitoring shows aggregate delivery, confirmed/draft/failed counts, quota and alert states—never message content, phone numbers or guest-sensitive answers. Retain provider receipts only for the minimum support/accounting period, then delete or irreversibly aggregate them.

Outbound use must observe Meta's applicable consent, template and customer-service-window rules. The sender selects only pre-approved server allowlisted templates; no AI writes guest messages, and no arbitrary couple prose becomes a template. The implementation must re-check the applicable policy and pricing model before switch-on, because those requirements can change.

## API and UI shape

- `GET /webhooks/whatsapp`: Meta verification only; return a challenge only after verify-token comparison.
- `POST /webhooks/whatsapp`: raw-body signature validation, receipt/idempotency, enqueue/process bounded inbound event, constant-shape 200 for valid delivery.
- Authenticated couple routes under `/wedding/rsvp/whatsapp/*`: eligibility/status, prepare/send, revoke/stop and content-light audit. They accept only visible scoped identifiers and idempotency keys.
- No public guest lookup, no user-provided owner/workspace ids on webhook commands, and no public route exposes a binding or RSVP status.
- RSVP and Guest Operations gain an accessible **Reply by WhatsApp** control only when feature flag, entitlement, consent, valid event invitation and quota permit it. It displays an unavailable explanation otherwise. Existing web RSVP and manual entry are unchanged.

The couple must see prepared, sent, delivered (where provider evidence exists), reply received, draft awaiting confirmation, confirmed response, expired/revoked, failed and stopped states. These are transport/provenance states, not a second RSVP truth.

## Entitlements, costs and rollback

Do not silently bill a couple or create provider traffic. Reuse the existing Wedding billing/entitlement resolver; define a named `rsvp_whatsapp` allowance and reject preparation/send before any provider call when disabled, not entitled or over quota. Meter idempotently on a successful provider-accepted send, reconcile provider receipts without double charging, and show a pre-send usage/cost disclosure.

Rollback is a flag/configuration operation: disable outbound first, pause outbox workers, revoke pending bindings, retain existing AFP responses and let the web/manual RSVP path continue. Re-enabling requires a new readiness check, credentials and allowlist. No rollback deletes or rewrites a response already appended to AFP.

## Test and release evidence

Add unit, route and disposable-Postgres coverage for: HMAC/raw-body rejection; webhook verification; duplicate/replayed webhook; out-of-order delivery; competing web/manual/WhatsApp amendments; wrong WhatsApp identity; wrong phone-number id; cross-plan/workspace/invitation binding; expired/revoked/consent-withdrawn binding; invitation abuse and rate/queue/quota exhaustion; provider timeout and persistence failure; response lock; idempotent outbox retry; restricted sensitive dietary/accessibility input; and proof that all projections update through the existing AFP response.

Run contract tests to prove no raw WhatsApp identifier, body, capability token or sensitive field reaches AFP metadata, logs, metrics or couple UI. Add mobile/accessibility tests for setup, unavailable state, consent/revoke and audit. Use a mocked official Cloud API in a non-production test environment. Start production only with flags false, then internal synthetic receive-only verification, allowlisted couples with outbound disabled until template/consent evidence is reviewed, and a separate production release decision with rollback evidence.

## Dependencies and blockers

Implementation is blocked on external setup, not code discovery: an OmnyID Meta Business Account and official number; a Meta app and approved webhook/template configuration; securely supplied credentials; confirmed current policy/pricing; product/legal-approved consent, retention and customer-support copy; a billing entitlement decision; and an Oracle/staging secret-management plan. The user has stated they will obtain the WhatsApp Business API; no credential or external action is assumed by this document.
