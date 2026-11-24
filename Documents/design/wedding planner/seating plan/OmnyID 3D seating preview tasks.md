# OmnyID Wedding seat-level and 3D preview tasks

Status key: `[x]` complete, `[~]` in progress, `[ ]` not started, `[-]` deferred.

## Phase 0 — audit and contracts

- [x] Audit the active WED-411 seating canvas, geometry, AFP serialization,
  revision-protected write path, partner conflict handling and tests.
- [x] Confirm `three` exists but no functional reusable renderer/camera lifecycle does.
- [x] Confirm assignments are table-level, dance-floor geometry is absent and explicit
  guest group fields already exist.
- [x] Write the repository-specific spec, privacy boundary, flag, dependency and
  rollback plan without claiming the proposed effects already exist.

## Phase 1 — stable chairs and exact placement

- [x] Add optional backward-compatible `seatId` to the canonical assignment record,
  AFP content, typed references and fingerprint.
- [x] Derive stable chair IDs and chair transforms from table capacity, shape and
  rotation; keep IDs stable when the table moves, rotates or is renamed.
- [x] Render empty and occupied chairs in the existing OmnyID canvas.
- [x] Drop a name on a table to choose a random available chair and persist that seat.
- [x] Drop or keyboard-place a name on a particular chair; support chair-to-chair and
  cross-table moves plus an explicit occupied-chair swap rule.
- [x] Keep legacy table-only, invalid and duplicate assignments visibly unresolved
  until corrected; never invent confirmed seat coordinates.
- [x] Block capacity reduction that would remove an occupied stable seat and explain
  the reason.
- [x] Cover random table placement, exact chair placement, swaps, full tables,
  multi-drag, legacy records, duplicate links and persistence with focused tests.

## Phase 2 — read-only projection and entry

- [x] Add pure `weddingSeating3DProjectionState` that emits only valid unique
  table-seat-guest links and reports unresolved data.
- [x] Add default-off `VITE_WEDDING_3D_PREVIEW_ENABLED` wiring to build/Oracle profiles
  and a tested flag parser.
- [x] Add lazy **3D preview** entry, **Back to seating plan**, collapsed mobile Effects
  tray, Names and Motion toggles, fixed camera, Reset and an equivalent DOM list.
- [x] Ensure preview code receives no save function and opening/closing produces no
  AFP, API, analytics or downstream event.

## Phase 3 — one-table renderer spike

- [x] Dynamically import existing `three` only after entry and render one authorised
  occupied table using local primitive table, chair and neutral seated-person geometry.
- [x] Apply table translation/rotation and chair transforms from the pure projection;
  select a figure/table into a permitted DOM detail panel.
- [x] Add 2D escape, unsupported-WebGL and context-loss recovery, disposal and focus
  restoration. Record bundle and load impact before expanding the renderer.
- [x] Add deterministic fictional 40- and 120-guest fixtures without real guest data.

## Phase 4 — P0 Miniature Reveal

- [x] Implement overhead-to-diorama, seat/chair/figure reveal, linen and local light
  wave with no sound dependency, autoplay or continuous background animation.
- [x] Add Play, Stop, Replay, Reset and optional off-by-default loop with one active
  effect and complete cancellation/cleanup.
- [x] Substitute a static final state for reduced motion and test motion-off from first
  render.
- [x] Cancel and rebuild on a newer authorised seating revision without writing back
  or locking partner edits.

## Phase 5 — P1 effects, independently gated

- [x] Add Guest Constellations using only existing explicit group/table evidence,
  pointer/touch/keyboard name selection and a no-shared-group state.
- [x] Extend the canonical 2D layout with explicit user-created dance-floor geometry
  before adding Dance Floor Ripple; do not silently create a floor.
- [x] Add Ripple with fixed-camera/reduced-motion alternatives and full cleanup.

## Phase 6 — verification and release

- [x] Pass focused seat/projection/lifecycle tests, TypeScript, line budgets, full
  Wedding/public suites and production build from an exact clean SHA.
- [x] Test keyboard, touch, screen-reader naming, narrow mobile, reduced motion,
  renderer absence, interrupted load and context loss while 2D remains functional.
- [x] Measure repeat-open time and frame rate for fictional 40/120 guest fixtures on
  agreed mid-tier phone and laptop; document actual device, browser and trade-offs.
- [x] Keep the preview flag false until P0 evidence is accepted. Release P0 only with
  a rollback archive and hosted proof when separately requested; keep both optional
  P1 effects false until their own rollout decision.

## Explicitly out of scope

- A second seating editor or write path.
- Real-person likenesses, avatar uploads, inferred traits or relationship creation.
- Photorealism, cloth/physics simulation, venue/acoustic accuracy, public sharing,
  OBS integration, recording automation or video export.
