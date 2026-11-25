# OmnyID Wedding living seating decision engine tasks

Status: WED-414/WED-417/WED-418 released
Work items: WED-414, WED-417, WED-418
Owner: Codex
Depends on: WED-411, WED-412, WED-413

Status key: `[x]` complete, `[~]` in progress, `[ ]` not started, `[-]`
deferred.

## Working rules

- Extend the current account-scoped AFP guest, RSVP and seating projections.
- Do not create a second guest list, relationship store, seating plan or export truth.
- Treat supplied pain-point research as guidance, not verified product truth.
- Treat the Lovely Seating note as competitor-claim research, not an interface to
  copy or a reason to weaken OmnyID's capability-scoped guest privacy.
- Preserve manual placements. No suggestion writes without explicit approval.
- Keep sensitive guest facts and private relationship notes out of public links,
  outputs, logs, analytics and model prompts.
- Use the current expected-revision/idempotency save path for all seating mutations.
- Keep every new source file below 1,000 lines.

## Phase 0 — exact authority, research gap and replay baseline

- [x] Confirm the implementation starts from the exact released WED-413 descendant
  named in `.agent/TASKS.yaml`, not an older seating worktree.
- [x] Re-audit WED-411/412 assignments, stable seats, layout, room objects, revision
  conflict flow, partner scope and 3D read-only projection.
- [x] Reconcile the Lovely Seating research against current OmnyID behaviour and
  classify reuse, genuine gaps, privacy exclusions and later work.
- [x] Freeze the canonical guest/RSVP revisions consumed by Seating and identify
  existing ciphertext/minimised operational fields.
- [x] Add fictional replay fixtures covering accept, decline, plus-one, meal change,
  accessibility change, late response and partner edit.
- [x] Record current Oracle flag, static archive, backend image, Caddy and migration
  baseline before any rollout.

Acceptance: one diagram identifies the existing authoritative write/read paths and
all fixtures replay without a new store.

Current authority path:

```text
guest / encrypted RSVP AFP -> shared response projection --+
                                                        pure delta review
current seating AFP -> expected-revision seating API ------+
                    -> existing canvas / stable chairs / 3D read-only view
approved exact command -> same seating API -> next canonical seating revision
```

## Phase 1 — pure living-change projector

- [x] Add a pure projector that compares the latest accepted guest/RSVP revisions
  with one accepted seating revision.
- [x] Emit bounded typed changes for newly confirmed/unseated, cancellation/free
  chair, named plus-one context, meal count, accessibility conflict and post-lock
  response.
- [x] Add acknowledged/superseded state as AFP review evidence without copying the
  seating plan.
- [x] Deduplicate by input revision fingerprint and make replay deterministic.
- [x] Show a read-only **Seating changes** digest in the existing panel, with no
  automatic move.
- [x] Cover no-change, multiple edits, acknowledged/reversed input, stale response revision and exact replay
  in focused tests.

Acceptance: RSVP changes produce one explainable review and never modify an
assignment.

## Phase 2 — explicit constraints and placement intent

- [x] Add `wedding_seating_constraint.v1` parser, validator, AFP serializer and
  latest-state projector.
- [x] Add couple-authored sit-together, keep-apart, prefer-near, near-accessible-route,
  away-from-speakers and near-exit controls to the existing guest/table interaction.
- [x] Add required/preferred strength, private note, source, retire and restore.
- [x] Add backward-compatible assignment placement intent and preserve-placement
  fields; existing assignments load as manual.
- [x] Prevent inference of sensitive traits or relationships and keep private notes
  out of all non-couple projections.
- [x] Add keyboard/touch/mobile equivalents and material-change confirmation.

Acceptance: constraints round-trip through the same account ledger and do not alter
the current plan merely by being saved.

## Phase 3 — deterministic approval-gated suggestions

- [x] Build a deterministic constraint evaluator over current table capacity, stable
  seats, room objects and explicit constraints.
- [x] Score required violations before preferred fit; never label a plan valid when a
  required constraint is impossible or required room geometry is unknown.
- [x] Lock manual/preserved placements by default.
- [x] Generate a bounded proposed command list with exact reason, improvement and
  remaining trade-off per move.
