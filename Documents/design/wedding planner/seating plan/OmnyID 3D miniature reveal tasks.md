# OmnyID 3D miniature reveal tasks

Status: WED-436 in progress — private implementation only; no Oracle release requested

Companion specification: `OmnyID 3D miniature reveal spec.md`

Status key: `[x]` complete, `[~]` in progress, `[ ]` not started.

## Guardrails

- [x] Keep `buildWeddingSeating3DProjection` as the only 2D-to-3D boundary.
- [x] Do not create a second editor, guest store, optimiser path or persistence
  route.
- [x] Keep WebGL lazy, motion deliberate and the accessible list/fallback
  available.
- [x] Keep relationship labels, notes and public sharing out of the reveal.

## Delivery

- [~] Expose a disabled-until-room-ready **Reveal in 3D** entry point and make
  the private core capability default-on with an explicit kill switch.
- [ ] Add projection-derived aggregate readiness/copy state and render it in
  the 3D preview without a new source of truth.
- [ ] Make the primary action describe the miniature reveal and preserve
  reduced-motion, focus return and unavailable-WebGL behaviour.
- [ ] Add focused pure state and browser coverage; type-check and build from a
  clean commit.
- [ ] Update the task ledger, decision log and handoff, commit, and keep Oracle
  unchanged unless a release is explicitly requested.
