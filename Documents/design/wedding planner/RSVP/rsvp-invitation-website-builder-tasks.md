# RSVP invitation website builder tasks

Status: release verification in progress
Work item: WED-413  
Specification: `rsvp-invitation-website-builder-spec.md`  
Baseline: `358da80dad95966bfee0acc6b6806276d5e8d081`  
Extends: WED-303 and WED-386

Status key: `[x]` complete, `[~]` in progress, `[ ]` not started, `[-]` explicitly
deferred.

## Working rules

- Extend the current account-scoped AFP Wedding, guest, capability and response
  authorities. Do not introduce a second guest/RSVP store.
- Treat site draft, published site, share preparation, capability open, response and
  provider delivery as different evidence.
- Keep bearer tokens in URL fragments and out of logs, analytics and AFP content.
- Encrypt a complete response envelope in the guest browser. Keep the minimum
  operational index explicit, bounded and free of private text/contact plaintext.
- The public renderer owns the OmnyID Wedding footer outside editable blocks.
- Drag-and-drop always has Add/Remove/Move buttons and a keyboard equivalent.
- Core rendering, validation, encryption, projection and sharing make zero model
  calls.
- Each phase adds focused tests. No public activation precedes the exact-SHA,
  privacy, accessibility, key-recovery and rollback gates.
- Oracle is the release target. Do not push this project or task branch to GitHub.
- Apply `RSVP website style research.md` as audience/workflow evidence only: retain
  three starters, tune them to the soft-modern direction, and reuse Guest Operations
  for non-responders and multi-channel response provenance.

## Phase 0 — freeze current authority and dependency boundary

- [x] Audit the current RSVP setup, capability, public guest page, response writer,
  client encryption, edit-later and shared projection paths.
- [x] Confirm that FormKit Drag and Drop is not currently installed and that the
  invitation-site object/renderer does not already exist.
- [x] Record compatible-reference and no-code-reuse licence boundaries in the spec.
- [x] Reconcile the supplied style research into the three-template, mobile,
  logistics, hybrid-sharing and follow-up requirements without adding a parallel
  RSVP dashboard or autonomous messaging.
- [x] Produce an implementation threat model covering public IDs, fragment tokens,
  public assets, CSS/URL injection, share links, ciphertext and key recovery.
- [x] Freeze the minimum operational index needed by Home, Guests, meals, seating,
  reminders and final count; prohibit all other response plaintext.
- [x] Capture current Oracle flags/routes and a rollback baseline before code rollout.

Acceptance: implementation begins from named existing authorities, with no claim
that a referenced open-source project is already part of OmnyID.

## Phase 1 — canonical site schema, templates and projectors

Depends on: Phase 0

- [x] Add typed `wedding_rsvp_invitation_site.v1` draft/published/unpublished states,
  stable logical IDs, revisions, source references and publication receipts.
- [x] Add a pure parser/normaliser with strict block/text/URL/asset bounds and
  forward-safe handling of unknown types.
- [x] Add the seven block types: Hero, Details, Schedule, Map, RSVP, Photo and Text.
- [x] Add the Eucalyptus modern-classic-garden, Editorial modern-minimal and Intimate
  soft-romantic seed block lists and accessible bounded theme tokens.
- [x] Enforce one RSVP block while collection is enabled and an immutable renderer
  footer contract outside blocks.
- [x] Add canonical bindings and visible override/review state for date, time, venue,
  address, events and RSVP deadline.
- [x] Add deterministic draft, preview and sanitised-public projectors.
- [x] Add AFP serialization, references, fingerprints and revision conflict tests.

Acceptance: all three templates normalise into one schema; no template creates a new
guest, invitation, capability or response object.

## Phase 2 — recoverable couple key and complete encrypted envelope

Depends on: Phase 0, existing WED-303 encryption

- [x] Reconcile the browser-local RSVP X25519 key with the existing account E2EE key
  architecture; define wrapped backup, authorised partner access and recovery proof.
- [x] Preserve key IDs and old-key access across rotation without exposing an
  unwrapped private key to the server.
- [x] Block publication with a clear recovery action when the active key is not
  recoverable on another authorised device.
- [x] Extend the guest client to encrypt the complete versioned response envelope,
  including contact and controlled answers, before submission.
- [x] Restrict plaintext command fields to the frozen operational index and current
  capability/revision/idempotency proof.
- [x] Store ciphertext and indexes in the same append-only response AFP object; do
  not add an encrypted-response side table.
- [x] Add collection-notice copy that accurately distinguishes ciphertext from
  operational indexes.
- [x] Add loss, recovery, partner, rotation, old-ciphertext, malformed-envelope and
  no-WebCrypto tests.

Acceptance: a second authorised device can decrypt a test response after recovery;
the server, logs and public projections contain no private response plaintext.

## Phase 3 — authenticated site commands and public projection route

Depends on: Phase 1, Phase 2

- [x] Add account/Wedding-scoped get/save-draft/publish/unpublish routes with expected
  revision and idempotency.
