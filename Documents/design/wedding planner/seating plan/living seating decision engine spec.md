# OmnyID Wedding living seating decision engine specification

Status: WED-414 and WED-417 released; WED-418 accuracy/privacy continuation in progress
Implementation work items: WED-414, WED-417, WED-418
Research inputs: `seating plan painpoint research.md` and
`lovelyseating research.md`

## Outcome

The existing seating canvas becomes a living decision surface. An accepted RSVP,
late cancellation, named plus-one, meal change or accessibility change produces a
small review of the seating consequences instead of silently rewriting the plan or
making the couple reconcile another list.

The couple keeps final authority. Existing manual table/chair placements are
preserved unless the couple approves a specific move. Suggestions are explainable,
revision-bound and written back through the existing account-scoped AFP seating
projection.

## Evidence boundary

The supplied pain-point and Lovely Seating research is guidance, not a product
contract, interface brief or proof that competitor claims remain current. It
identifies four high-value workflows:

1. review RSVP-driven seating changes without rebuilding the chart;
2. capture explicit relationship and practical constraints, then explain conflicts;
3. prepare role-specific outputs from one accepted seating revision.
4. make local rearrangement recoverable and accepted revisions inspectable without
   creating a second saved plan.

Venue-floor-plan extraction, exact aisle safety certification and autonomous
optimisation are deliberately later phases. Public name-search seat lookup is
excluded: it is weaker than OmnyID's existing per-guest capability and encrypted
RSVP boundary. OmnyID must not
claim that a visual plan proves regulatory, accessibility or venue compliance.

## Existing-capability and gap audit

The research does not justify replacing the current Wedding template. The current
system already provides the following on the canonical ledger path:

| Area | Current OmnyID capability | Decision |
| --- | --- | --- |
| Guests and RSVP | Account-scoped guest, household, RSVP, meal, dietary, accessibility and invitation-site projections | Reuse; no import or guest-list duplicate |
| Placement | Round, rectangle and head tables; dance floor; rotatable large tables; drag to a random free chair; direct chair placement; move and valid swap | Preserve and extend |
| Stable identity | Optional stable `seatId`, unresolved legacy-assignment handling and capacity-shrink protection | Reuse for every suggested move and output |
| Fit rules | Household, explicit conflicts/preferences, social groups and accessibility inputs in a deterministic optimiser | Extend with first-class private constraints and placement locks |
| Authority | Expected revision, idempotency, exact plan/workspace scope and partner membership | Required for every accepted change |
| Recovery | Draft alternatives/archive and canonical append-only revisions | Extend with bounded local undo/redo and accepted-revision inspection; do not invent hidden autosave |
| 3D | Private, lazy, read-only projection of the same seating revision | Preserve; it receives no write authority |

The genuine gaps are calibrated room dimensions and uploaded-plan scale; broader
room objects and table shapes; alignment aids; formal manual-placement locks during
re-optimisation; bounded RSVP-change review; general undo/redo and accepted revision
restore; and complete print finders/place-card outputs. These are enhancements to
the current seating projection, not reasons to create a parallel editor.

WED-418 defines calibrated venue-plan privacy, scale accuracy and retention below.
Walkway and capacity indicators remain planning warnings only; they must never be
described as fire, venue, accessibility or regulatory certification. Broad document
parsing feeds the existing guest import review and never writes seating assignments
directly.

## Existing authorities to extend

| Concern | Existing authority |
| --- | --- |
| Guest identity, household, RSVP, meal and response provenance | Account-scoped Wedding guest and `wedding_rsvp_response` AFP objects and their shared projections |
| Table, room object and dance-floor geometry | WED-411/WED-412 `WeddingSeatingOptimizationResult` and `tableLayout` |
| Stable chair and guest placement | Optional `seatId` on the canonical assignment; exact-seat and table-drop commands |
| Save/conflict handling | Existing seating projection API, expected revision, idempotency and stale-write recovery |
| Partner authority | Existing Wedding owner/partner scope and collaboration grants |
| 3D | Read-only projection of the same seating revision; never a write authority |

