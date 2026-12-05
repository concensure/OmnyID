# OmnyID 2D living room canvas specification

Status: proposed — WED-435

Companion delivery plan: `OmnyID 2D living room canvas tasks.md`

## Outcome

The Seating canvas should make a couple feel the plan become real before they
need a 3D miniature. It begins as the intentional blank room delivered in
WED-434. As they add tables, a readable two-dimensional room appears: table
shapes, chair dots, a calm unplaced-guest tray and concise guest detail on
hover, focus or tap. Running **Draft seating plan** visibly moves the proposed
guests into the room. The animation is review, not a hidden save: it ends in an
unsaved draft state with Save remaining the only canonical-write action.

The first release is deliberately 2D. It supplies the high-value visual and
editing feedback required before a later, read-only 3D reveal. It does not add a
second guest list, a second optimisation authority, autosave, a public guest
lookup, venue-compliance claims or a new server route.

## Existing authorities reused unchanged

| Need | Existing source | Canvas use |
| --- | --- | --- |
| Guests, labels, household/RSVP context | `seatingPlan.optimizationPeople` | Draw chair occupant labels and the unplaced tray; hover/focus/tap summary comes from the same person node. |
| Available/saved table data | `seatingPlan.optimizationTables` and accepted `tableLayout` | Preserve user-created geometry; use optimiser table candidates only to preview a proposed draft, never to silently create a saved room. |
| Suggested placement and rule outcomes | `WeddingSeatingOptimizationResult` | Compare its assignments, `hardViolations`, `softSignals` and explanation labels against the local canvas. |
| Constraints | Existing `seatingConstraints` and optimiser’s deterministic constraint path | The canvas consumes the already-evaluated violations. It must not infer relationships or recreate constraint evaluation from names. |
| Persistence | Existing revisioned AFP seating projection/API | **Save visual seating plan** remains the only accepted write. A draft animation modifies local canvas state only. |

The canvas receives `optimizationPeople` and `optimizationTables` from
`WeddingSeatingPanel`, as it does today. The panel already derives proposals
using `buildWeddingSeatingOptimizationResult` and the private constraints path.
WED-435 adds display and interaction state around that result; it does not move
that derivation into the canvas.

## 1. Visual room baseline

The existing 960 × 620 logical room remains the authoritative editing surface.

- Round tables render as a circular body with one chair dot per capacity slot.
  Square, rectangle, head and sweetheart bodies retain their existing dimensions
  and rotation controls.
- An occupied chair shows a compact first-name/short-label chip at normal zoom;
  full guest context appears only on hover, keyboard focus or tap in the existing
  private detail card. Empty seats remain numbered dots, so the room is legible
  before it is filled.
- The **Unseated** tray shows every `optimizationPeople` entry without a locally
  assigned chair, preserves selection/drag/tap placement, and shows a count.
  It is a tray, not a second source of guests.
- Tables show `occupied / capacity`. A table is visually over capacity only when
  its own local assignment count exceeds capacity; this is a warning, not a
  claim about venue capacity.
- Existing keyboard drag alternatives, touch targets, Undo/Redo, blank-room
  overlay, room plan and Save controls remain usable. `prefers-reduced-motion`
  skips travel animation while still showing the final review state.

## 2. Draft seating-plan animation

### Trigger and preconditions

The existing **Draft seating plan** action produces a deterministic
`WeddingSeatingOptimizationResult`. When the candidate has no hard violations,
the canvas receives it as `draftResult` and offers **Preview placement** (or
starts preview when the user chose Draft from the same panel). A hard-violation
candidate never animates as a valid plan; it focuses the existing rule-review
summary instead.

Draft animation requires at least one canvas table. If the room is blank, the
action explains that the couple should add/position tables first. The optimiser
may still be used for its textual counts, but it does not write inferred tables
to a deliberately empty room.

### Motion

1. Snapshot the local editable table layout and assignments for cancel/Undo.
2. Map each proposed `seatId` onto the existing local table/chair. If a proposal
   refers to a missing table or no free chair, leave that guest in the tray and
   report the unmatched count; never fabricate a table.
3. Render each matching guest as a lightweight “travelling” chip from its tray
   position to its chair. Start in 45 ms staggered batches, cap total duration at
   900 ms, and use an ease-out transform/opacity transition. Movement is visual
   only; no server event is sent during travel.
