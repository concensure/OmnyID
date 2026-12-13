# WED-458 seating feature audit

Source candidate: `6f552bd04786c74f31c18e3c60612602d88c4423`.
Reference: `Documents/design/wedding planner/seating plan/lovelyseating research.md`.
This is an implementation audit, not a claim of complete competitor parity.

| Capability | Candidate behaviour / remaining gap |
|---|---|
| Table and stage dragging | Stable object ids, viewport pointer capture, cancellation cleanup and one-step undo; mouse and touch browser regressions. Stage controls reveal on selection outside its body. |
| Households | Whole-household capacity reservation before singleton assignment; hard rules and preserved placements take precedence; exceptions are explained. |
| Keep-apart | Both members show a numbered pair label and matching red shade, even when seated separately. RSVP remains a separate coloured dot. |
| RSVP and meals | All available statuses remain visible and filterable, including seated guests; meals show in the tray and chair tooltip. Declined/awaiting guests are excluded from automatic placement unless awaiting inclusion is explicitly chosen. |
| Seat locks | Uses the existing persisted preservePlacement field; fill-open-only is the default. Locks govern automatic rearrangement; manual movement remains a deliberate edit. |
| Room evidence | Explicitly booked, labelled venue/room evidence supplies editable defaults. Saved room context wins. Uploaded PDF/image calibration remains available; PDF preview now reaches the canvas. Unstructured email interpretation is not added. |
| Real scale | Room aspect ratio corrected; existing calibrated measurement checks retained. Table bodies still use schematic sizes: true configurable furniture dimensions and room-wide metric geometry remain incomplete. |
| Objects / arrangements | Existing five table shapes and eleven supported floor-area kinds retained. Oval tables, ceremony-row objects and one-click arrangement patterns remain incomplete. |
| Mobile | Tested at 320, 375, 390 and 1280px; tap-select guest placement and mouse/touch room-object drags. Guest long-press dragging and a dedicated day-of bottom sheet remain incomplete. |
| Printed outputs | Saved-revision HTML packs: A–Z finder, table signs, place cards, floor diagram, venue counts and caterer meal directory; browser print / PDF. Relationship reasons are omitted. Dedicated image export, poster templates and themed design editing remain incomplete. |
| Collaboration | Existing private viewer/editor invitations and saved-revision history retained. No email or vendor message is sent by generating a print pack. |
| Find Your Seat | Hosted guest lookup, QR publishing, fuzzy name search and server-enforced expiry remain incomplete. No public guest index was introduced. |
| Guest import | Existing guest/artifact intake retained. Guided Joy/Zola column mapping and AI household imports from Excel/Word/PDF remain incomplete. |
| Suggested enhancements | Existing reviewable moves and 3D reveal retained. AI free-text seating diffs, guest-eye 3D walkthrough and live drag scoring remain incomplete. |

The named drag, household, RSVP presentation, booked-room-default, contextual-control
and useful-print-output improvements are covered by this candidate. The broader
request for every reference feature remains open and must not be marked complete.
