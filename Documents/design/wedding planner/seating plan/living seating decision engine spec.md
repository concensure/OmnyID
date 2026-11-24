# OmnyID Wedding living seating decision engine specification

Status: proposed follow-on to WED-411 and WED-412  
Implementation work item: WED-414  
Research input: `seating plan painpoint research.md`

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

The supplied pain-point research is guidance, not a product contract or proof that
competitor claims remain current. It identifies three high-value workflows:

1. review RSVP-driven seating changes without rebuilding the chart;
2. capture explicit relationship and practical constraints, then explain conflicts;
3. prepare role-specific outputs from one accepted seating revision.

Venue-floor-plan extraction, exact aisle safety certification, public guest seat
lookup and autonomous optimisation are deliberately later phases. OmnyID must not
claim that a visual plan proves regulatory, accessibility or venue compliance.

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
- print packet: table list/place-card data with a visible revision and generated time.

Every export states the source revision and whether outstanding changes exist.
Preparing or downloading an output records evidence separately from sending it.
External send remains approval-gated.

Public QR “find your seat” is out of the initial WED-414 release. If later added, it
must use a revocable guest capability and disclose only that guest’s assignment; a
table number or `?g=` selector alone grants no authority.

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

## Rollout and rollback

Ship behind a false-default `VITE_WEDDING_LIVING_SEATING_ENABLED` flag. Start with
read-only RSVP deltas, then constraint capture, then approval-gated suggestions and
exports. Disabling the flag returns to the current WED-412 canvas and projection.
Because the ledger additions are append-only and assignments remain backward
compatible, rollback requires no data rewrite.
