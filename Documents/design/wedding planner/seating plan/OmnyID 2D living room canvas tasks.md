# OmnyID 2D living room canvas tasks

Status: WED-435 implementation complete — private release not yet requested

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
- [x] Extend the canvas with staggered guest travel, bounded draft preview
  state, and Save/Discard lifecycle.
- [x] Draw generic violation overlays and capacity indicators from existing hard
  violations; add accessible descriptions.
- [x] Render alternative mini floor-plan thumbnails from each candidate result.
- [x] Add a manual-drag co-pilot message using the existing optimiser result,
  generic rule type and Undo/View-marker controls.
- [x] Add desktop, mobile and reduced-motion browser coverage for the room,
  draft preview/discard and rule connector states.
- [x] Commit the initial implementation and record its local build/test evidence.
- [x] Complete the scoped browser coverage and feature slices. Keep this private
  implementation off Oracle until a release is explicitly requested.
