# OmnyID Wedding living seating decision engine tasks

Status: ready for implementation  
Work item: WED-414  
Suggested owner: Terra  
Depends on: WED-411, WED-412, WED-413

Status key: `[x]` complete, `[~]` in progress, `[ ]` not started, `[-]`
deferred.

## Working rules

- Extend the current account-scoped AFP guest, RSVP and seating projections.
- Do not create a second guest list, relationship store, seating plan or export truth.
- Treat supplied pain-point research as guidance, not verified product truth.
- Preserve manual placements. No suggestion writes without explicit approval.
- Keep sensitive guest facts and private relationship notes out of public links,
  outputs, logs, analytics and model prompts.
- Use the current expected-revision/idempotency save path for all seating mutations.
- Keep every new source file below 1,000 lines.

## Phase 0 — exact authority and replay baseline

- [ ] Confirm the implementation starts from the exact released WED-413 descendant
  named in `.agent/TASKS.yaml`, not an older seating worktree.
- [ ] Re-audit WED-411/412 assignments, stable seats, layout, room objects, revision
  conflict flow, partner scope and 3D read-only projection.
- [ ] Freeze the canonical guest/RSVP revisions consumed by Seating and identify
  existing ciphertext/minimised operational fields.
- [ ] Add fictional replay fixtures covering accept, decline, plus-one, meal change,
  accessibility change, late response and partner edit.
- [ ] Record current Oracle flag, static archive, backend image, Caddy and migration
  baseline before any rollout.

Acceptance: one diagram identifies the existing authoritative write/read paths and
all fixtures replay without a new store.

## Phase 1 — pure living-change projector

- [ ] Add a pure projector that compares the latest accepted guest/RSVP revisions
  with one accepted seating revision.
- [ ] Emit bounded typed changes for newly confirmed/unseated, cancellation/free
  chair, named plus-one context, meal count, accessibility conflict and post-lock
  response.
- [ ] Add acknowledged/superseded state as AFP review evidence without copying the
  seating plan.
- [ ] Deduplicate by input revision fingerprint and make replay deterministic.
- [ ] Show a read-only **Seating changes** digest in the existing panel, with no
  automatic move.
- [ ] Cover no-change, multiple edits, reversed edit, stale response and exact replay
  in focused tests.

Acceptance: RSVP changes produce one explainable review and never modify an
assignment.

## Phase 2 — explicit constraints and placement intent

- [ ] Add `wedding_seating_constraint.v1` parser, validator, AFP serializer and
  latest-state projector.
- [ ] Add couple-authored sit-together, keep-apart, prefer-near, near-accessible-route,
  away-from-speakers and near-exit controls to the existing guest/table interaction.
- [ ] Add required/preferred strength, private note, source, retire and restore.
- [ ] Add backward-compatible assignment placement intent and preserve-placement
  fields; existing assignments load as manual.
- [ ] Prevent inference of sensitive traits or relationships and keep private notes
  out of all non-couple projections.
- [ ] Add keyboard/touch/mobile equivalents and material-change confirmation.

Acceptance: constraints round-trip through the same account ledger and do not alter
the current plan merely by being saved.

## Phase 3 — deterministic approval-gated suggestions

- [ ] Build a deterministic constraint evaluator over current table capacity, stable
  seats, room objects and explicit constraints.
- [ ] Score required violations before preferred fit; never label a plan valid when a
  required constraint is impossible or required room geometry is unknown.
- [ ] Lock manual/preserved placements by default.
- [ ] Generate a bounded proposed command list with exact reason, improvement and
  remaining trade-off per move.
- [ ] Add Apply, Choose another seat and Keep current plan actions.
- [ ] Route Apply through the existing seating projection API with expected revision,
  idempotency and conflict refresh.
- [ ] Support explicit household multi-move with capacity preview; no silent eviction.
- [ ] Add deterministic property tests for uniqueness, capacity, required constraints,
  manual locks and repeat runs.

Acceptance: suggestions can be rejected with zero mutation; approved commands yield
one new canonical seating revision.

## Phase 4 — mobile quick review

- [ ] Make mobile open the bounded change digest before the full canvas when changes
  exist.
- [ ] Provide one affected guest/table at a time with current placement, cause and one
  primary next action.
- [ ] Keep full canvas, To seat list, chair drop, tap and keyboard paths available.
- [ ] Add whole-household selection without turning the gesture into an implicit
  relationship fact.
- [ ] Preserve unsaved local canvas edits if a new canonical revision arrives; show
  an explicit reconcile choice.
- [ ] Verify at 320/375/390 px, 200% zoom, keyboard, screen reader and reduced motion.

Acceptance: a couple can resolve three late RSVP changes on a phone without scanning
the whole room or losing a manual edit.

## Phase 5 — role-specific revision-bound outputs

- [ ] Build pure couple, venue, caterer and print projections from one accepted
  seating revision.
- [ ] Minimise each output: private relationship notes never leave the couple view;
  sensitive meal/accessibility details require explicit approved inclusion.
- [ ] Put revision, generated time, unresolved-change status and source workspace on
  every packet.
- [ ] Add preview/download receipts separately from sent/delivered evidence.
- [ ] Reuse existing PDF/CSV/download infrastructure and external-send approvals.
- [ ] Add cross-output table/count agreement and stale-revision tests.
- [-] Public QR seat finder is deferred until a separate revocable per-guest
  capability and privacy review exist.

Acceptance: venue and caterer packets agree on counts while exposing only their
minimum necessary fields.

## Phase 6 — privacy, security and end-to-end evidence

- [ ] Prove cross-account, cross-Wedding and cross-partner-scope reads/writes fail.
- [ ] Inspect logs, URLs, analytics, exports and model inputs for names, private notes,
  ciphertext plaintext or protected tokens.
- [ ] Run ledger replay from RSVP through digest, approved command, seating revision
  and outputs.
- [ ] Run simultaneous-partner, stale-review, duplicate-command, capacity-shrink,
  malformed-constraint and deleted-guest adversarial cases.
- [ ] Pass focused tests, TypeScript, line budgets, all Wedding/public suites,
  production build, Rust checks and disposable-Postgres tests.

Acceptance: evidence names one exact source SHA and proves no parallel store or
unapproved seating mutation.

## Phase 7 — staged Oracle rollout

- [ ] Build/package from a clean detached worktree of the frozen SHA.
- [ ] Deploy schema/code with `VITE_WEDDING_LIVING_SEATING_ENABLED=false`.
- [ ] Preserve prior backend/static/Caddy rollback artifacts and validate migrations,
  disk, Caddy and unrelated services.
- [ ] Run an owner-only pilot with fictional guests and no external send.
- [ ] Enable the bounded RSVP-delta digest first; activate constraints and suggestions
  only after replay, mobile and privacy evidence passes.
- [ ] Verify authenticated monitor, production health, current runtime SHA and zero
  regression in the WED-412 seating/3D paths.
- [ ] Record exact release SHA, flags, rollback and known deferrals in
  `.agent/HANDOFF.md`.

Acceptance: turning the flag off restores the current seating experience without
rewriting AFP history or losing accepted assignments.