- [x] Generate a random non-identifying public ID and retain it across publication
  revisions unless explicitly rotated.
- [x] Add one public read route returning only the active sanitised projection.
- [x] Return a constant-shape not-available result for invalid, archived or
  unpublished sites.
- [x] Add rate limits, body limits, CSP, `noindex`, cache/version headers and safe URL
  allowlists.
- [x] Add a bounded public-asset publication path that removes metadata and does not
  expose the account file library.
- [x] Add false-default site flag and pilot-owner allowlist to the Oracle profiles.
- [x] Add cross-account, cross-Wedding, stale-revision, replay, ID enumeration,
  unpublished and public-asset isolation tests.

Acceptance: the public route cannot read drafts, account files, guest identities,
capabilities, responses or private source facts.

## Phase 4 — Solid invitation-site editor

Depends on: Phase 1, Phase 3 draft routes

- [x] Add the builder to the existing Wedding RSVP/setup journey rather than a new
  top-level application.
- [x] Add template choice with responsive preview and truthful template-switch
  impact before applying it.
- [-] Keep the accessible palettes and first-party font pairs fixed to the three
  starters for this release; reject
  arbitrary CSS, remote fonts and contrast-breaking combinations.
- [x] Add inline content, alt text, binding/override and safe-link editing.
- [x] Add block Add, Duplicate, Remove, Move up and Move down commands through one
  pure block-list reducer.
- [-] Evaluate `@formkit/drag-and-drop`; native HTML drag plus the shared accessible
  Move commands met this bounded editor's needs, so no dependency was added.
- [x] Add keyboard-equivalent reorder controls and live status announcements.
- [x] Add account-scoped photo selection/publication with metadata removal,
  responsive preview and explicit decorative-alt choice.
- [-] Add unsaved/saved/conflict/publishing/published states and section-only refresh
  after save; session Undo is deferred because stale-revision refusal and reload are
  the safe collaboration recovery path in this first release.
- [x] Add Preview, Save draft, Publish and Unpublish as distinct actions.

Acceptance: every operation works without dragging; a saved draft rehydrates exactly
and a conflict never overwrites another partner's newer revision.

## Phase 5 — first-party vanilla guest renderer

Depends on: Phase 1, Phase 3

- [x] Add the small `/wedding/invite/<public-id>` shell and fixed block renderer
  registry with no raw HTML or arbitrary style execution.
- [x] Implement all three themes from the same public JSON schema.
- [x] Render bound public details, schedule and safe directions actions only
  when validated source facts exist.
- [x] Keep date, venue, dress/plus-one guidance, parking/transport, accommodation and
  concise FAQ content easy to find without adding a second logistics authority.
- [x] Provide a visible RSVP jump path that reaches the form within two taps on
  tested mobile layouts; do not require a guest account or mandatory phone field.
- [x] Open the existing RSVP experience from the RSVP block in one tap; do not fork
  its question, validation, review, receipt or edit-later logic.
- [x] Append the non-editable OmnyID Wedding logo/text/privacy footer after blocks.
- [x] Add generic-link state that exposes no guest and asks for a protected link to
  respond.
- [x] Add unavailable, offline/slow, unsupported-browser and retry states without
  leaking whether a Wedding or household exists.
- [x] Add immutable-footer, CSP, injection, first-party-network and no-tracker tests.

Acceptance: deleting or manipulating blocks cannot remove/cover the footer or bypass
the existing RSVP capability boundary.

## Phase 6 — seamless generic and personalised sharing

Depends on: Phase 3, Phase 5, existing capability service

- [x] Add one stable generic website URL per active site.
- [x] Compose household-personalised URLs using an optional non-secret `g` selector
  plus the existing fragment capability bearer.
- [x] Prove `g` alone grants nothing and changing/removing it cannot cross household
  scope.
- [x] Add Copy website, Copy protected link, native share, WhatsApp, SMS and email
  actions with exact recipient/link preview.
- [x] Add downloadable/printable QR output for the selected link, visibly label
  generic versus protected scope and keep bearer values out of filenames/telemetry.
- [x] Keep all actions prepare-only unless they enter an existing approved provider
  send flow.
- [x] Add clear expiry and revoke/regenerate controls around personalised links.
- [x] Record copy/prepared evidence separately from sent, delivered, opened and
  responded evidence.
- [x] Add URL encoding, platform fallback, token-redaction and clipboard-failure
  tests.

Acceptance: a couple can share a protected household invitation in two taps without
OmnyID claiming it was delivered or putting the bearer in an HTTP log.

## Phase 7 — response convergence and planner consequences

Depends on: Phase 2, Phase 5

- [x] Route website responses through the existing capability response command and
  impact receipt.
- [x] Make the shared response projector consume the new encrypted-envelope/index
  shape without changing legacy WED-303 responses.
- [x] Verify one accepted response updates Guest Operations, Home, per-event final
  count, meals, seating eligibility and reminder state exactly once.