No new guest directory, RSVP table, relationship database, seating backend or
export-specific truth store is permitted.

## Implemented WED-414 scope

The current implementation extends, rather than replaces, the existing seating
projection with:

- a deterministic change digest for confirmed/unseated, declined/assigned, named
  plus-one context, changed meals, changed accessibility context and post-lock
  responses; acknowledged checks stay quiet until the relevant response or seating
  revision changes;
- structured required/preferred private rules, latest-state retirement/restoration,
  locally evaluated venue-evidence warnings and server validation that rejects
  unsupported inferred-rule kinds;
- preservation of existing/manual placements during previews, with impossible
  required rules shown as violations rather than silently treated as valid;
- bounded local canvas Undo/Redo and append-only accepted revision restore through
  the existing expected-revision seating command;
- revision-bound alphabetical finder, place-card, caterer-count and venue-layout
  CSVs. Venue output omits guest names; every output names its seating fingerprint,
  source workspace, generation time and outstanding-change status. A content-free
  local-download receipt is recorded separately from any future send/delivery proof.

The implementation does not add autosave, a public guest name search, a second RSVP
store, a second seating API or a model-driven optimiser. Calibrated venue plans and
public guest lookup remain later work.

## Bounded WED-417 continuation

WED-417 closes the safe part of the remaining alignment gap without pretending the
canvas is a surveyed venue plan:

- **Snap and align** is an optional local editing aid. During a table drag it aligns
  near-equal table axes first and otherwise uses the existing canvas grid. It changes
  only the draft table coordinates and persists through the same seating revision
  command when the couple saves.
- **Spacing aid** compares approximate rendered table footprints and highlights close
  pairs. It never converts pixels to metres and never states that an aisle, exit,
  capacity, accessibility route or fire-safety requirement is satisfied.
- The couple can turn either aid off. Manual positions, stable chairs, Undo/Redo,
  revision restore, 3D projection and approval boundaries remain unchanged.

WED-418 supplies the separate contract for calibrated uploads, reviewed document
imports, private seat finding and seating-only collaboration.

## WED-418 accuracy, privacy and access continuation

WED-418 closes the deliberately deferred workflows without weakening the existing
AFP, RSVP or account boundaries:

- **Calibrated venue plan.** PNG, JPEG, WebP and PDF sources use the existing private
  file service, malware gate and account-file retention policy. The seating revision
  records the source attachment/message identity, SHA-256 digest, two normalised
  calibration points, the couple-entered real distance,
  the planning threshold and optional venue-check time. Signed preview URLs are
  minted on demand and never persisted in AFP. A scale is invalid until the
  couple explicitly records it. Replacing or removing the plan does not silently
  delete the account file; deletion remains a Files action.
- **Evidence-labelled measurements.** Table-pair checks are deterministic
  centre-to-centre estimates from the saved coordinates and calibration. “Venue
  measurement checked” records provenance only. It is never a fire, aisle,
  accessibility, capacity, venue or legal certificate.
- **Reviewed document import.** XLSX continues through the existing bounded guest
  import review. PDF selectable text and DOCX text are extracted locally into the
  same reviewed import/synthesis pipeline. Scanned PDFs and legacy DOC files are
  retained with an explicit parser warning; no parser creates a chair assignment.
- **Private QR seat finder.** The already revocable, rate-limited household RSVP
  capability and its protected-link QR may disclose the exact capability guest's
  table/chair from the latest accepted seating revision. It does not add a name
  endpoint, substring match or public directory. Revocation removes RSVP and seat
  access together.
- **Seating-only collaboration.** The existing Wedding membership and invitation
  lifecycle gains `seating_editor` and `seating_viewer`. Both resolve only through
  the seating projection scope. Editors may append an expected-revision seating
  update; viewers cannot write. Neither role enters normal Wedding bootstrap,
  contact, guest, budget, vendor, file or account routes. Owners can revoke the same
  membership at any time.

