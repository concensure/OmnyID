# OmnyID 3D miniature reveal specification

Status: implementation complete — WED-436 (private release not yet requested)

Companion delivery plan: `OmnyID 3D miniature reveal tasks.md`

## Outcome

After a couple has composed a visible 2D room and has at least one table, they
can deliberately choose **Reveal in 3D**. The result is a short, private,
read-only miniature of the exact room currently in the canvas. It is a moment
of confirmation and delight, not a second seating editor or a different plan.

The canvas remains the source of editing truth. A reveal may show an unsaved
draft, but it must say so through the existing 2D Save state and must never
write, optimise, add tables, assign a person or send an AFP event.

## Reused authorities

| Need | Source | Reveal behaviour |
| --- | --- | --- |
| Room geometry | Current local `WeddingSeatingCanvasTable[]` | Project exactly the local table positions, shapes, rotations and chair count. |
| People and assignments | Current local assignments plus `optimizationPeople` | Put a minimal figure only at a uniquely resolved current chair. Unknown or duplicate placement stays omitted. |
| Reception areas | Current local floor features | Project only the current dance-floor/area geometry; no inferred venue feature is created. |
| Identity and rules | Existing projection and optimisation result | Show only aggregate counts. The reveal does not display relationship groups, constraint notes or a new rule evaluator. |
| Persistence | Existing 2D Save / revisioned AFP projection | There is no 3D write API or callback. Returning always restores the 2D editor. |

`buildWeddingSeating3DProjection` remains the narrow boundary. Its fingerprint
is calculated from the local canvas snapshot, and it keeps invalid,
duplicate or non-unique assignments in `unresolved` rather than inventing a
chair.

## Launch and motion

- The canvas shows **Reveal in 3D** whenever the private 3D capability is
  enabled (default enabled, with an explicit build-time false kill switch).
  A blank room keeps the control disabled and explains that a table is needed.
- Opening the view never starts motion. The primary action is **Reveal room**;
  that deliberate action plays the existing miniature animation. Reduced-motion
  users receive the completed static miniature immediately.
- The entry panel states its live summary: table count, placed guests, unseated
  guests and planned areas. These are presentational aggregates from the same
  projection, not a new guest store.
- The renderer remains lazy-loaded and only imports WebGL after explicit entry.
  Escape and **Back to seating plan** stop the effect and return focus to the
  launch control. A WebGL failure keeps the 2D room unaffected.

## Boundaries and acceptance

- The read-only miniature cannot trigger `onApply`, change `optimizationTables`
  or `optimizationPeople`, invoke the optimiser, or save a local draft.
- It stays private to the existing authenticated seating UI. No public route,
  sharing, invitations or contact data are added.
- Decorative constellations and floor ripples remain separately opt-in. The
  core miniature reveal is the only default effect.
- The accessible seating list remains available independently of WebGL and the
  control labels work at mobile widths.
