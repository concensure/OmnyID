# Lovely Seating Research

<https://www.lovelyseating.com/>

## Core Capabilities & Features

### Guest List & Data Management

- Add guests individually or import via CSV, pasted rows, or wedding website exports (such as The
  Knot, Zola, and Joy).
- **AI List Import:** Parses unstructured lists from Excel, Word, or PDF files to sort out
  households, groups, and plus-ones.
- Tracks RSVP status (Attending, Maybe, Awaiting, Declined), meal choices, dietary notes, age tiers
  (adult, child, infant), sides/groups, households, and accessibility needs, with search, filtering,
  bulk edits, and caterer meal/age summaries. (Note: Lovely Seating does not host guest RSVP forms
  itself.)

### 2D Scale Floor Plan & Layout Editor

- Set real room dimensions in meters or feet, or upload a venue plan (PDF or image) and calibrate
  scale from a wall measurement.
- Supports round, oval, square, rectangle, banquet, sweetheart, and head tables, as well as ceremony
  rows/aisles and room objects (dance floor, stage, bar, photo booth, DJ).
- Includes snap-alignment guides, walkway/capacity warnings, layout locking, and one-click
  auto-arrangement patterns (Head table on top, Head table centered, Even grid, Spaced rows).

### Relationship-Aware Auto-Seat

- Assigns unseated guests (Attending or Maybe, with an option to include unreplied guests) while
  respecting households, hard must-sit rules, soft would-like-to-sit preferences, keep-apart rules,
  and tagged seating/accessibility needs (e.g., wheelchair space, near exit, away from speakers).
- Preserves manual placements and locked seats, explains how tables were filled, and supports
  one-click Undo Auto-Seat.
- Supports both table-level and chair-level assignment (dragging onto specific seats or swapping
  guests).

### Print-Ready Exports & Place Cards

- Generates floor-plan charts, alphabetical (A–Z) guest finders, table lists/numbers, welcome signs,
  caterer meal directories, and place/escort cards from the live seating plan (from A4 up to
  30 × 40 in posters as PDF or image).
- Place cards pull names, tables, optional couple initials, and optional meal lines directly from
  the seating plan with cut guides and automatic updates when a guest moves.

### Find Your Seat (QR Guest Page)

- Publishes a hosted mobile-friendly guest page with a QR code and custom link (or embed code for
  platforms like Squarespace, Wix, or WordPress).
- Guests type their name (with typo, accent, nickname, and partner-surname forgiveness) to view
  their table on a highlighted room map, plus optional seat, meal, tablemates' first names,
  schedule, and menu info.
- Updates automatically as seating changes are saved, and guest search/name listings automatically
  wind down after the wedding date.

### Collaboration, History & Mobile Browser Access

- Works in desktop and mobile browsers without a native app download.
- Offers autosave, undo/redo, version history/restore, backup downloads, and role-based invites
  (Editor and Viewer) for partners, planners, family, or vendors.

## Lovely's Claims Against What OmnyID Has

| Lovely claim | OmnyID canvas | Verdict |
|---|---|---|
| Must / would like / keep-apart rules | Required or preferred rules for sit together, keep apart, prefer near, near an accessible route, away from speakers, near an exit and social-group together. Rules are set in a form or by typing an instruction. Hard checks cover capacity, same-table conflicts, accessibility and children without a guardian. | Ahead |
| Re-run fills open seats, seated guests stay | Placements can be marked preserved. Changes arrive as single suggested moves with Apply, Choose another seat and Keep current. | Ahead (reviewable) |
| Lock individual guests | Only tables can be locked, and only for the session. | Gap |
| One-click undo | 50-step undo and redo, plus saved revisions, hidden drafts and a change review. | Parity+ |
| Floor plan at real size in m/ft | Positions are percentages on a fixed 960×620 canvas. You can upload a venue plan, calibrate it with two points and a known distance, and get measured table-to-table checks. Table bodies are fixed pixel sizes. | Partial |
| Round, banquet, head and sweetheart tables, dance floor, bar, stage | Round, square, rectangle, head and sweetheart tables, with 1–40 chairs, duplicate and lock. Eleven area types (DJ, buffet, cake, gifts, photo booth, lounge and entrance among them). Snap and align, spacing aids and chair-by-chair seating. | Ahead |
| Guest records with meals, dietary and access needs | Same fields, plus languages, guardians and age band. Caterer counts per table and meal. | Parity |
| Printables: A–Z finder, table cards, place cards, welcome sign, 12 themes | Four CSVs only: finder, place cards, caterer counts, venue layout. | Big gap |
| Find-your-seat page and QR | None. QR code generation exists only in the RSVP publishing panel. | Big gap |
| Guided Joy CSV import with dedupe | No import path I could find for seating. Guests come from guest-list artifacts and RSVP records. | Gap |
| Collaborative planner | Seating-only collaborators with edit or view-only roles. | Parity |
| Keeps private reasons private | Private rules, and redaction of sensitive notes in vendor briefs. | Parity |
| (Not offered) | Read-only 3D reveal with Miniature Reveal, Guest Constellations and Dance Floor Ripple. | Unique |
| Lovely's own admission: "one-time CSV import, no live sync" | Seating reads RSVP state directly. | Your strongest angle |