- [x] Verify edit-later moves meal counts and retains attendance without duplication.
- [x] Keep encrypted dietary/accessibility/contact detail client-decryptable and out
  of content-light server projections.
- [x] Surface unknown, incomplete, stale and post-lock changes explicitly.
- [x] Preserve couple-manual and imported response provenance.
- [x] Reconcile website, couple-entered, imported and approved-provider channels by
  revision/provenance; surface conflicts instead of silently choosing a source.
- [x] Verify responded households leave and unanswered households remain in the
  existing approval-gated reminder candidate projection; add no site-only chase list.
- [x] Add projection-replay and cross-view agreement tests.

Acceptance: the couple never manually reconciles the invitation site with the
Wedding template because both read the same AFP response revision.

## Phase 8 — accessibility, privacy, performance and end-to-end evidence

Depends on: Phases 1–7

- [x] Test editor and public pages at 320/375/390/1280 px, 200% zoom, keyboard,
  screen reader names, forced colours and reduced motion.
- [x] Measure the first-screen-to-RSVP path at no more than two taps on each tested
  mobile theme, with one-handed target sizes and progressive questions.
- [x] Run Axe with no serious/critical findings across all three themes and RSVP
  answer/review/receipt/edit states.
- [x] Test slow/offline retry, interrupted publish, partial household response,
  concurrent edit, stale revision and key recovery.
- [x] Run disposable-Postgres cross-tenant, cross-Wedding, cross-household, expiry,
  revocation, replay, lock and idempotency scenarios.
- [x] Inspect logs, metrics, public JSON, referrers and error reports for tokens,
  identity, contact plaintext and private answers.
- [x] Prove the public page loads no third-party scripts, fonts, pixels or images.
- [x] Measure first useful content and interaction on a documented mid-tier phone and
  laptop with bounded images.
- [x] Run focused tests, TypeScript, line budgets, full Wedding/public suites, Rust
  checks and production build from an exact clean SHA.

Acceptance: machine evidence names the exact source SHA, device/browser, flags and
all privacy/accessibility/performance results.

## Phase 9 — staged Oracle rollout and rollback

Depends on: Phase 8

- [x] Build/package from a clean detached worktree of the frozen implementation SHA.
- [x] Keep `OMNYID_WEDDING_RSVP_SITE_ENABLED=false` in the first Oracle deployment.
- [x] Validate Caddy, migrations, disk capacity, runtime provenance and all existing
  RSVP/Wedding entry points.
- [x] Run the exact-candidate staging site lifecycle through authenticated scope,
  save, idempotent replay, reload, recovery-gated publish, public projection,
  unpublish and fail-closed reads; retain the existing WED-303 protected-household,
  encrypted submit, return-edit and convergence contracts and their focused proof.
- [x] Enable public site access only after key recovery, privacy and staging lifecycle
  evidence passes; production now uses the global flag with the owner allowlist empty.
- [x] Capture prior image/static/config/database rollback artifacts before promotion.
- [x] Promote the exact candidate to Oracle, then verify authenticated monitor,
  public renderer, capability isolation, asset hashes and restart counts.
- [x] Record rollback and hosted evidence in `.agent/HANDOFF.md` and a verification
  document. Do not upload the repository or branch to GitHub.

Acceptance: disabling the site flag removes public builder/site access without
losing drafts, capabilities or canonical RSVP responses; rollback restores the prior
runtime and static assets.

## Required acceptance matrix

| Scenario | Required result |
| --- | --- |
| Template and reorder | Same block order after save/reload; drag and keyboard agree |
| Footer tampering | Publication/rendering still includes accessible OmnyID footer |
| Generic link | Public details only; no names or RSVP authority |
| Personal link | Only capability-scoped household and event |
| RSVP plus meal | One ledger revision; all dependent projections agree |
| Private allergy/contact | Ciphertext only outside authorised client memory |
| Edit later | New revision; counts reconcile without duplicate attendance |
| Expired/revoked | Constant-shape unavailable state; no previous-answer disclosure |
| Partner conflict | Expected-revision refusal and recoverable merge/reload path |
| Canonical venue change | Bound block updates; custom override is flagged, not replaced |
| Key loss/rotation | Publication gate, recovery proof and old-ciphertext readability |
| Cross-tenant attack | No site, asset, guest, response or capability disclosure |
| Printed QR and protected share | Exact labelled destination; both converge through the existing capability and response ledger |
| Off-channel reply | Provenance retained; conflict reviewed; shared reminder/count projections reconcile without a second inbox |

## Explicitly deferred

- arbitrary code, HTML/CSS editor, plugins and theme marketplace;
- custom domains and source-code export;
- guestbook, comments, public gallery uploads and social profiles;
- music, autoplay, 3D envelope and cinematic effects;
- gifts, payments, registry and livestream integrations;
- public seating plan or guest-to-guest visibility;
- automatic provider sending, read pixels or autonomous reminders;
- multilingual AI generation;
- more than one active invitation website per Wedding plan.
