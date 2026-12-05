# OmnyID 2D living room canvas tasks

Status: WED-435 in progress

Companion specification: `OmnyID 2D living room canvas spec.md`

Status key: `[x]` complete, `[~]` in progress, `[ ]` not started.

## Guardrails

- Reuse `optimizationPeople`, `optimizationTables`, canonical seating results
  and the existing constraint projection path.
- Never add an independent guest list, constraint evaluator, persistence route
  or autosave.
- Keep manual drag/drop and revision-protected Save as the authority.
- Do not expose private constraint notes in room overlays or thumbnails.

## Delivery

- [x] Define the 2D room contract, mapping of current sources, draft lifecycle,
  accessibility and acceptance scenarios.
- [x] Add pure helpers for mappable draft placements, table-capacity display and
  constraint overlay endpoints, with unit tests.
- [~] Extend the canvas with draft preview state, bounded animation and
  Save/Discard lifecycle.
- [x] Draw generic violation overlays and capacity indicators from existing hard
  violations; add accessible descriptions.
- [x] Render alternative mini floor-plan thumbnails from each candidate result.
- [ ] Add manual-drag co-pilot message using the same existing violation result.
- [x] Add desktop, mobile and reduced-motion browser coverage for the room,
  draft preview/discard and rule connector states.
- [x] Commit the initial implementation and record its local build/test evidence.
- [ ] Complete the remaining browser coverage and feature slices before any
  Oracle deployment.