> **Note:** Separately, `SeatingCanvasWorkspace.tsx` is 1,098 lines, over the 1,000-line limit in
> `CLAUDE.md`. It needs splitting before more features go in.

## Real Product Value (in Priority Order)

1. **Live RSVP-to-seating.** Lovely can't do this. A new "yes" lands in the To-seat tray with a
   suggested chair. A decline flags the empty chair and offers a tidy-up move. The suggested-moves
   code already supports this.
2. **Auto-seat recap card.** Show "5 households together, 2 required rules honoured, 3 keep-apart
   honoured, 9 access needs placed". Lovely's version is an illustrative screenshot. Yours would be
   computed from the real `softSignals` and `hardViolations`.
3. **Per-guest lock, plus an explicit "fill open seats only" mode.** This is the one place Lovely's
   rule handling beats yours.
4. **Find-your-seat page and QR.** Publish a snapshot of one saved revision that shows name → table
   and chair only. Tablemates should be opt-in, so private rules never leak.
5. **Print-ready outputs.** Replace the CSVs with a PDF or HTML pack in the wedding brand: A–Z board,
   table numbers, place cards, a one-page venue floor plan and a caterer sheet. A one-click "send to
   venue" pack can reuse the existing redaction and approval labels.
6. **Real-world units.** Offer table presets such as 60″ or 72″ round and 8 ft banquet, with
   seats-per-table guidance. Let a room of W×L metres set the canvas scale, with chair pull-out
   clearance checks. This shouldn't require uploading and calibrating an image.
7. **Guided import from Joy, Zola, Google Sheets and Excel,** with column matching, dedupe and
   "seat these 5 guests?". This is also an SEO lever, since Lovely ranks for "Joy alternative".
8. **Touch.** HTML5 `draggable` doesn't fire on touch screens. Tap-select is the fallback today, so a
   long-press drag and a bottom-sheet guest tray would make phones first-class.

## Wow Factor

- **"Why here?" on every guest.** Hover to see "with her household (+18), shares Mandarin with Mr Li
  (+10), step-free table (+18)". The `reasonLabels` already exist, so this is mostly presentation,
  and it builds trust in the auto-seat.
- **Live drag scoring.** While dragging a guest, tables glow green, amber or red with the score
  change, and a rule-breaking table shows the reason. Today the drop target only says valid or
  invalid.
- **"Walk in as Aunt May" in 3D.** A guest's-eye view showing distance to the bar, speakers, exit and
  step-free route. The 3D scene and the exit and speaker distances already exist. A private share
  link would let a venue coordinator or parent view it.
- **Decline ripple.** When someone declines, the canvas shows the knock-on effect and one-tap fixes
  such as merging two thin tables.
- **Agent-native instructions.** The "Tell OmnyID what to change" box is regex-based, so something
  like "keep my uni mates away from the speakers and Gran near the step-free exit" won't parse
  reliably. Use a model to propose a diff and emit it as an AFP message. This fits the agent-native
  principle and suits the "kept out of Lovely's reach" positioning.
- **Day-of mode.** A phone view for the coordinator to swap two guests or add a late arrival. Each
  change appends a new revision and updates the caterer count, which fits the append-only rule.
- **Meal preference** The meal preference of each guest should be shown both in the guest list next to the seating canvas, as well as under the name of each guest when mouse hovers over a guest who is seated.