The seating-only editor receives the current placement identities required to edit
the seating projection, not guest profiles or private constraints. Venue-plan file
controls remain owner-only until a separately audited attachment grant exists.

## Canonical AFP additions

### Seating constraint

`wedding_seating_constraint.v1` is a private, account-scoped ledger object:

- stable constraint ID;
- Wedding plan and response workspace;
- explicit subject person IDs and optional table/room-object target;
- type: `sit_together`, `keep_apart`, `prefer_near`,
  `near_accessible_route`, `away_from_speakers`, `near_exit`;
- strength: `required` or `preferred`;
- couple-authored note, source reference and revision;
- active/retired state;
- visibility `couple_only`.

Constraints are stated by the couple or imported from an explicit existing fact.
The engine must not infer a feud, disability, age, religion, ethnicity or social
relationship from names, messages or model output.

### Change review

`wedding_seating_change_review.v1` records a deterministic comparison between:

- accepted base seating revision;
- latest guest/RSVP input revisions;
- proposed command list;
- affected guests, tables and operational counts;
- reasons and constraint evidence;
- status: `open`, `approved`, `partially_approved`, `dismissed`,
  `superseded`;
- approval receipts and resulting seating revision.

The review is not a second seating plan. Proposed moves remain suggestions until
the existing seating command path accepts them.

### Manual placement lock

An assignment may carry `placementIntent: manual | accepted_suggestion | imported`
and an optional `preservePlacement: true`. Existing assignments default to manual.
The suggestion engine does not move a manual or preserved assignment without an
explicit per-move approval.

### Recoverable edit history

The active canvas may keep a bounded in-memory command history for unsaved table,
room-object and chair edits. **Undo** and **Redo** act only on that local command
history and never imply that a canonical save occurred. A successful save clears
the redo branch and records the resulting accepted seating revision through the
existing projection.

Accepted revision history is derived from the append-only seating AFP objects. A
restore operation means “create a new revision with the selected older content,”
using the current expected revision and idempotency guard. It never deletes,
rewrites or makes an older ledger record current by side effect.

## Workflow 1 — RSVP-driven review

1. Shared RSVP projection records an accepted revision.
2. A pure delta projector compares that revision with the latest accepted seating
   revision.
3. It classifies consequences:
   - confirmed guest is unseated;
   - cancellation leaves an empty chair;
   - plus-one needs party context;
   - meal count at a table changed;
   - accessibility need conflicts with an explicit room-object constraint;
   - locked/finalised response changed after lock.
4. The couple sees one review card such as “Two seating checks after today’s RSVPs,”
   not a rebuilt chart.
5. Each proposed move has **Apply**, **Choose another seat**, and **Keep current
   plan**. Applying uses the existing revision-protected seating write.
6. A stale partner update supersedes the review and recomputes it; it never applies
   the old commands.

The dashboard shows only changes since the couple’s last acknowledged seating
revision. Replaying the AFP ledger produces the same review.

## Workflow 2 — relationship and practical constraints

- Couples can add a rule from a guest, household or multi-select action.
- “Sit together” can target an explicit group and explains if capacity prevents it.
- “Keep apart” reports distance in tables or room zones without exposing the private
  note in venue/caterer outputs.
- Preferred rules never displace required rules silently.
- Accessibility placement uses only a couple-confirmed need and explicit
  room-object/route labels. If the room lacks an accessible entrance object, the
  result is “Needs venue confirmation,” not “accessible.”
- Suggestions show: proposed move, exact constraint(s), what improves, and what
  trade-off remains.
- The user can lock a good placement before requesting suggestions for the rest.

Optimisation is deterministic for the same revision, constraints and seed.
Heuristics run locally or server-side without a model call. A model may later explain
already-computed results, but cannot create facts or execute moves.

## Workflow 3 — revision-bound outputs

From one accepted seating revision:

- couple view: chart, unresolved guests, constraint review and change log;
- caterer packet: table number, meal choice/count and only approved minimum dietary
  brief;
- venue packet: table/room geometry, capacity, setup notes and counts without private
  relationship notes;
- print packet: table list, alphabetical finder and place-card data with a visible
  revision and generated time.

Every export states the source revision and whether outstanding changes exist.
Preparing or downloading an output records evidence separately from sending it.
External send remains approval-gated.

Public QR “find your seat” was out of WED-414. WED-418 adds it only as a projection
inside the existing revocable household RSVP capability: the protected QR/link is
the authority, only invitation person IDs in that capability are matched, and only
their assignment is returned. A table number, name, fuzzy substring or `?g=` selector
alone grants no authority. Fuzzy public name search is not an acceptable identity
check and is not implemented.

## Workflow 4 — recover and compare edits

- Before save, each meaningful canvas command creates one bounded undo entry;
  pointer-move noise is coalesced into the final table or room-object position.
- Undo and redo cover table/object add, move, rotate and capacity edits plus guest
  place, move and swap. They do not cross a successful save or refreshed canonical
  revision.
- The couple can inspect accepted revisions by revision number, saved time and a
  privacy-safe change summary.
- Restoring an accepted revision previews the exact effect and writes a new current
  revision only after confirmation.
- Draft archives remain named alternatives, not a substitute for revision history.
- A downloaded backup is a revision-labelled minimum-necessary export, never a new
  authority that can silently overwrite the ledger.

## Mobile and desktop interaction

- Desktop/tablet remains best for initial room geometry and broad rearrangement.
- Mobile opens a **Seating changes** digest first: affected guest, current seat,
  proposed action and one primary button.
- Tap/keyboard alternatives remain available for all drag actions.
- Whole-household moves are explicit multi-person commands with capacity preview.
- The full canvas remains reachable; the digest never hides unresolved or stale
  changes.
- Autosave is not invented: draft interaction and accepted ledger revision remain
  visibly distinct.

## Safety, privacy and security

- Exact Wedding/account scope on every read, command and export.
- Private constraint notes never enter public invitation JSON, URLs, logs,
  analytics, venue packets or caterer packets.
- Dietary/accessibility ciphertext is decrypted only in an authorised client and
  minimised into an approved operational brief when needed.
- No model receives guest names or sensitive facts for optimisation.
- Optimistic revision and idempotency protect every accepted move and review
  decision.
- Deleting a constraint retires it with audit history; it does not rewrite old
  seating revisions.

## Acceptance scenarios

1. A confirmed guest cancels. Their stable chair becomes free; no other manual
   assignment moves. The review states the count change and can be dismissed.
2. A named plus-one confirms. The review asks which explicit party they belong to
   before proposing a chair.
3. Two people have a required keep-apart rule. A suggested layout never places them
   at the same table; if impossible, it surfaces the conflict without saving.
4. A manual chair placement conflicts with a new preferred rule. The manual chair
   remains and the trade-off is shown.
5. A partner saves revision 9 while a review based on revision 8 is open. Applying
   the old review fails safely and regenerates against revision 9.
6. Caterer and venue outputs from revision 9 agree on table counts while exposing
   different minimum-necessary fields.
7. Replaying the same AFP history yields identical open changes and no duplicate
   review or assignment.
8. A guest is moved to another chair and Undo restores the prior stable chair; Redo
   re-applies the move. Saving then prevents Undo from pretending to reverse the
   accepted ledger write.
9. Restoring revision 6 while revision 9 is current creates revision 10 after
   confirmation. Revisions 6 and 9 remain in history.

## Rollout and rollback

Ship behind a false-default `VITE_WEDDING_LIVING_SEATING_ENABLED` flag. Start with
read-only RSVP deltas, then constraint capture, then approval-gated suggestions and
exports. Disabling the flag returns to the current WED-412 canvas and projection.
Because the ledger additions are append-only and assignments remain backward
compatible, rollback requires no data rewrite.
