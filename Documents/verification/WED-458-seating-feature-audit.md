# WED-458 seating feature audit

Frozen implementation candidate: `71a410696c915a4c8ddb6780ddc3e66d89d91c19`.
Clean release checkout: `C:/temp/wt/wed458-release-71a41069`.
Reference: full supplied `Documents/design/wedding planner/seating plan/lovelyseating research.md`.
Released to Oracle. Machine observations, exact-SHA validation and rollback artifacts are recorded in `WED-458-completion-release-evidence.json`.

| Reference capability | Implementation |
|---|---|
| Sustained table/stage drag | Stable IDs, persistent viewport pointer capture, cancellation cleanup and one gesture undo; mouse/touch browser regressions. |
| Household and relationship priorities | Whole-household capacity reservation before singleton placement. Keep-apart, access, capacity and preserved seats take precedence. Unavoidable splits explained; required/preferred relationships retained. |
| Keep-apart appearance | Matching numbered red shades identify each pair. Separate RSVP indicators preserve attendance meaning. |
| RSVP and guest detail | Attending, Maybe, Pending and Not attending remain visible/filterable; Maybe persists in the guest ledger. Meals in list and chair hover; age tiers include infant, child, teen, adult and unknown. |
| Guided import | CSV/TSV/paste, Joy/Zola-style column mapping, Excel/Word/selectable-text PDF extraction, duplicate review, explicit household/plus-one edits and selected-row household changes. Optional funded AI prepares rows for review; never saves guests itself. Generic social-group columns are not assumed to be households. |
| Room evidence | Explicitly booked venue/room records supply editable defaults. A quotation is not automatically treated as a booking. Uploaded image/PDF calibration provides scale. Saved room context wins. Free-form email text without confirmed room labels still requires review/entry. |
| Real scale and shapes | Furniture dimensions in metres/feet and common presets; room or image-calibrated scale; round, oval, square, banquet, head, sweetheart and ceremony rows. Floor-area dimensions, arrangement patterns, persistent table locks and conservative chair/walkway warnings. |
| Manual placement | Individual preserved placements, fill-open-only default, specific chairs, swaps and undo. Required constraints remain visible on manual edits. |
| Mobile | 320/375/390px layouts, tap placement, long-press chair placement, expandable bottom guest tray and contextual object controls. |
| Printables | Saved-revision couple, venue and caterer packs; A-Z finder, table signs, place/escort cards, venue geometry/counts and meal/age summaries. Twelve colour themes, initials, optional meal lines, cut guides, A4/A3/A2/30x40in browser PDF, PNG board/floor and SVG floor. Regenerate downloaded snapshots after changes. |
| Hosted lookup | Explicit owner/co-owner publication with stable custom-slug link, downloadable QR, full-name accent/typo matching and reviewed nickname/partner aliases. Highlighted table map; optional chair, meals, tablemates' first names and event text. Latest saved seating follows automatically; expiry and revocation enforced by server. No public guest index. |
| Recovery and collaboration | Local autosaved draft, explicit recovery, private JSON backup/restore, existing saved revision history and viewer/editor collaboration. No vendor email sent by exporting. |
| Additional research suggestions | Existing 3D reveal and reviewable suggested moves retained. Guest-eye walkthrough, model-generated seating diffs and live drag score animation are proposed enhancements, not competitor-core features implemented by this release. |

Validation details and Oracle staging/production evidence belong in the release record.
The optional AI extraction path additionally depends on the existing Wedding AI execution policy and funded provider configuration; tests of mocked browser review do not establish a live provider call.