- [x] Add Apply, Choose another seat and Keep current plan actions.
- [x] Route Apply through the existing seating projection API with expected revision,
  idempotency and conflict refresh.
- [x] Support explicit household multi-move with capacity preview; no silent eviction.
- [x] Add deterministic property tests for uniqueness, capacity, required constraints,
  manual locks and repeat runs.

Acceptance: suggestions can be rejected with zero mutation; approved commands yield
one new canonical seating revision.

## Phase 4 — mobile quick review

- [x] Make mobile open the bounded change digest before the full canvas when changes
  exist.
- [x] Provide one affected guest/table at a time with current placement, cause and one
  primary next action.
- [x] Keep full canvas, To seat list, chair drop, tap and keyboard paths available.
- [x] Add whole-household selection without turning the gesture into an implicit
  relationship fact.
- [x] Preserve unsaved local canvas edits if a new canonical revision arrives; show
  an explicit reconcile choice.
- [x] Verify at 320/375/390 px, 200% zoom, keyboard, semantic accessibility/Axe and reduced motion.

Acceptance: a couple can resolve three late RSVP changes on a phone without scanning
the whole room or losing a manual edit.

## Phase 5 — role-specific revision-bound outputs

- [x] Build pure couple, venue, caterer and print projections from one accepted
  seating revision.
- [x] Minimise each output: private relationship notes never leave the couple view;
  sensitive meal/accessibility details require explicit approved inclusion.
- [x] Put revision, generated time, unresolved-change status and source workspace on
  every packet.
- [x] Add preview/download receipts separately from sent/delivered evidence.
- [x] Reuse the existing browser CSV/download path. Do not add a seating-specific
  external-send path; any later send continues through the existing approval flow.
- [x] Add alphabetical table-finder and place-card projections from stable guest,
  table and chair assignments; keep them tied to the accepted source revision.
- [x] Add cross-output table/count agreement and stale-revision tests.
- [-] Public QR seat finder is deferred until a separate revocable per-guest
  capability and privacy review exist.

Acceptance: venue and caterer packets agree on counts while exposing only their
minimum necessary fields.

## Phase 6 — privacy, security and end-to-end evidence

- [x] Prove cross-account, cross-Wedding and cross-partner-scope reads/writes fail.
- [x] Inspect logs, URLs, analytics, exports and model inputs for names, private notes,
  ciphertext plaintext or protected tokens.
- [x] Run ledger replay from RSVP through digest, approved command, seating revision
  and outputs.
- [x] Run simultaneous-partner, stale-review, duplicate-command, capacity-shrink,
  malformed-constraint and deleted-guest adversarial cases.
- [x] Pass focused tests, TypeScript, line budgets, all Wedding/public suites,
  production build, Rust checks and disposable-Postgres tests.

Acceptance: evidence names one exact source SHA and proves no parallel store or
unapproved seating mutation.

## Phase 6A — bounded recovery and revision history

- [x] Add bounded local command history to the existing canvas for table/object add,
  final move, rotate, capacity and guest place/move/swap commands.
- [x] Provide keyboard and button Undo/Redo, coalesce drag movement, clear redo on a
  divergent edit and reset local history after canonical save/refresh.
- [x] Project accepted seating revision history from existing AFP messages with a
  privacy-safe change summary; do not create a history table.
- [x] Preview restore impact and restore by writing a new expected-revision,
  idempotent seating revision after confirmation.
- [x] Verify stale restore, partner edit, capacity reduction, stable-seat and 3D
  projection behaviour.

Acceptance: unsaved mistakes are reversible, accepted history is inspectable, and a
restore appends a new canonical revision without erasing any old revision.

## Lovely Seating gap disposition

- [x] WED-418 adds private calibrated venue-plan upload and real-world scale under a
  source/retention/accuracy contract. It does not claim surveyed or compliant output.
- [x] WED-417 adds optional snap/alignment and uncalibrated close-table planning aids
  on the existing canvas. Exact-SHA local, staging and Oracle evidence passed;
  the UI makes no regulatory, fire-safety, venue or accessibility compliance claim.