4. At completion, atomically replace local draft assignments with the mapped
   proposed assignments and set state to **Draft preview — unsaved**. Save,
   Undo, manual drag and **Discard draft** are then available.
5. Discard restores the snapshot. Save uses the existing `onApply` path and its
   expected revision/idempotency protection. A remote refresh or revision
   conflict cancels the local preview and reloads canonical state.

The animation is intentionally CSS/DOM rather than canvas/WebGL: semantic chair
buttons remain keyboard and screen-reader accessible, and the existing manual
editing model remains intact.

## 3. Rule feedback on the room

Rule feedback uses only `draftResult.hardViolations` / the accepted result’s
`hardViolations`; it never exposes private constraint notes.

- `conflict_same_table` and `required_together_separate` with two people draw a
  red dotted SVG line between their resolved chair centres, with an accessible
  description naming the generic violation label.
- `table_capacity` gives the table body an amber/red pulse and an always-visible
  `N over` badge. The result has already been evaluated by the optimiser; the
  canvas does not attempt a second rule engine.
- A violation with only a person or only a table uses a local halo/badge and the
  existing private rule-review list for explanation.
- Soft signals can add a muted blue/green indicator only on selected or hovered
  guests; they must never resemble an error.

Manual placement remains possible. Dropping into a conflict keeps the guest at
the selected chair, announces the relevant existing violation and provides
**Undo** / **View rule**. It never silently moves another person or writes a
constraint decision.

## 4. Alternative comparison thumbnails

Each existing alternative displays a miniature, non-interactive floor-plan
thumbnail generated from that alternative’s own `tableLayout` and assignments.
It uses generic initials/seat occupancy marks at small sizes and does not expose
private relationship notes. Selecting an alternative previews it locally; it
does not save until the couple chooses Save.

The thumbnail renderer is a pure function shared with tests. It accepts tables,
assignments and capacities; it has no API access and no mutation authority.

## 5. Interaction and state model

`WeddingSeatingCanvas` owns only ephemeral presentation state:

```text
canonical accepted result -> local canvas snapshot
optimiser result -> draft candidate -> animated local draft -> Save/discard
manual edit -> local canvas + bounded Undo history -> Save
```

New internal state is bounded:

- `draftResult`: candidate result or null;
- `draftStatus`: idle, animating, previewing or cancelled;
- `draftSnapshot`: one pre-preview local snapshot;
- `activeViolation`: optional selected violation id.

No presentation state goes into AFP until Save. A successful Save clears draft
state and the undo redo branch exactly as the current canvas does.

## Accessibility and performance

- Each chair remains a labelled button. A guest’s full name and table/chair are
  available through `aria-label`; animation is supplemental.
- Screen readers receive one polite summary, e.g. “Draft preview placed 42
  guests; 3 remain unseated; not saved.” Individual travel events are not read.
- Use `prefers-reduced-motion: reduce` to apply the preview without travel.
- Avoid per-frame reactive writes for every chair. Compute a bounded mapping,
  set final assignments once, and let CSS handle transforms.
- The main room remains usable on mobile; the tray and draft controls stack
  below the room rather than covering it.

## Rollout sequence

1. Ship the visual baseline and pure placement/violation display helpers behind
   the existing private Seating experience.
2. Add animated preview and discard/save lifecycle with focused browser tests.
3. Replace textual alternative rows with thumbnails.
4. Add manual-drop co-pilot messaging.
5. Only after 1–4 are stable, revisit the existing read-only 3D miniature.

## Acceptance checks

1. A newly blank plan remains blank until the user adds tables.
2. With round tables and unseated guests, chair dots and tray counts reconcile to
   `optimizationPeople` exactly.
3. Drafting moves only mappable guests to existing chairs, shows an unsaved
   review state, and creates no network write before Save.
4. Discard restores the exact pre-preview layout; Undo restores the prior manual
   placement after an edit.
5. A required keep-apart failure renders a visible dotted connector or a local
   badge and its existing generic explanation, without private notes.
6. Over-capacity tables glow/badge locally and remain editable.
7. Alternative thumbnails represent their own layout and selection does not save.
8. Keyboard, touch and reduced-motion paths remain complete.
