# OmnyID Wedding seat-level and 3D preview specification

## Outcome

Couples assign a guest to a real chair in the existing seating canvas, then may
open a private, read-only 3D projection of that same saved revision. Dropping a
name on a table chooses an available chair; dropping it on a chair chooses that
exact chair. The 3D preview never becomes another editor or another data store.

## Repository findings

| Concern | Current authority and finding |
| --- | --- |
| 2D editor | `WeddingSeatingCanvas.tsx` owns local preview interactions and submits through `onApply`. WED-411 added draggable names and persistent table geometry. |
| Geometry | `weddingSeatingCanvasLayoutState.ts` derives table shape, position, rotation and visual seat coordinates. Seat coordinates currently depend on occupied count and are not identities. |
| Assignment record | `WeddingSeatingOptimizationAssignment` in `weddingSeatingOptimizationState.ts` records person and table only. The AFP optimization message persists `assignments` and `table_layout`. |
| Protected write path | `WeddingSeatingPanel.tsx` sends through `weddingSeatingOptimizationResultToAfpSendInput`; `weddingSeatingProjectionApi.ts` and `wedding_seating_projection_routes.rs` enforce exact Wedding scope and revision conflicts. This remains the only save path. |
| Partner changes | A stale write raises `WeddingSeatingProjectionConflictError`; the current unsaved preview remains while canonical state refreshes. The 3D view must consume, never bypass, this lifecycle. |
| 3D capability | `three` 0.181.2 is already a production dependency, but the only apparent 3D surface is a `NoteView.tsx` placeholder. There is no reusable WebGL renderer, camera controller, model loader or animation lifecycle. |
| Groups and dance floor | Guest nodes already expose explicit `socialGroups`, household and family data, but no dance-floor geometry exists in the seating layout. P1 must not invent it. |

## Seat identity contract

- A seat ID is stable within a table: `<table-id>:seat:<one-based ordinal>`.
- `WeddingSeatingOptimizationAssignment.seatId` is optional for backward
  compatibility. Missing, invalid, duplicate and out-of-range seat links are
  visibly unresolved; they are never converted into confirmed chairs merely by
  opening the plan or preview.
- Table capacity defines its seats. Translation and rotation change transforms,
  not seat IDs. A capacity reduction is blocked while it would remove an occupied
  seat.
- A drop on a table assigns each dragged guest to one randomly selected available
  chair. Random choice affects only free chairs and is recorded as the resulting
  stable seat ID, so reopening is deterministic.
- A drop on an empty chair targets that chair. Moving an already seated guest to an
  occupied chair swaps the two guests only when the dragged guest has a valid source
  chair; an unseated or unresolved guest cannot silently evict somebody.
- One person may have at most one assignment and one chair may have at most one
  person. Malformed saved records are shown as unresolved and are excluded from 3D.
- Tap and keyboard users select a name and activate either a table (automatic free
  chair) or a chair (exact chair) through the same command functions.

## 3D P0 architecture

1. Build a pure `weddingSeating3DProjectionState` from the exact current
   `assignments` and `tableLayout`. It emits only valid tables, seats and permitted
   guest labels plus an unresolved summary. It has no save callback.
2. Gate the entry with `VITE_WEDDING_3D_PREVIEW_ENABLED`, default false. Import the
   preview component and `three` only after the user requests it.
3. `WeddingSeating3DPreview` is a read-only sibling mode of the existing canvas.
   It provides Back to seating plan, Effects, Names, Motion, fixed camera, Stop,
   Replay and Reset camera controls. Escape closes or stops and returns focus.
4. The first renderer spike uses local primitives only: shared table/chair geometry
   and a neutral seated figure assembled from primitive geometry. No remote model,
   texture, guest likeness, external request or new dependency is permitted.
5. The Miniature Reveal is the only P0 effect. Reduced motion shows the final static
   room. The renderer is disposed on exit or context loss; failure leaves the 2D
   editor usable with a plain explanation.
6. A projection is tied to one seating fingerprint/revision. A changed projection
   cancels the effect, rebuilds from current state and announces the refresh. It
   never writes the snapshot back.

## Privacy and accessibility

- The existing authenticated Wedding workspace and canonical owner/partner scope are
  the authorisation boundary. Nothing is public or encoded in URLs.
- 3D receives guest ID, permitted display name, table ID/label and seat ID only. It
  excludes contact, dietary, accessibility, conflict and private relationship data.
- Every selectable scene item has an equivalent DOM list/control. Names can be
  hidden. Colour is supplementary. Keyboard, touch, fixed-camera and reduced-motion
  paths are required before flag activation.
- No effect analytics are added in P0. If later approved, only coarse effect and
  performance state may be recorded.

## Performance and assets

- Reuse the installed MIT-licensed `three` package; add no renderer dependency.
- Primitive geometry and project colours avoid an asset-licence dependency in P0.
- Load on request, cap device pixel ratio, share geometry/materials, avoid background
  animation and dispose renderer, geometry, materials and listeners on exit.
- Verification fixtures: roughly 40 and 120 fictional guests. Target a repeat-open
  interactive preview within three seconds and approximately 30 fps for the 40-guest
  phone fixture. Record measured hardware/browser/network before enabling the flag.

## Acceptance boundaries

- Chair and table drops, chair swaps, legacy unresolved assignments, duplicate-seat
  rejection, capacity changes, rename/move/rotate stability and AFP round-trip have
  pure tests.
- Preview projection rejects deleted/out-of-range seats and duplicates; a guest is
  emitted at most once and table transforms are preserved.
- Opening, playing, stopping, switching, escaping and leaving make no AFP/API call.
- Context loss, unsupported WebGL and interrupted loading recover to working 2D.
- P1 constellations and dance-floor ripple cannot block P0 release and remain
  individually disableable. Dance-floor ripple stays unavailable until real geometry
  exists in the canonical layout.

## Rollback

The first release is optional assignment fields plus default-off frontend code. Older
clients ignore `seatId`; disabling the flag removes the preview entry. No migration,
new backend, destructive rewrite or data rollback is required.

## Implemented release shape

- P0 is implemented as a lazy `WeddingSeating3DPreview` chunk plus a separately lazy
  Three.js chunk. The current unsaved canvas state is projected directly; the preview
  has no save function, API import, analytics call or external asset request.
- Miniature Reveal is explicit-play only. Stop, Replay, fixed overhead/diorama,
  Reset, names, motion and off-by-default loop controls are present. Device reduced
  motion starts at the final static scene.
- The equivalent DOM list supplies keyboard selection and optional names. Canvas
  pointer/touch selection exposes only permitted guest/table/floor labels.
- Guest Constellations stores only opaque guest-to-guest edges derived from explicit
  saved group overlap; it never exposes group labels. Dance Floor Ripple is available
  only after the couple creates canonical dance-floor geometry in 2D.
- P1 effects have their own false-default flags:
  `VITE_WEDDING_3D_CONSTELLATIONS_ENABLED` and
  `VITE_WEDDING_3D_RIPPLE_ENABLED`. The P0 entry uses
  `VITE_WEDDING_3D_PREVIEW_ENABLED` and all three remain fail-closed by default.
