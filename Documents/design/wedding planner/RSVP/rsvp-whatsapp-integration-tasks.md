# RSVP Connect — WhatsApp integration task plan

Status: proposed; no Meta traffic is authorised  
Work item: WED-445  
Specification: `rsvp-whatsapp-integration-spec.md`  
Baseline: `f28ec38ca583e4575d095dd0530634d3f0de5dfe`

## Exit rule

Do not turn on either WhatsApp flag, provision secrets, call Meta, or send a guest message as part of this task plan. Each phase is dependency-ordered and must preserve the existing AFP RSVP response command as the only domain writer.

## External readiness gate — owner action required

- Obtain and verify an OmnyID-owned WhatsApp Business Account, official sending number, Meta app, webhook subscription, approved RSVP templates, production/test credentials and current policy/pricing evidence.
- Supply access token, app secret and webhook verify token through the deployment secret mechanism, never source control or chat.
- Approve consent wording, retention/deletion period, support escalation wording, template copy, customer-service-window handling, per-couple usage entitlement and configurable spend ceiling.
- Define test versus production phone IDs and a non-customer synthetic tenant; do not test with customer guest data.

Acceptance: a release checklist has values for every external dependency while all runtime feature flags remain false.

## WAI-01 — audit and freeze the canonical adapter contract

1. Re-inspect the released RSVP response writer, capability grants, RSVP setup/question validation, encrypted envelope, Guest Operations projection, entitlement/billing resolver, sender/outbox primitives and deployment secret paths.
2. Record the precise command seam that can accept typed `Whatsapp` provenance without duplicating `record_response_for_user_with_source` or bypassing its advisory lock, expected revision, capability/authority validation, impact receipt and references.
3. Decide the minimum non-authoritative operational schema and retention with a database/privacy review. Freeze identifier hashing, encryption, deletion and support-export rules.
4. Add an architecture test that rejects any new RSVP response table/projector or direct mutation of guest invitation status.

Acceptance: reviewed design names all reused services and no implementation begins against guesses about AFP/billing/sender behaviour.

## WAI-02 — feature configuration and official provider boundary

1. Add false-default server configuration, typed validation and startup diagnostics that expose only configuration presence, never secret values.
2. Implement a narrow Cloud API client interface behind dependency injection; add a fake provider for tests. No unofficial SDK, web session or personal account code.
3. Add raw-body webhook verification route with strict content/body limits, timing-safe signature/verify-token checks, provider phone-number identity validation and redacted structured logs.
4. Add deployment templates/documentation for read-only file-mounted secrets, test environment and safe disabled behaviour.

Acceptance: disabled/missing/invalid configuration creates no provider request; valid simulated Meta verification and signed event reach the adapter boundary.

## WAI-03 — consented scoped binding and idempotent transport controls

0. Before any writer exists, require an explicitly approved bounded
   `OMNYID_WEDDING_RSVP_WHATSAPP_RETENTION_DAYS` value. It must be absent by
   default, represented only as a diagnostic presence bit, and cannot be
   backfilled from a provider or account default.
1. Add migrations for pending bindings, webhook receipts, outbox and usage counters as operational records only, with unique constraints, TTL cleanup and account/plan/workspace/invitation/person/event scope.
2. Add couple-authorised prepare/send/revoke/status commands through `resolve_wedding_scope`, existing invitation visibility and entitlement checks. Require explicit consent/version and a server-generated high-entropy binding nonce.
3. Encrypt delivery-needed E.164 data; HMAC-pepper provider identities; ensure identifiers/tokens/message bodies do not enter AFP, logs, metrics or normal UI.
4. Implement transactional dedupe, invitation locking, retry state and outbox pause/revoke. Keep provider acknowledgment separate from RSVP persistence.

Acceptance: only a reply from the exact bound identity can progress a single scoped invite; concurrent or duplicate deliveries cannot make a second domain write.

## WAI-04 — deterministic RSVP conversation and canonical append

1. Implement the bounded `YES`/`NO`/`MAYBE` plus confirmation state machine, with button/list and exact text fallbacks. Reject prose/media/reactions and never invoke a model.
2. Extend the existing response writer with typed WhatsApp provenance, provider-message fingerprint and binding reference. Preserve validation, current revision, lock, response/impact event shape, encryption restrictions and existing projections.
3. Send acknowledgement only through the idempotent outbox after the AFP transaction commits. Direct private/sensitive answers to protected web RSVP.
4. Treat stale/out-of-order changes as explicit review/current-revision conflicts; do not last-write-wins over web or manual changes.

Implementation note (2026-12-09): the canonical writer now has an internal-only
typed `Whatsapp` provenance variant. It carries a binding reference and a
one-way provider-message fingerprint only, keeps the existing per-invitation
lock/revision/setup/AFP-response/impact-receipt path, and refuses answers,
contact details and private envelopes. It exposes no callable adapter command
until WAI-03 can verify an active scoped binding under the approved retention
policy.

Acceptance: confirmed attendance produces exactly one canonical AFP response and the normal Guest/Home/Seating/Catering projections converge without a WhatsApp-specific count.

## WAI-05 — couple experience, monitoring and limits

1. Add RSVP/Guest Operations setup, preview, consent, quota/cost disclosure, send, stop/revoke and content-light delivery/status UI using existing design-system primitives and A2UI navigation only.
2. Add `rsvp_whatsapp` entitlement/usage resolution, configurable per-plan/per-number/daily limits, pre-send refusal and idempotent metering/reconciliation.
3. Add admin operational view/alerts for aggregate queue, provider, quota and failure states with privacy redaction. Add a documented flag-first rollback runbook.
4. Test 320px, 200% text, keyboard/screen-reader state announcements and unavailable/disabled explanations.

Acceptance: a couple can understand exactly what will be sent, stop it, and see an honest non-content delivery state; no workflow hides costs or implies a response was saved before it was appended.

## WAI-06 — adversarial tests and staged release

1. Add automated test matrix: bad HMAC, duplicate webhook, out-of-order events, binding/tenant confusion, capability and invitation abuse, concurrent amendments, persistence failure, provider failure/retry, quota exhaustion, consent withdrawal, expiry/revocation/lock, sensitive dietary/accessibility attempts and proof of no plaintext leakage.
2. Run disposable-Postgres integration tests against the fake provider and prove response/projection equivalence with browser/manual RSVP.
3. Deploy with both flags false. Run test-environment/synthetic-tenant webhook evidence, then an allowlisted internal receive-only review. Enable outbound only under a separate approval after template, cost, privacy and rollback evidence passes.
4. Build/release from a clean exact SHA and preserve pre-release config/image/queue rollback evidence. Verify production health and existing RSVP routes before and after.

Acceptance: evidence demonstrates idempotency, tenant isolation, canonical AFP persistence, data minimisation and safe rollback before any customer-facing enablement.

## Explicit non-goals for MVP

- AI-written messages or natural-language RSVP interpretation;
- free-form custom questions, dietary/allergy/accessibility/contact replies in WhatsApp;
- marketing, guest discovery, public phone lookup, household-wide inference or personal WhatsApp automation;
- a new RSVP database, guest store, response counter, public capability route or unreviewed provider fallback;
- enabling WhatsApp merely because code compiles.