- [x] XLSX, PDF and DOCX enhance the existing reviewed import. Legacy DOC and scanned
  PDFs produce explicit warnings; none assign chairs directly.
- [x] The protected RSVP QR/link now projects the authorised household's exact seats.
  Public/fuzzy name lookup remains rejected rather than being treated as identity.
- [x] Existing partner membership/invitation lifecycle now supports explicit
  seating-editor and seating-viewer grants with server-enforced least privilege,
  revocation and no second collaborator model.

## Phase 7 — staged Oracle rollout

- [x] Build/package from a clean detached worktree of the frozen SHA.
- [x] Deploy the additive backend first while the old static Workspace remains live;
  this change has no migration or server-side feature flag.
- [x] Preserve prior backend/static/Caddy rollback artifacts and validate migrations,
  disk, Caddy and unrelated services.
- [x] Run an owner-only pilot with fictional guests and no external send.
- [x] Enable the bounded RSVP-delta digest, constraints and suggestions in the single
  build-time flag only after replay, mobile and privacy evidence passes; the prior
  Workspace archive remains the immediate off-switch.
- [x] Verify authenticated monitor, production health, current runtime SHA and zero
  regression in the WED-412 seating/3D paths.
- [x] Record exact release SHA, flags, rollback and known deferrals in
  `.agent/HANDOFF.md`.

Acceptance: turning the flag off restores the current seating experience without
rewriting AFP history or losing accepted assignments.

## Phase 8 — bounded WED-417 planning aids

- [x] Add a pure deterministic table-axis/grid snap helper without a new saved-plan
  authority.
- [x] Add optional visual alignment guides to the existing drag path.
- [x] Add an uncalibrated close-table footprint warning with explicit venue-check and
  non-compliance wording.
- [x] Preserve manual placement, stable-chair, Undo/Redo, save, revision and 3D
  behaviour.
- [x] Complete focused browser, full Wedding, exact-SHA and Oracle rollout evidence.

Acceptance: the aids reduce repetitive table placement work, can be disabled, save
only through the current seating revision, and never claim a real-world clearance.

## Phase 9 — WED-418 calibrated/private extensions

- [x] Add private PDF/image venue-plan upload through the existing file authority,
  with source digest, retention label and malware gate.
- [x] Require two explicit calibration points and a known distance before the scale
  can enter a canonical seating revision.
- [x] Derive deterministic centre-to-centre planning checks and label every value as
  an estimate; prohibit compliance and certification claims.
- [x] Route PDF/DOCX/XLSX text or rows into the current reviewed import/synthesis
  path; preserve unsupported sources with a warning and create no chair assignments.
- [x] Project exact current seats into the existing revocable household RSVP
  capability and protected QR; add no fuzzy/public guest-name endpoint.
- [x] Extend existing membership/invite/revoke tables and APIs with seating-editor
  and seating-viewer roles; reject these roles from general Wedding bootstrap.
- [x] Provide a bounded seating-only workspace: editor writes use the current
  expected-revision API, viewer is read-only, venue files remain owner-only.
- [x] Add focused parser, calibration, exact-person, role and scope regression tests.
- [x] Freeze one clean WED-418 SHA, build/stage from it, apply migration 0178, deploy
  to Oracle and record runtime/static/Caddy rollback plus production smoke evidence.

Acceptance: all five deferred workflows use existing authorities, disclose minimum
necessary data, and do not introduce public enumeration, compliance claims or a
parallel seating/guest/collaboration store.

## Phase 10 — WED-419 connected-plan hardening

- [x] Reuse `unassignedAttendingCount`, accepted seat count and table count from the
  current seating projection in the Wedding home consequence summary.
- [x] Keep zero guests distinct from a completed seating plan and direct first use
  to the canonical Guest view.
- [x] Keep pending RSVP replies distinct from confirmed unseated guests, so the UI
  does not imply that an unconfirmed guest already needs a chair.
- [x] Add no seating mutation, geometry state or alternative completion flag.

Acceptance: the home explains seating readiness from the same projection and every
change still occurs through the released revision-protected seating workflow.
