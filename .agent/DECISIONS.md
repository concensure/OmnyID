## WED-472: shared memories and conservative Places allowance

Photo Wall retains existing scoped AFP projections and attachment storage. Only accepted owner/co-owner grants can upload or edit canonical shared memories. Browser operations retain their starting wedding scope and ignore late responses after a scope change. Removal is staged with Undo until Done commits existing removal events.

Optional viewing links use a hashed random capability, exact wedding scope, 30-day expiry, rotation and revocation. Anonymous responses contain only photos/captions/alt text. Links are forwardable, and downloaded or loaded copies cannot be recalled. The UI states these limits; this is not a new end-to-end encryption scheme.

Places reserves each outbound attempt atomically and fails closed. The combined allocation is capped at 900, below the smallest applicable free SKU allowance used by these calls. Each month starts at zero pending billing-account reconciliation. Other applications' usage cannot be inferred. Near-limit alerts use an SMTP retry lease and operator dashboard status.

HEIC/HEIF conversion uses the pinned local decoder with source limits and a synthetic fixture. Dates and notes use the existing caption AFP field. Existing eight-area and 80-table server limits remain.

# WED-471: recipient restriction and optional consent tools

Recipient-only invitation sites reuse existing household capabilities and verified account email. Site, image, capability-open and submit routes check the restriction server-side; another account holding the URL cannot acquire authority. Rotation preserves the recipient. Old unrestricted capabilities stay blocked for a private site, including after unpublishing. This does not prevent screenshots or voluntary credential sharing. Public/bearer mode remains an explicit alternative. Privacy applies before first publication; already public/downloaded copies cannot be recalled.

This adds no new guest store. Existing encrypted answers and canonical response/impact transactions remain authoritative. Public RSVP activation requires staged scope, response, replay and revocation evidence and a guest browser check. WhatsApp transport remains disabled.

Feedback switches extend existing settings and verified vendor/booked-client authorities. Omitted fields preserve existing settings for older clients. Disabled tools reject new content/permissions and exports; existing consent withdrawal remains available. Intake-link possession alone can no longer disclose client records. Public review access is independent of sentiment; no incentives or selective positive-review funnel. Automatic Google monitoring still needs provider integration.

Rollback compatibility: older servers ignore accessMode and recipient_email. Before restoring WED-470, unpublish recipient-only site projections, disable public RSVP submissions and restore the previous environment. Preserve drafts and new responses. If private-site unpublishing fails, disable invitation sites in the rollback override rather than exposing them. Never restore the database dump over newer user writes as routine rollback.

# WED-470: exact-scope task responsibilities

The shared screenshot exercise exposed an assignment refresh gap. A new read-only projection exposes only task ID, title and assignee label from active owner/co-owner ledgers with both the exact wedding plan and response workspace. It reuses membership resolution, rejects seating-only roles and strips contact fields, private notes and attachments. The existing private-notes endpoint remains account-local.

The frontend merges this projection into its existing refresh state, filters scope again, and chooses the newest saved record when partner ledgers contain the same deterministic ID. It does not grant a task assignee access. A maximum of 1,000 recent responsibility records per active couple participant is returned; the response marks truncation explicitly. Broader arbitrary helper access is not implemented by this change.

# 2026-12-15: Contextual checks require review and exact source scope

WED-466 derives optional coverage prompts from the latest dated AFP intake profile
and already-authorised document summaries, requiring exact plan and workspace IDs.
Title mentions indicate a possible review, never proof of applicability or completion.
No raw document bodies, guest health details, other accounts or external model calls
are introduced. Archived documents are ignored. Existing included, completed and
excluded topics suppress prompts. Review opens/focuses the existing topic; Include
is still required and saves source identity/reason in its existing custom AFP note.
Semantic AI extraction and vendor-event reconciliation are not implemented here.

# 2026-12-15: Curated coverage remains an opt-in projection of existing decisions

WED-465 adds persistent coverage-topic IDs and discovery aliases. Only exact IDs or
explicit coverage_topic_id metadata establish identity; matching title words cannot
exclude or merge decisions. No topic becomes active just by browsing a bundle.
Music and playback are independent of vendor categories. Existing direct causal
exclusion confirmation and scoped custom-decision/applicability AFP remain authority.

Already sorted records couple-supplied outcome evidence in additive completion_note
and completed_at fields on custom decisions. Reopen retains those fields and the
original notes/choices; AFP retains prior events. This is not verified booking,
payment or legal completion. Generated task approval contracts are not bypassed.
Manual planning-area review is shipped; intake inference and AI/document-triggered
suggestions remain unimplemented and must require review before activation.

# 2026-12-14: Vendor assistants are public-fact selectors with explicit enquiry consent

A vendor-page assistant may classify a question against that exact vendor's
published facts. It cannot return model-generated prose, query other vendors,
read private profile drafts or access account data. Only allowlisted fact text
is displayed. Visitor capabilities are vendor-bound; linking a shared enquiry
to an account additionally enforces account ownership. No transcript becomes a
vendor enquiry without explicit consent. Linked replies reuse private AFP.

Verified listing ownership remains the publication authority. Enquiry access,
replies and the aggregate 5,000,000-byte scanned PDF library require the current
verified owner's active vendor subscription. Vendor Stripe metadata is handled
separately from couple billing. Checkout stays unavailable until the dedicated
customer portal, live key and webhook secret are configured. A missing provider
permission must not be replaced by an administrative paid entitlement.

The Engagement Launchpad extends the existing proposal page and RSVP publication
system. Proposal and microwedding drafts stay in the browser until reviewed,
explicit account import. Import uses account and revision guards and a separate
private AFP engagement projection, preserving existing Wedding records. Public
announcement publication is a separate action and never includes proposal notes.

# 2026-12-14: Restricted seating projections and disabled WhatsApp transport

Seating-only collaborators receive an explicit geometry/assignment allowlist, not
whole AFP envelopes. Couple-only constraints and attachments are excluded; general
Wedding/review endpoints require owner/co-owner membership. Existing account stores
and exact Wedding scope remain authoritative.

WhatsApp confirmations reuse the AFP response transaction, including revision and
binding/receipt locks. Transport drafts and paused outbox intents never count as RSVP.
Opaque encrypted web responses require the protected web form; chat cannot overwrite
their encrypted attendance. Production flags remain off until provider, retention,
consent and entitlement gates are completed.

# 2026-12-08: WhatsApp RSVP is a confirmed channel adapter, never a second guest or RSVP authority

An official WhatsApp Business integration may translate a consented, bound, exact
guest reply into the existing revisioned `wedding_rsvp_response` AFP command only
after a deterministic confirmation. Pending bindings, provider webhook receipts,
outbox rows and usage counters are operational replay/delivery controls, not RSVP
truth. They remain tightly scoped to the canonical owner/plan/workspace/invitation/
person/event, hold only minimised/digested provider identity where possible, and
cannot create a count or change a guest directly. The feature remains false by
default until official Meta, consent, billing and secret-management gates pass.

# 2026-12-08: Seating canvas recovers defensively and persists only canonical room geometry

The private room treats persisted geometry as untrusted at both boundaries.
The browser clamps drawable table and floor-area dimensions, retains the first
unique entity id, normalises rotations to the editor's quarter-turn grid, and
returns people with dangling or duplicate table/chair links to the unseated
tray rather than guessing a placement. The server rejects those malformed
plans before the revisioned AFP projection is stored. An explicit empty
assignment list remains a valid first-room save.

# 2026-12-06: Generated Wedding tasks respect the planning foundation

Catalogue suggestions are optional planning prompts, not evidence that the couple
has reached a later lifecycle stage. Every account therefore keeps later-stage
generated tasks out of its live overview until it has recorded both a working
budget and a guest estimate. This suppresses only generated suggestions;
couple-created or persisted tasks remain visible. A blank timeline is an
unavailable visualisation, not an empty-looking chart: its disabled Gantt action
states that it needs a dated task or event, while a wedding date enables lead-time
placement.

# 2026-12-06: A blank seating canvas remains a usable planner state

The reviewed living-seating capability is gated only by the deployment feature
flag, never by whether optimisation has already produced people or tables. A
new plan must therefore render its add-table, add-area and full-screen controls
against an empty canvas. Full screen retains the guest/household tray but
disables durable save until the planner exits that mode. The reserved Photo
Wall demonstration workspace excludes synthetic second-order Smart Action
cards so its fresh-demo state cannot surface another plan's apparent budget
work.

# 2026-11-26: Wedding entry degrades to a usable scoped planner, never a blocking shell

A non-admin Wedding-origin sign-in and an account whose active primary use case
is Wedding planning select the existing Wedding lens and planner directly. A
transient projection failure receives bounded automatic retries; a persistent
failure opens the starter planner with a truthful refresh warning rather than
inferring first-run onboarding or requiring a blocking retry. Optional vendor
features return their own empty/retryable state and may not collapse the shared
planner navigation.

The Proposal Plan's **They said yes** handoff crosses authentication only when
the visitor explicitly chooses its sign-in or registration links. It contains
the existing redacted fields only and is written through the selected account's
private Wedding AFP ledger before browser consumption. The proposal budget,
names, notes and contacts never cross that boundary.

On phones, the Wedding surface is fixed directly to the visual viewport and
its focus deck is height-constrained above the tab bar. When a decision action
reveals an inline card, that card receives programmatic focus and scroll
alignment. These are shell/accessibility contracts, not a decision-card redesign.

# 2026-11-25: Wedding assistant actions are typed surface commands, not model writes

Sprout and the Master Agent may translate explicit current-user requests into a
small typed Wedding command envelope. Navigation and Today-card ordering reuse
the existing account-scoped presentation controls. Adding a photo opens the
native file picker. A seating command resolves guest/table hints only inside the
already-authorised Wedding projection and modifies the unsaved canvas; the
existing revision-protected confirmation remains the sole durable write path.
Model text never names an arbitrary route, record or mutation handler, and
external actions retain their existing approval boundary.

Shared catch-up is a projection of already-authorised AFP messages, not a new
activity store. Only allowlisted event types with exact plan/workspace,
canonical-owner and actor metadata yield content-light rows. The per-account
read cursor changes only presentation; it cannot alter shared event truth.

# 2026-11-23: Shared Seating stays in the canonical AFP ledger

Partner seating does not gain a separate collaborative store. The existing
constraint, optimisation and draft-archive AFP records are selected from the
canonical Wedding owner after exact plan/workspace resolution, while the acting
member remains separately attributed. Protected writes use per-artifact
optimistic revisions under a scope-and-artifact lock. A stale editor keeps the
unsaved preview and reviews refreshed canonical state instead of overwriting it.
Draft removal remains append-only and gains a restore action, so hiding is
recoverable and does not delete Wedding history.

# 2026-11-23: Shared research uses owner truth and actor-funded execution

Decision research and explicit task delivery resolve the active plan/workspace
before cache, model, recipient or mail work. Equivalent research is cached once
against the canonical Wedding owner and plan so partners do not receive
divergent copies. Model usage, abuse limits and user-facing sender identity stay
with the acting member. Task delivery idempotency is owner-scoped, while the
receipt stores that actor separately. A recipient-agent handoff remains personal
to the recipient and explicitly grants no source-workspace access.

# 2026-11-23: The installed run sheet is one scope-resolved owner ledger

The Wedding Database view may install and project `wedding_runsheet.v1` only
after the server resolves the signed-in member's exact active `WeddingScope`.
Both partners read and commit the canonical owner's existing AFP messages and
checkpoint; the acting member remains separately attributed on delivery events.
The response workspace is required on install, load and commit and is checked
before ledger selection. A missing definition is created idempotently in that
same ledger, so "installed" does not mean a browser-only table or a second
partner copy. Public/vendor run-sheet capabilities remain narrower and separate.

# 2026-11-22: WED-392 guest growth proof and selected contacts stay bounded

The public Wedding page uses guest-list evidence as a J0-J6 customer-growth
journey: recognise unreliable spreadsheet work, show a labelled review result,
state the privacy boundary and offer one guest-specific activation. It is not a
public guest workflow or a claim of Excel, PDF, OCR or autonomous import. The
selected Soft headline and the inclusive intimate, micro and larger celebration
message remain the default context.

Selected-contact coworking extends the existing encrypted Wedding grant instead
of synchronising personal address books. Name is mandatory; email, phone,
relationship and Wedding roles are explicit opt-ins; notes and agent IDs remain
private. The sharer reviews exact recipient, contacts and fields before write,
and only the original sharer may revoke. Every read/write/revoke binds the
canonical owner, plan, workspace and active membership. The corresponding
`/wedding/partners/*` paths are application routes and must precede the static
Wedding file server in Caddy and deployment smoke checks.

This closes COW-05 and re-proves COW-02. It does not claim the COW-03 cross-domain
enforcement, canonical shared projections, AI retrieval or live-delivery phases.

# 2026-11-22: WED-391 guest and coworking surfaces project canonical records

Public Wedding guidance may explain a discovery-to-final-count guest journey,
but it must name only work backed by the canonical guest, RSVP and approval
records. Imported people without an explicit household remain separate, and an
ambiguous RSVP cell remains pending for review; surname and substring guesses
are not authority.

Couple coworking continues to use independent accounts joined by the existing
Wedding membership and `WeddingScope`. Partner task choices project accepted
membership names and save through the existing AFP task-responsibility record.
The current/next/following collaboration copy is derived from membership state;
it does not create a second collaborator, task, decision or guest store.
Unfinished cross-domain sharing, activity, AI and live-delivery phases remain
explicitly unclaimed in the couple-coworking task document.

# 2026-11-22: WED-390 Wedding decisions are definition-first projections

Every displayed Wedding decision is selected from a shared definition before card
copy is written. The definition owns ordered prerequisites, canonical answer record,
deadline policy, options, evidence requirements and external-approval boundary.
Missing setup facts become the active choice, settled answers leave the actionable
queue, and existing deadlines plus urgent blockers rank the remainder. Card rendering
does not create a parallel decision, reminder, quote or research authority.

Production readiness remains strict. Shared idle daemons emit liveness heartbeats for
all six registered system-daemon kinds, and health parsing accepts both RFC 3339 and
PostgreSQL timestamptz text. Optional Stripe is not considered partially configured by
an unrelated workspace URL. The twice-daily Wedding synthetic authenticates read-only
and requires public shell, session, bootstrap, dependency readiness and current asset
checks to pass; it does not weaken readiness or mutate Wedding records.

## 2026-11-21: WED-388 Wedding Database tables are installed read-time projections

Database discovery may register one deterministic `wedding_runsheet.v1` definition
per Wedding plan when no dedicated run-sheet definition already exists. The Wedding
planning database itself projects fixed RSVP and Selected vendors tables from the
canonical guest/event-response and persisted decision ledgers. These definitions and
rows are views, not new write authorities: they do not copy RSVP answers, vendor
choices or run-sheet entries into another store. Existing structured run-sheet
editing remains authoritative, an existing dedicated run sheet suppresses the
synthetic definition, and table-specific columns expose provenance instead of
generic inferred fields.

## 2026-11-20: WED-383 quote scenarios are projections over canonical evidence

Authenticated quote comparison extends the existing Wedding Quotes hub and
normalised source artifacts. An original vendor quote remains immutable;
guest/date/duration and optional-item edits produce a labelled scenario
estimate. Deterministic code, not the extraction model, applies per-person
rates, minimum-spend eligibility, GST/fees and budget arithmetic. Preference,
confirmation and keep-open actions append wedding-scoped AFP records that
reference the source quote artifacts. The public no-login page uses the same
calculation rules but stores a preference only on that device. Per-vendor
`Quote received` remains a lifecycle status and is not a second comparison
store or decision authority.

The no-login page reuses the already pinned `pdfjs-dist` browser capability for
selectable-text PDF extraction. It vendors only the same-origin minified module,
worker and upstream licence needed by the static page. Merely choosing a PDF
does not upload bytes or extracted text. Scanned, oversized, over-page-limit or
unreadable PDFs fail to manual entry or the authenticated canonical Documents
ingestion path; this does not add a second server parser or source authority.

## 2026-11-19: WED-382 bounded acceptance is not broad activation

The Runbook implementation checklist closes with reviewed internal HTTP cohorts:
Luna-medium private drafts and approved calls to an isolated marker provider.
Exact owner, definition digest/version, step and expiry remain mandatory.
Representative draft acceptance does not approve classification or reasoning;
historical classification failures and the final conservative non-draft
expectation deviation remain in the review record. Marker-provider proof does
not establish arbitrary external-provider interoperability. Production execution
flags and UI activation remain off, and reversible actions retain their separate
promotion criteria. Release evidence names frozen source
`ae1ac01a2c285ac10b09404cffe3db67fbaaa034`; documentation commits record evidence
without pretending to be the deployed application source.

## 2026-11-19: WED-382 execution admission and durable reconciliation

Private drafts and approval-gated tools use separate default-off HTTP cohort
flags. Operator configuration pins owner, definition digest/version and step,
expires within one hour, and is rechecked after owner-lock acquisition. Requests
cannot choose model, cost policy, destination, credential or owner. Provider I/O
can outlast admission: immutable definition lookup for provenance remains usable
so final receipts/costs persist without advancing expired instances. Draft caps
are the minimum of trusted route and reviewed step limits.

## 2026-11-19: WED-379 bounded deterministic execution

The persisted-event hook may drive a separately configured expiring internal
cohort. Both event and deterministic owner allowlists must permit the account;
exact definition versions and full trusted starter step contracts bound the
pipeline. Only read, transform, private review and completion are composed.
Cohort deadlines are checked after owner-lock acquisition at each executor
transaction admission. Already-admitted transactions may finish; later ones
are denied. Existing receipts/revisions/definition disablement remain authoritative.
No model/tool/approval/wait executor or production rollout is implied.

## 2026-11-19: WED-375 quote receipt and opt-in shared funding

Canonical quote persistence may bridge a validated owner-private quote into a
reference-only, deterministic Runbook receipt event under existing hook flags.
Use persisted time/thread and stable owner/source identity for replay. Match
only; never start execution or infer a wedding date. Exact canonical records
may bypass generic relevance scoring, but never ownership, byte or decrypt
budgets. Null and empty encryption envelopes represent plaintext, consistent
with private-message persistence.

Retain the specified Luna/Sol policy. Shared model composition is an explicit
trusted opt-in in addition to rollout flags, allowlist and compatible hosted
account configuration. Reuse the existing secret manager, funded ledger and
global lock; reserve full attempt exposure before I/O, reconcile only validated
responses and retain uncertainty. Re-read locked account policy and subtract
existing usage before reservation. Account erasure removes funding owner links
and correlation fields while retaining anonymous platform cost exposure.
No automatic BYOK funding fallback, paid
provider call, rollout enablement or deployment is implied.

## 2026-11-19: WED-375 canonical quotation display boundary

Wedding workspace replay consumes confirmed/corrected quotation ledger records
without another normalization or AFP write. Every referenced source must be
visible in the authenticated input set, unambiguous, in the same thread, and
explicitly bound to the current Wedding plan and response workspace. A namespace
or discovery tag alone cannot establish plan membership. Locked content and
metadata-only quotation claims are excluded.

Preserve each canonical message/version identity, source-version references and
recorded evidence uncertainty. Project a private draft review document through
the existing artifact path; do not invent a comparable total, approval, reply,
booking or payment. Corrected versions retain their supersedes reference rather
than replacing prior evidence. Display text is escaped as data. New Wedding
normalizations receive existing template/event discovery tags; no historical
records are rewritten or re-normalized.

This closes a display gap only. The canonical private quotation ingress still
needs a bounded persisted Runbook event bridge and a reviewed date/context fact
mapping. Existing generic private-ledger relevance filtering must also be
respected; do not mark quotations urgent merely to bypass decryption selection.
The full quote parent task remains open until that end-to-end path is verified.

## 2026-11-19: WED-375 cooldown, phase traces and owner inference

Three distinct terminal Failed instances for the same owner/runbook within a
rolling hour suppress new matches using OutcomeCooldown and block queued starts.
Definition successors do not reset the limit. Exact dispatch replay remains its
original receipt; start rechecks limits. No automatic retry or resend is added.

Wait schedule revisions have independent private phase traces, committed with
the schedule. These cannot substitute for the canonical completed wait trace.
Cancellation is a denied wait, not proof of external undo; the schedule preserves
its exact status. Trace persistence failure must roll back the schedule change.

The internal model adapter consumes the existing owner inference resolver.
Explicit OpenAI BYOK Luna configuration is required. Sol medium also requires
trusted escalation policy; runtime permits it only after acceptance failure with
retry and cost allowance. Shared funding and other selected models are never
silently substituted. Shared-ladder compatibility remains open.

The bounded transport requires strict JSON, exact model and usage evidence,
default service tier, capped response size and a total deadline. Cost figures
are conservative estimates, not invoice evidence. Official reference pages:
https://developers.openai.com/api/docs/models/gpt-6-luna
https://developers.openai.com/api/docs/models/gpt-6.1-sol
https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create
No execution route or worker composes the adapter. Provider compatibility and
representative model evaluation remain separate gates.

Reversible-action promotion is separate. The rollout-evidence.md document under
Documents/design/runbooks defines exact-effect, verified undo, ambiguity,
concurrency and cost acceptance requirements without enabling production actions.

## 2026-11-19: WED-375 secret-service composition and abandoned tool closure

Reuse SecretBackend for MCP key loading with the existing HKDF domain/version.
Only an absent primary root permits signing-root compatibility; reported backend
errors, malformed/zero keys and missing roots fail closed, with sanitized errors
and a bounded lookup. Leave backend implementations and legacy credential storage
unchanged. No secret reading moves into the runbook runtime or model boundary.

Explicit owner/revision-bound abandonment writes Unknown, not a claim that an
external action was prevented or failed. Share atomic result/trace/provenance
persistence with normal completion, serialized by the existing owner transaction.
First saved receipt wins, including late provider returns after abandonment.
No retries, automatic abandonment, public entrypoint or production activation.
Real provider reconciliation requires separate authenticated evidence later.

## 2026-11-19: WED-375 MCP adapter binds credential ciphertext and destinations

Use request hash v3 with a SHA-256 fingerprint of the encrypted credential in
the canonical registry snapshot. Preparation still returns no credential value.
This invalidates approval after rotation even when connected_at is unchanged at
second precision; old v2 proposals fail closed and require a fresh run/review.
No migration or plaintext secret hash is needed. Ciphertexts are randomized;
re-encryption also conservatively invalidates the approval.

The trusted McpRunbookProvider takes an explicit credential-service KEK and a
nonempty reviewed target list. Revalidate active owner and exact canonical
connection/grant/hash in one transaction, load ciphertext under those row locks,
and require authenticated decryption without plaintext or anonymous fallback.
Release locks before network I/O; the earlier durable reservation remains the
admission boundary. Unsupported transports, including Composio, are NotSent.

External targets require HTTPS and explicit public IPv4 pins; preserve hostname
TLS verification, disable DNS lookup for that host, and keep proxy/redirect/retry
prohibitions. Reject URL credentials, query/fragment, private/reserved pins and
IPv6 for this initial adapter. A separate explicit literal-loopback HTTP sandbox
constructor exists for local provider tests only. Neither constructor is driven
by a user/model argument. No route/worker/env default wires this adapter; real
provider compatibility, credential-service wiring and rollout review remain.

## 2026-11-19: WED-375 tool review projection minimizes private arguments

Activity/queue lists carry bounded tool proposal identity, capability, expiry and
historical decision status, never arguments or provider results. Exact arguments
are retrieved only when the authenticated owner opens the review; the client
checks instance/proposal/hash/capability/expiry against the displayed summary.
Approval binds the current revision and is rechecked at confirmation, including
expiry. Expired pending proposals remain rejectable. The server remains the
source of policy authority. The review flag controls interactive cards, not
execution. Private-review cards retain their separate action boundary. Account
changes abort detail requests and destroy argument/confirmation state. Pending
approvals and unanswered questions both receive queue-page priority.

## 2026-11-19: WED-375 tool review routes never dispatch

Add owner-authenticated proposal, exact proposal retrieval and decision endpoints
under the existing no-store, bounded-body management router. Require both
OMNYID_RUNBOOK_MANAGEMENT_ENABLED and OMNYID_RUNBOOK_TOOL_REVIEW_ENABLED, exact
literal true; the review flag is off by default. Derive owner from authentication,
reject unknown request fields and require the shared recent-session check on
approvals including replay. Allow authenticated rejection from an older valid
session, including after grant revocation. Return execution_available=false:
a saved decision does not run a provider. Keep the live adapter, queue UI and
execution route separate. Retrieved proposals are immutable historical facts;
only a new decision/dispatch check establishes current eligibility.

## 2026-11-19: WED-375 durable tool approval is separate from private review

A Tool proposal freezes its exact canonical registry request and current step.
Its human decision uses a separate private record kind; existing private-review
approvals and policy receipts cannot authorize it. Recheck current account,
capability and definition policy at approval and one-shot reservation. Commit
that reservation before any provider I/O; do not infer safe retry after process
loss or failed result persistence. Later cancellation/revocation wins over
continuation but cannot undo an admitted external effect.

Use the existing signed/encrypted private AFP store for proposal, decision,
reservation and result, and its shared provenance builder for the final trace.
Finalize result/trace/provenance/instance atomically and require the actual applied
receipt at completion. Keep authenticated UI/routes and live credential adapters
disconnected until separately reviewed; ToolProvider is an internal trusted seam.

## 2026-11-19: WED-375 bounded tool transport preserves unknown outcomes

Add an opt-in bounded MCP transport rather than changing existing dispatcher
callers. Runbooks remain disconnected until durable approval/reservation exists.
Disable redirects and transport retries; impose a total deadline and actual-byte
ceiling. Reject unsupported content channels and ambiguous JSON before accepting
a correlated opaque receipt. Bind endpoint/capability/arguments and require the
prepared output schema. This receipt is not owner/action authority or AFP proof.
Any failure after transmission starts is outcome Unknown, including validation
failure: never assume that the tool did nothing or automatically retry it.
Use fixed private-safe error codes; keep raw provider errors out of diagnostics.
The legacy endpoint guard remains insufficient for a full destination-isolation
claim; provider/DNS sandbox policy is still a release prerequisite.

## 2026-11-19: WED-375 canonical grant snapshot is preparation only

Use one owner-scoped query joining the MCP connection and canonical capability
grant for runbook preparation. Never select credential values. Require exact
account/provider/descriptor projection, healthy unrevoked grants and a supported
approval mode; reject ambiguity rather than selecting an account implicitly.
Bind current connection/grant identities, epochs, scopes, approval mode, account,
selected contract and arguments in the v2 request hash. Revalidation reloads
current authority but is not an atomic execution reservation or an approval.
The generic empty execution registry stays unchanged. No runtime/provider path
is enabled. Durable approved dispatch and authenticated AFP results remain open.

## 2026-11-19: WED-375 exact tool preparation and closed contracts

Tool preparation belongs inside the existing dispatcher. It selects one exact
owner-registry tool/capability and validates both input and structured output
against a versioned descriptor contract. Natural-language capability inference,
text-as-JSON output fallback and allow-all missing schemas are excluded.
Unsupported schema keywords/types fail closed; resource bounds are checked
before recursive parsing. The prepared value retains no credentials and grants
no authority. Current private-review approvals still cannot execute tools.

The canonical Db tool execution registry is currently an empty stub, introduced
in 02faaf6fb. Do not bypass it by silently treating MCP connection rows as action
authority. Restoring it affects existing non-runbook dispatcher callers and needs
explicit health/revocation/approval/account/credential regression coverage.
Durable reservation, live policy recheck, transport ceilings, unknown-outcome
handling and authenticated AFP result persistence remain separate work.

## 2026-11-19: WED-375 approval permits private continuation only

Runbook review decisions use the existing authenticated /actions/decision route.
The owner must match the authenticated actor; approvals require a recent session,
an exact instance revision and proposal target, and current enabled/autonomy
policy. Runbook requests never enter the generic external-action executor.
Rejection remains available after a definition is disabled.

The encrypted decision AFP, canonical approval trace, provenance, instance
transition, existing audit projection update and replay receipt commit in one
owner-locked transaction. An exact retry returns its original decision; changing
the target, revision or choice cannot reuse it. Missing pending audit projections
roll back all writes. Rejection cancels the run and outstanding follow-ups.
Approval advances only private preparation. Emit and Complete require the saved
approval evidence; provenance hashes the actual verified decision content.

Decision Queue presents explicit approve/reject confirmations and the saved
review status. Stale responses require refresh, and account switching clears
private previews and confirmations. No live inference, provider dispatch,
send, publish, booking or external retry authority is introduced.

## 2026-11-18: WED-375 private starter review gates

Reuse the existing action AFP, approval_surfaces builder, action audit projection
and ApprovalReviewSummary in Decision Queue. A Runbook review is a proposal,
not an external action capability. Its verified Transform/Draft receipt is the
only payload source; owner locking makes action, waiting trace, provenance,
instance revision and gate receipt atomic and replay-safe. Latest enablement and
autonomy restrictions apply before new proposals. Cancellation withdraws the
pending audit projection while retaining immutable private evidence.

The encrypted action holds a bounded preview of the proposal. The audit table
holds references and presentation metadata without draft bodies. Authenticated
activity reads the verified private action to render the preview. No new queue,
approval HTTP route, live provider or send/publish/retry adapter is introduced.
Approval consumption/resume and external execution remain separate open executor
and authority work; a review receipt never satisfies an action grant.

Calendar comparison uses explicit offset-aware times, a bounded travel buffer
and a named priority; candidate alternatives are checked against all supplied
events, with external availability explicitly unverified. Run-sheet comparison
consumes the existing WeddingRunSheetProjectionState, checks scope and revision
history, and preserves optional canonical timing/duration fields. It neither
publishes changes nor grants viewers access. Quote drafts must reproduce the
registry questions exactly. RSVP drafts require pending attendance and recorded
reminder permission before any provider reservation. Generic information-gap
questions allow only reviewed fact fields and bind their answer to the emit step.

## 2026-11-18: Runbook model budgets reserve before provider calls

Runbook model spending is limited by a revisioned, encrypted owner policy:
UTC-day account totals, UTC-day totals per Runbook, and lifetime instance totals.
All limits default to zero. A trusted internal setter owns configuration; no
HTTP route, definition, evidence packet or model can supply spending authority.
The existing owner transaction lock serializes policy changes and reservations.

Each model reservation binds the policy reference, Runbook and maximum permitted
cost including possible escalation. Its existing immutable result is settlement:
observed usage is charged even for failed or cancelled work, unknown attempts
retain their ceilings, and missing results retain the whole reservation. Unknown
spend remains charged across midnight. Known usage is assigned to the reservation's
UTC day; lifetime instance usage never resets. Provider ceiling violations block
further account model calls pending reconciliation. Limits never erase usage.

Exhaustion produces WaitingForBudget, with no provider call or completed step.
Activity exposes bounded budget totals and the UI labels the pause. Explicit
internal resume checks revision, enablement and current capacity; the executor
rechecks under lock before reserving. Resumption grants no execution authority.

This is the Runbook spending domain, not a replacement for the existing shared
provider funding/billing controls. Live inference remains disconnected until
owner resolution, provider-enforced cost bounds and shared funding integration
are verified. Legacy reservations without budget bindings fail closed for new
spending; uncertain/over-ceiling reconciliation is intentionally not automated.

## 2026-11-18: Model calls use durable reservations and private draft receipts

The internal model executor accepts only classify/reason/draft and only the
immediately preceding verified Transform receipt. Raw Read bodies, caller facts,
credentials and arbitrary selectors are excluded. Requests carry a versioned
reusable prefix, an owner/schema/model-scoped cache key, strict JSON schema,
bounded evidence, output tokens and per-attempt cost ceiling. There is no live
provider implementation, route, event-hook dispatch or credential access yet.

Reservation commits before calling the injected provider. Finalization uses a
new owner transaction, checks current state/enablement, and atomically persists
result, trace, existing action provenance and any instance advance. Concurrent
or crash-interrupted calls remain pending reconciliation and cannot spend again.
Cancellation, disable and account deletion win over a late provider response.

Only well-formed low-confidence output can trigger one policy-permitted Luna to
Sol escalation, within declared retries and remaining step cost. Other failures
are terminal for this instance and preserve a replayable receipt. Timeout and
provider-error usage is explicitly unknown: the reservation ceiling is retained,
not misrepresented as known zero spend. Trace counters sum observed responses;
the hashed result contains every attempt and its usage-known flag. Account and
runbook-wide budget reservation, live BYOK/shared inference routing and provider
cache effectiveness remain separate uncompleted integration/release gates.

Model-produced draft fragments cannot name recipients or routing. The runtime
builds a full private AFP draft envelope addressed only to its owner, with
requires_approval=true and approval_state=not_requested, inside the encrypted
result receipt. The provenance output hash binds evaluation and the draft AFP.
It is not published as an action or approval request. Completion requires the
actual applied model receipt and matching trace, not a claimed output reference.

## 2026-11-18: Quote category findings are not commercial completeness or send authority

FindQuoteGaps shares the exact frozen normalized-quote resolver with
ReviewStoredQuote and uses the existing generic/venue category registry. Required
categories are bounded, alias-resolved, deduplicated and sorted; unknown categories
or registry versions fail closed. Findings reference structured source paths and
distinguish absent facts, uncertain/excluded facts and recorded facts. Recorded
means presence with recorded evidence, not verification of the complete offer.
Tax and quotation-validity fields use their existing normalized contract slots.

At most three candidate questions come from registry templates, never vendor
labels or prose. This is an internal transform result, not a clarification draft
or permission to send. The unchanged quote_missing_items starter still stops at
its Draft step; private review emission and completion cannot skip that step or
the later approval. No new provider calls, approval grants or execution routes.

## 2026-11-18: Runbook quote review consumes a frozen normalization

ReviewStoredQuote resolves normalised_quote_ref only inside the owner-scoped
Read evidence packet. It accepts the existing quotation wrapper and validates
NormalisedQuotation through the quotation module. It does not normalize raw
vendor text, fetch replacements, or accept an inline event quote as a substitute
for a missing referenced record. Duplicate references, invalid dates, unsupported
schema/context and oversized quotes fail closed. Findings retain the material
fingerprint and recorded lifecycle/validity, with no clock-dependent expiry claim.

The standard private review projection summarizes evidence requiring review.
No availability confirmation, booking/payment authority or provider action is
inferred from any quotation lifecycle. The vendor starter's full Documents and
separate booking approval acceptance remains open; this is its review dependency.

## 2026-11-18: Review emission is an AFP projection, not action approval

Runbook Emit currently supports only proactive_suggestion reviews immediately
following a verified deterministic transform. It uses the existing AFP content
contract in the owner's signed/encrypted ledger, with no action payload, approval
grant or provider dispatch. Draft/approval-dependent operations, arbitrary output
selectors, follow-up emission and required-fact emission remain unavailable.
The generic trusted local-result API still rejects Emit; only the dedicated
emitter may atomically append its suggestion, provenance, trace and revision.

Completion resolves a real emission receipt and hash-matching suggestion before
populating instance.outputs.review_ref. A claimed output reference or completed
trace alone cannot satisfy that business criterion. Multiple review emissions
are rejected as ambiguous by completion until a richer selector is designed.

Activity exposes only titles, deterministic summary lines and source references,
not raw evidence or answers. Existing Runbook controls in Fleet/Decision Queue
render these as escaped, read-only findings, including completed instances. They
do not create a separate task/approval queue or provide execution controls.
Definitions and source evidence remain frozen; latest disable blocks fresh work,
while exact historical retries return their original receipt.

## 2026-11-18: Runbook transforms produce review data; retention removes only derived outcomes

Eight deterministic review operations consume selected, typed facts from the frozen
owner-private Read receipt and accepted answers for the same step. They do not
read live replacement facts or dispatch actions. Missing/conflicting facts and
unsupported calendar/quote/runsheet projections fail closed. Budget arithmetic
uses checked integer minor units and rejects mixed currencies or absent targets.
Results, provenance, step trace and instance advancement share one owner transaction;
exact retries return the original receipt, including after later disable/completion.
These internal executors remain disconnected from automatic execution.

The false-default OMNYID_RUNBOOK_RETENTION_ENABLED flag reuses the existing
allowlisted shared maintenance pass. Only derived proactive_outcomes rows with
verified owner-private receipts can expire after 30 days, at most 100 per pass.
A later regret extends retention. Immutable private evidence, traces, definitions,
approvals, dedupe receipts and account quotas are retained; account erasure still
removes account data. More than 4096 outcome receipts fails closed pending a
separate archival/indexing design. Retention never trusts a generic outcome row's
claimed runbook key as deletion authority.

## 2026-11-18: Wedding Sprout is bounded assistance, not a plan-data retrieval channel

Wedding Sprout uses the server-held OpenAI credential only after authentication,
the existing per-user daily limit and the shared USD 50 weekly funded-inference
cap. The client does not choose an authoritative wedding or account identifier.
No ledger, contact, message, document, email address or other account content is
placed in its prompt. Deterministic request gates reject other-account and
non-wedding requests before inference, and the model must return an explicit
Wedding scope marker. Suggested writes remain staged navigation/draft fields and
are never executed by the assistant response.

Browser Wedding mirrors also never fall back to legacy unscoped keys. Before a
session resolves they use a separate anonymous namespace; authenticated mirrors
use the immutable account id. Importing an anonymous draft must remain an
explicit reviewed action.

## 2026-11-12: Bulk celebrant outreach preserves active capabilities

Bulk preparation reuses the existing vendor-scoped celebrant consultation
grant. It does not create a second calendar token or celebrant CRM. A batch may
contain 1-100 distinct active Celebrant IDs and skips an active/exchanged link
by default. Replacement remains an explicit single-celebrant action. The
server locks the vendor identity so concurrent first-link requests converge on
one grant. Plaintext bearer URLs are returned once for manual outreach and are
never stored in events, analytics or an ordinary export. Wedding-date
availability stays under the independent vendor-special slot authority until
a separately scoped combined entry experience is approved.

## 2026-11-12: Wedding membership grants a scope, not another account

Two partners remain independently authenticated. Active membership resolves a
canonical owner/plan/workspace tuple for shared Wedding records, while personal
messages, diary, contacts, databases, files and AI memory remain account-only.
Contacts cross the boundary as encrypted, selected-field snapshots. Shared AI,
search, cache, export and live delivery must resolve the same server-side scope;
visual Wedding context and prompt instructions are not authorisation.

## 2026-11-10 — Quote models extract evidence; deterministic code calculates money

- The public venue quote tool may send proposal text to the configured model
  only after the visitor selects **Analyse quote** beside an explicit
  processing disclosure. Paste, manual entry and comparison alone remain
  browser-local.
- The model returns typed raw facts plus exact contiguous source snippets. The
  server rejects unsupported values and ungrounded suggestions. It never
  supplies arithmetic used as authority.
- Per-head multiplication, minimum-spend floors, service-charge assumptions,
  overtime and GST are calculated by deterministic browser code with a visible
  formula. A component subtotal cannot populate the whole-package amount.
- Public extraction is bounded by request size, persistent burst/day limits,
  the shared funded-inference gate and a USD 50 weekly maximum. Cost records use
  a unique operational reference rather than a prompt-derived fingerprint.
- The public server does not persist proposal text or structured extraction.
  A bounded browser cache stores structured output by a one-way content digest;
  analytics receives none of the quote text, values or results.

## 2026-11-09: Public analytics and private Wedding statistics require separate consent

Public Wedding analytics is optional and false by default. Essential public
tools never depend on that choice. The consent controller honors Global
Privacy Control and Do Not Track and activates both the bounded first-party
measurement script and Ahrefs only after an Analytics opt-in. Ahrefs remains a
separate third-party processor; cookie-free does not mean anonymous.

Signed-in product statistics use a separate, unticked, wedding-scoped choice.
Only durable content-free AFP event types may project into the operator growth
tables. Plan/message contents, monetary values, guest counts, files and vendor
choice remain excluded. Withdrawal removes the plan-level growth projection
and rebuilds affected aggregate rollups. It does not grant administrators
access to private Wedding content.

Adding the consent controller changed the byte-pinned public Vendor Image
Licence document. Its version and digest therefore advance together; existing
receipts retain their recorded version while new photo submissions must consent
to the current bytes.

## 2026-11-09: Missing Limited Specials evidence remains actionable, not unavailable

Limited Specials treats an empty result or temporary discovery failure as
unknown availability. The map stays open and lets the couple select a directory
vendor and prepare the existing reviewed, approval-bound enquiry for the chosen
date. It does not create a booking, hold or availability claim. Discovery and
special-enquiry JSON requests use the shared authenticated `bodyJson` API
contract so the server receives an explicit JSON content type.

Invite Proposals location suggestions are a bounded local index of Australian
cities/regions plus locations derived from the current vendor directory. Every
choice includes a state to disambiguate repeated suburb names. The suggestion
index is navigation assistance only; the saved wedding location remains the
existing account-scoped AFP context fact.

## 2026-11-09: Limited Specials release authority and vendor portal reuse

The owner explicitly accepted and authorised the Limited Specials release in
WED-347. A literal `*` is therefore an allowed production cohort value only
while the corresponding management or discovery feature flag is also true.
It does not bypass authentication, verified ownership, tenant scope, rate
limits, revisions, capability expiry or revocation. False remains the default
for a missing or disabled flag.

Vendor acquisition keeps the shared account and verification service but uses
the bounded `vendor` verification experience. A verified vendor-source login
returns to `/workspace/vendor.html`; it does not enter generic study onboarding.
The management portal is a shell over the canonical claim, owner profile,
licensed photo, special-date, proposal, conversation and quotation authorities,
not another vendor CRM or ledger. Field-level publication revisions remain a
named follow-up rather than an unsupported first-release control.

The public venue quote decoder is deterministic browser code. Proposal text and
local text files are not uploaded; missing terms remain unknown, pasted-field
suggestions require an explicit Apply action, and the result describes stated
differences rather than recommending a venue.

## 2026-11-09: Quote recovery references messages; Guest Coordination projects existing authorities

WED-346 keeps quote uploads in the existing Documents and quote-intelligence
pipeline. If an inbound vendor email or Agent message was not recognized, the
couple may append a `wedding_vendor_quote_source_classified` AFP record that
references the original message. It does not copy the body or create a second
quote document. Reading and comparison remain projections of extracted,
source-linked artifacts.

The RSVP/seating continuation presents Guest Coordination as a joined
experience over the current RSVP, guest, Family Boundaries and seating AFP
authorities. Deterministic rules own deadlines, entitlements, capacity and
reminder eligibility. An LLM is reserved for ambiguous text or an explicitly
requested diplomatic draft, which remains source-referenced, metered,
revisioned and approval-bound.

## 2026-11-01: Family requests remain drafts until an explicit server transition

Couple-captured Family requests are AFP drafts, not decisions or pending
reviews. They enter the review queue only through an authenticated,
tenant-scoped, version-checked and idempotent submit command. Submission
re-evaluates the latest active server-side Family rules and may produce pending,
auto-blocked or expired state; it never changes a guest, invitation, RSVP,
budget, seating or vendor record.

Withdrawal uses the same command boundary, requires explicit confirmation in
the couple UI and is terminal. Its receipt contains lifecycle and audit
references but no copied guest or private-family content. This preserves one
canonical Wedding ledger while keeping draft intent out of actionable queues.

## 2026-11-01: Meal replacement and reviewed guest import stay content-minimal

WED-313 keeps Plan and RSVP on one revisioned, couple-only
`wedding_meal_choice_catalogue` AFP object. It accepts only reviewed structured
arrays from venue quotations, vendor conversations and run sheets; it never
promotes prose into a meal option. Replacing an option already used by an
attending response requires confirmation, but its audit metadata carries only
removed labels, an affected count and bounded opaque response references. It
does not copy guest names, selected answers, dietary facts or allergy facts.

Reviewed guest-list table imports extend the canonical Family ledger rather
than creating an import store. Invitation-group labels, family group,
allocation and valid request deadlines may project into households. Contact,
address, dietary, allergy and private-note columns are deliberately ignored.
Parser, quarantine and human-review controls remain upstream of this
projection.

## 2026-10-31: Meal choices are confirmed AFP evidence, not inferred guest facts

WED-306 introduces one revisioned `wedding_meal_choice_catalogue` in the
existing Wedding ledger. The projector may offer options only when a venue
package, quotation, vendor conversation or run sheet contains an explicit
structured meal/menu array. It does not turn prose into menu facts. The couple
must confirm the current options before an RSVP setup containing meal choice is
saved; manual entry uses the same event and source metadata.

Guest meal selection references this catalogue. Dietary, allergy and
accessibility answers remain separate sensitive records and are never inferred
from the selected dish. Family Boundaries continues to govern canonical guest
and invitation changes rather than owning another guest store. Its collapsed
card is a projection of pending requests and household records, with the
existing AFP-backed rule/request controls disclosed in place.

## 2026-10-30: Saving RSVP setup is not publishing an RSVP invitation

WED-303D stores the selected event, response deadline and controlled question
configuration as a versioned `wedding_rsvp_setup` object in the wedding's AFP
ledger. The existing Guest projection remains authoritative for people,
households, event invitations and entitlements; the setup object does not copy
guest contact details or private response answers.

The setup surface may preview the exact saved household invitation scope, but
its save action has explicit `sends_invitation:false` and
`creates_capability:false` metadata. Creating or rotating a protected public
capability and sending it remain separate, confirmation-gated actions. This
keeps preview and editing safe while the public RSVP rollout flag is false.

## 2026-10-30: RSVP capabilities are household-scoped and operationally separate from run-sheet shares

WED-303C follows the proven run-sheet security pattern but does not reuse its
table. A run-sheet grant binds saved-view revisions and record IDs; an RSVP
grant binds one account, wedding plan, response workspace, household and a
bounded set of invitations. Generalising the former would weaken both schemas
and make cross-household errors easier, so migration 0127 adds a content-light
RSVP-specific operational index.

The browser receives 256 random bits only at grant creation or rotation. The
database stores only the SHA-256 digest. AFP lifecycle events record the opaque
capability ID, exact scope, expiry and bounded open count, never the bearer or
its digest. Opening reprojects current invitation-safe names and entitlements
from the owner's existing tenant AFP ledger; private contact, dietary and
accessibility fields are not copied into the grant or public response.

Create and regenerate remain unavailable unless
`OMNYID_WEDDING_RSVP_PUBLIC_ENABLED=true`; list and revoke remain available so
an operator or couple can inspect and close grants after disabling rollout.
Invalid, expired and revoked tokens share one response shape. The flag remains
false. WED-303D/E must add controlled question entitlement and the public guest
surface before any rollout decision.

## 2026-10-28: Provider acceptance, delivery and tenant persistence are separate evidence

WED-286 never treats an accepted or queued Email Sending response as mailbox
delivery. Provider acceptance, controlled-mailbox receipt with headers and the
single tenant AFP event are three independently recorded observations. A
literal Email Routing rule must not be created until the exact Worker deploys
successfully. If deployment is denied, restoration means making no route
mutation and proving the before/after inventories are identical.

Provider complaint and bounce synchronisation is disabled until the complete
outbound configuration is ready. It stores only SHA-256 digests of recipients
and provider record identifiers, is idempotent and blocks automated resend.
Ingress creates recipient-X25519-encrypted, signed tenant AFP events; it does
not add a server-held decryption wrapper. Policy V2 and all relay flags remain
false until the existing review criteria pass.

Worker deployment and Email Routing are separate control-plane mutations. The
account-scoped routing token may deploy the reviewed Worker, but a literal
address rule is added only for a registered window and removed during
restoration; catch-all stays Drop/Disabled. The deployed but unrouted Worker is
not evidence of an enabled relay. Staging fixtures may remain for the unfinished
controlled-mailbox reply, but their password and recipient private key never
enter source or committed evidence.

An inbound event addressed to a vendor's `omnyid.com` mask is the couple's
enquiry in the vendor tenant. It must not be projected as a vendor reply in the
couple's Response Queue. That projection remains blocked until exact
`mail.omnyid.com` couple-mask and active relay-thread correlation exist.
Expired raw-envelope quarantine ciphertext is destroyed in bounded batches;
the recipient-encrypted AFP event remains canonical. Gateway HMAC rotation
accepts one active and one previous key, rejects every other key ID, and keeps
the prior pair only for the reviewed overlap/rollback window.

## 2026-10-27: Human evidence belongs to a source and hosted environment

WED-285 prepares the existing email/quotation release, per the user's explicit choice. It does not
start WED-277 or authorise deployment. Every workbook report now names its reviewed commit and hosted
URL. Both must match the current frozen candidate; old local records remain visible but cannot pass
by changing the top-level SHA. Final sign-off also binds source, runtime and hosted context. New
exports use v3 while retaining the v2 browser storage key to preserve earlier draft evidence.

The candidate packager requires clean source and an expected full SHA. Git supplies the archive and
workbook assets; the manifest records their hashes and attached evidence hashes. It does not promote
logs into test results, infer a deployed version or supply human approval. Frozen source packaging
happens after the final commit and creates external artifacts so it does not change the reviewed SHA.
A published source candidate is distinct from hosted review readiness and release eligibility.

## 2026-10-27: Dark practice shell reads scoped, rebuildable indexes

WED-276 consumes the WED-275 contracts through an authenticated read-only bootstrap. An exact account
allowlist and the practice flag are both required. A repeatable-read transaction loads current
membership and selected-practice client grants; the pure projector applies role/capability ceilings,
expiry, revocation and the full owner/plan/thread identity before exposing summaries or priorities.
Responses are private/no-store. Over-limit portfolios fail closed rather than silently miscounting.

Migration 0122 adds empty directory, membership and per-subject client indexes. They contain source
event references and strict summary fields, not Wedding messages or a second event history. WED-277
must implement authoritative AFP writers and source-reference resolution before any live allowlist.
The SQL rows alone are not evidence of an owner-authorised source event. There is no public write API
or inferred grant backfill. Rollback disables the flag and retains these additive rebuildable tables.

The isolated `/workspace/practice.html` entry reuses A2UI for a typed server-selected card. Navigation
is conventional HTML. Existing couple navigation gains only an entitlement-gated entry. Personal,
personal Wedding and practice contexts are explicit; client links bind the full plan tuple. No
summaries persist to local storage. Access rechecks precede Back restoration, errors clear detail,
and abort generations reject obsolete requests. Thirty-second revalidation is not push revocation;
source-event and websocket invalidation remain required by WED-277/WED-283.

## 2026-10-27: Practice authority intersects membership and client grants

WED-275 adds template-neutral strict contracts under `src/practice/`, without routes or persistence.
Each client remains an ordinary Wedding plan. `PlanRef` explicitly names owner account, logical plan
and existing AFP thread; current owner-only thread access must not be broadened to accept a caller's
owner ID. WED-277 must resolve that tuple and the current grant state server-side.

Practice roles are ceilings, not grants. Client access intersects current membership capabilities,
current plan collaboration capabilities, exact context, expiry/revocation and both authority
revisions. Vendor authority is bound to the exact addressed resource. Sensitive resources are
separate capabilities. Every read surface, including a cached summary, must reauthorise; a generic
index count or approval prompt cannot disclose hidden activity.

Existing quotation, money, immutable revision and validated closure contracts remain canonical.
New practice links refer to those events rather than introducing another quote or booking model.
Payment tracking additions stay in the source plan and execute no payment. The executable registry
uses the repository's snake_case AFP kind convention plus `practice.event.v1`; the original dotted
names in the product specification remain illustrative.

No schema migration or runtime flag is added in this slice. Pure contract checks are not evidence
that transactional grant persistence, websocket invalidation, expiry jobs or reference resolution
already exist. Their integration remains required before any professional route is exposed.

## 2026-10-18: AFP signatures survive PostgreSQL timestamp normalisation

AFP signing canonicalises parseable timestamps to UTC at PostgreSQL-compatible microsecond
precision before signing. This preserves timestamp integrity while ensuring the same signed bytes
are reconstructed after PostgreSQL changes RFC 3339 spelling or rounds sub-microsecond input.
Verification retains the prior exact-timestamp and storage-hint forms for compatibility, but all
new signatures use the canonical form. Live disposable-Postgres capability tests must exercise the
persisted approval path; an in-memory signature check is not sufficient evidence.

## 2026-10-18: Personalisation transplants preserve current quotation and mail boundaries

WED-187 is already an ancestor of the advanced WED-215 branch and `git cherry` reports no missing
committed changes, so no commit is cherry-picked and no worktree is merged wholesale. The dirty R10,
R11, and R12 work is re-expressed as bounded features: result-only Wedding Understanding import,
operator-reviewed evidence-bounded venue enrichment, and plan-private vendor preference signals in
the current home/search registry. Comparison cards always remain alongside outreach state, refresh
approved photos from the current directory, reserve full card width for names, and derive saved
recommendations from checked evidence. Feedback may add only known-vocabulary, nice-weight inferred
facets; a must-have still requires explicit user confirmation.

Production photographer data remains operational data, not application source. The verified Oracle
projection is 93 distinct photographer vendor IDs and 441 attributes; no corpus, seed, importer, or
duplicate write is added or run.

The WED-187 Cloudflare mail patch is not accepted as written. Current official Cloudflare Email
Service material accepts both scalar and array recipient forms, while the main API reference and
multi-recipient contract use an array. More importantly, the generic AFP SMTP gateway cannot infer
that every outbound message is vendor mail. Vendor relay therefore does not intercept it, the
Cloudflare inbound shared secret remains a readiness requirement, and transactional account mail
may not consume vendor-relay credentials. `OMNYID_VENDOR_MAIL_ENABLED` and ranking policy V2 remain
off until their existing independent evidence gates pass.

## 2026-10-18: Vendor response channels converge only after exact transport proof

Approved Gmail replies become quotation responses only when both the sender equals the approved
recipient and `In-Reply-To`/`References` names exactly one durable clarification Message-ID. Sender,
subject, body prose, and the legacy outreach fallback are never quotation authority. The matched
body and safe attachments become one deterministic tenant-private source; attachments reuse the
existing signature/active-content policy, ClamAV, quota, storage, image OCR, and source preparation
boundaries. Unsupported binary extraction remains review-only rather than decoding DOCX/PDF bytes
as text. An unavailable scanner or ambiguous/expired/revoked/stale grant creates no canonical fact.

Ciphertext-only claimed/federated AFP remains encrypted in transport storage. Its receipt is a
`delivery_accepted` event only. An authenticated owner client may converge decrypted canonical
plaintext only when its complete fingerprint, response identity, claimed-Agent attribution, and
grant/quotation/projection binding match the previously verified signed routing metadata. Email,
portal, and AFP then share `quotation.vendor_response.v1`: exact material/source duplicates append
only a channel-reconciliation receipt, while a material change requires a parent-linked successor
and user review. No transport state is commercial acceptance, booking evidence, or payment
authority. Both email reconciliation and relay remain independently release-gated and disabled.

## 2026-10-18: Vendor revision uploads are immutable capability-bound sources

A secure-link vendor may attach one quotation revision only when the active grant permits
`submit_revision`. The server derives owner, vendor, grant, thread, quotation/version, projection,
source, attachment, and response bindings from the transaction session; multipart fields cannot
assert them. A deterministic session-bound source makes exact upload retries idempotent and rejects
a different replacement under the same link. The final canonical response reloads that private AFP
source and adds its source/attachment references server-side.

Raw files use the existing owner-scoped attachment store and quota. Public untrusted uploads fail
closed unless the existing ClamAV boundary returns a clean result. A small policy layer permits only
PDF, DOCX, PNG, JPEG, WebP, and text, verifies file signatures, and rejects encrypted PDFs, PDF
active actions, OOXML macros/embeddings, and oversized input. It is validation policy, not a parser.

DOCX and text-bearing PDF preparation reuse the browser Mammoth/PDF.js utilities already shipped
by OmnyID; images reuse the shared server OCR boundary, and text reuses shared readability source
planning. Prepared text then enters the same quotation normalisation helper, LLM fallback ladder,
registry, exact-excerpt validation, usage receipt, and manual-review fallback as authenticated
ingestion. Extraction never promotes a vendor statement automatically: the immutable source joins
the existing response review proposal, and only the existing authenticated quotation review/
normalisation policy may later append a successor. Replay then makes prior comparisons, decisions,
and version-bound invitations stale without mutating historical quotations.

## 2026-10-18: Secure-link vendors are capability-attributed, never Agent-impersonated

The optional quotation response portal accepts only fragment-carried capability tokens,
exchanges them into the existing short-lived HttpOnly transaction session, and derives
all vendor, recipient, grant, quotation, channel, timestamp, response, and receipt
identity on the server. A submission becomes one tenant-private AFP response plus a
review proposal attributed to `capability://quotation-response`; it explicitly does not
claim a vendor-Agent signature, user acceptance, booking, or payment. The scoped
session stores only canonical response fingerprint and receipt identity so exact retries
return one durable receipt while materially different replays fail closed.

## 2026-10-17: Quotation intelligence is deployed dark until evidence gates pass

The generic quotation engine, authenticated AFP persistence, review, comparison,
clarification, closure, and vendor-context boundaries may be present in the Oracle
runtime before staged-release evidence is complete, but every independently
controlled capability remains disabled. Compose supplies the versioned release
gate and all feature flags with fail-closed defaults. No environment request can
enable a capability without a verified evidence digest and a verified readiness
report. This keeps the deployed contracts reusable by Wedding and future OmnyID
templates without claiming that hosted extraction, sending, or recommendation is
ready.

## 2026-10-13: Wedding upgrade remains a one-off payment entitlement

The AUD 39 OmnyID Wedding upgrade uses Stripe Checkout `mode=payment` with a one-off Price. The signed paid Checkout completion, bound by server-set session metadata, is the entitlement source and persists `active` rather than Stripe's transient Checkout Session `complete` status. `subscription_data` is deliberately not supplied unless a future recurring Price explicitly changes this product to a Stripe subscription.
# Decisions

This file records project architecture and coordination decisions. It is
project truth, not a running diary.

## 2026-10-14: Gmail remains temporary continuity transport while relay is disabled

The owner instructed the existing Gmail wiring to remain live because the
Cloudflare Email Routing control-plane API is currently unavailable. This
preserves the existing flow only; it does not enable the new relay or permit
Gmail as a vendor-relay fallback. Relay configuration defaults disabled, and
Cloudflare/DNS/routing state remains untouched until the inventory and security
gates are complete.

## 2026-10-14: Wedding draft provider order is Cerebras, Mistral, Anthropic

The platform-funded wedding vendor draft route attempts configured providers in
this order: Cerebras, Mistral, then Anthropic. A provider failure or invalid
structured response proceeds to the next provider; only a final failure uses
the existing deterministic, review-before-send template. Provider selection is
limited to this wedding draft path and does not alter Master Agent/BYOK routing.
Each successful call records its actual provider in the existing tenant-scoped
usage ledger.

The configured Cerebras account currently exposes `qwen-3.8-27b` and
`gpt-oss-120b`; the default is `qwen-3.8-27b`. Authentication works, but a
minimal completion returned HTTP 402, so the owner must add funds or enable
usage before Cerebras can produce drafts. The supplied local environment does
not currently contain a parseable `MISTRAL_API_KEY` or
`OMNYID_MISTRAL_API_KEY`, so Mistral cannot yet be deployed as the second
provider.

## 2026-10-14: Cloudflare inventory is partially captured and Email Sending is entitled

The updated user-owned Cloudflare API token can read routing rules, the exact
catch-all, and destination addresses. It still receives `403/10000` from the
routing-status and DNS-export endpoints, so the required pre-change inventory
is incomplete and routing/DNS must remain untouched. A deliberately invalid,
content-free request to Email Sending returned `400/10001`, not `403/10105`;
the account is entitled and the token has Email Sending permission. This is not
authorization to enable the relay or send test mail before the remaining
security gates.

## 2026-10-13: Wedding vendor relay uses a mail subdomain and isolated providers

Wedding masks use `@mail.omnyid.com`; Cloudflare Email Sending is primary and
Resend is fallback. The wedding path must not select Gmail OAuth, Gmail SMTP,
or any user mailbox. Cloudflare inbound remains a dedicated catch-all Worker,
but its rule and DNS may not change until an exact pre-change inventory and
rollback payload have been captured. Live relay sending is disabled until the
relay security and provider gates are complete.

## 2026-10-12: Eager Solid computations must follow their reactive sources

`createMemo` evaluates immediately. Any memo that reads another memo must be
declared after its source, especially in lazily loaded signed-in views. This
prevents persisted navigation state from turning an otherwise isolated view
into an application-wide temporal-dead-zone error boundary.

## 2026-10-12: Disposable vendor smoke data is silently scoped and purged

Artifacts explicitly marked as disposable vendor smoke fixtures are removed
only from the signed-in planner's matching local workspace. They never block a
live vendor search or expose internal fixture-cleanup instructions to users;
non-fixture imported artifacts remain untouched.

## 2026-10-09: Vendor photo removal has a fourteen-day reversible grace period

An owner removal immediately changes the asset to `hidden`, so it can no
longer appear in directory APIs or public image delivery. The stored WebP
variants remain for fourteen days, then a server-side purge worker removes all
three object variants before marking the record `removed`. This makes the
retention rule independent of a browser staying open and avoids immediate,
irrecoverable deletion from an accidental click.

## 2026-10-05: Mobile Wedding Decisions Require Explicit Confirmation

A phone-deck swipe only requests approval; it does not open the vendor
response workflow or execute an action. The couple must confirm in the deck,
which appends the existing privacy-minimised `decision_triage` event and moves
to the next unresolved card. Opening an agent reply draft remains review-only;
the established quote-reply send confirmation is the only path that can send a
vendor message.

## 2026-10-05: Master Agent Suggestions Do Not Preempt Their Result

The Master Agent always remains on the Search result after a direct command.
`suggested_view` may seed an available workflow handoff, but it does not
navigate away before the locally rendered result is visible. A rich encrypted
preview is decrypted in browser memory; if it cannot unlock, the UI renders the
response's safe summary and explicitly tells the user that the detailed view is
still locked.

## 2026-10-05: Command Previews Decrypt at the Client Render Boundary

An encrypted `preview_message` returned directly by the Master Agent command
endpoint is decrypted in browser memory before it enters the command-result
render signal. This uses the existing per-account E2EE key and never writes
plaintext to local storage or sends it back to the server. If the device cannot
obtain or use its key, the renderer retains its explicit unlock placeholder.

## 2026-10-05: Mobile Wedding Triage Is an AFP Projection, Not a Queue Store

The phone focus deck is a view over the existing wedding decision and quote
reply projections. Navigation is local view state; approve/defer creates a
privacy-minimised append-only `decision_triage` AFP event. Wedding deferral
also continues to use the existing `wedding_decision_deferral` path, so the
existing resurfacing policy remains authoritative. The deck cannot directly
send a vendor email: ready-to-send replies require the established confirmation
and send workflow.

## 2026-10-05: Agent Sessions Begin With Synchronisation

Every Claude or Codex session must start by reading `AGENTS.md` and the
canonical `.agent/` project-state files, then checking git status, recent git
history, relevant other-agent commits, machine-owned CI/build/deployment state
where available, and file-scope overlap against active tasks.

Every substantive session should finish by running the relevant tests/builds,
updating task state, recording architecture decisions, writing a concise
handoff, and committing with the task ID when working on a task branch and the
repo workflow calls for a commit.

## 2026-10-05: Separate Truth From Commentary

Agents must keep concise project facts in `.agent/PROJECT_STATE.md`, active
work in `.agent/TASKS.yaml`, architecture decisions in this file, and
conversational handoff notes in `.agent/HANDOFF.md`.

Validation status is machine-owned. Agents must not manually stamp build,
test, staging, deployment, or production health as passing in project-state
documents. Those states belong to GitHub Actions, GitHub Checks, GitHub
Deployments/environments, and runtime monitoring.

Authority map:

| Domain | Authority |
|---|---|
| Code | Git |
| Tasks | `.agent/TASKS.yaml` |
| Architecture | `.agent/DECISIONS.md` |
| Build | GitHub Actions |
| Tests | GitHub Checks |
| Deployment | GitHub Deployment environment |
| Production health | Health check / monitoring |
| Agent work notes | `.agent/HANDOFF.md` |

## 2026-10-05: Branches And PRs Are Agent Boundaries

Implementation tasks should not casually happen on `main`. Agents should use
task branches such as `agent/codex/WED-142` and `agent/claude/WED-143`, then
use PRs as boundary objects for cross-agent review.

The division of labor is situational rather than permanent:

| Work Type | Primary | Secondary |
|---|---|---|
| Architecture | Claude | Codex critiques |
| Implementation | Codex | Claude reviews |
| UX/frontend | Claude | Codex tests |
| Complex refactor | Codex | Claude architectural review |
| Tests | Codex | Claude examines missing cases |
| Security | Claude | Codex adversarial tests |
| Bug diagnosis | both independently | compare hypotheses |
| Final PR | Agent B | reviews Agent A |

## 2026-10-05: AFP Ledger Is Canonical

The AFP ledger remains the source of truth. UI surfaces are projections over
ledger and persistence state, not independent authorities.

Implications:

- UI state should be replayable or reconstructable from persisted facts.
- Agents should prefer appending facts/events over mutating historical records.
- Any derived view can be stale; the fix belongs in projection refresh,
  invalidation, or evidence sourcing rather than hand-editing project state.

## 2026-10-05: Task Ownership Prevents Agent Collisions

Every non-trivial task should have a single owner, lifecycle status, branch,
file scope, dependencies, and acceptance criteria in `.agent/TASKS.yaml`.

Agents may read other tasks, but should not rewrite another active task's
owned files or contracts without recording coordination in `.agent/HANDOFF.md`.

## 2026-10-05: Development Ledger Should Dogfood AFP

The long-term coordination system should become an AFP-compatible development
event ledger rather than a set of handwritten Markdown files. Agents should be
interchangeable actors against the same project protocol.

Useful event kinds include task creation/claim/completion, implementation
start, file modification, test execution, commit creation, PR creation, review
completion, build status, deployment status, and production health verification.

This should expose AFP weaknesses in ownership, conflicting writes, stale
state, approval semantics, provenance, and event projection while the product
is being built.

## 2026-10-05: Wedding Vendor Search Is Directory-First

`POST /wedding/vendor-search` accepts the optional, backward-compatible
`source_policy` field. `directory_only` returns immediately after the existing
vendor-directory pass with a receipt that records the directory count, skipped
paid calls, and whether a client-side suitability check should request the
single online-capable fallback. Absent or `online_capable` retains the existing
provider behavior.

The shortlist policy is pure and consumes the existing ranking output; it does
not introduce another fit score. It uses a stable material fingerprint,
canonical identity de-duplication, bookable-then-verify ordering, and explicit
verified-photo versus placeholder presentation semantics.

## 2026-10-05: Wedding MVP Uses Durable-First Projection Boundaries

Vendor outreach draft UI becomes editable only after its existing AFP draft
builder has been successfully appended. The active workspace receives quote
DecisionOS requests through the existing AFP save/refresh path; stable quote
identity and the persisted `idempotency_key` suppress duplicate projection on
refresh or reload. The temporary onboarding launch guard uses a
fingerprinted browser-storage record until comparison artifact fingerprints
are available as a first-class persisted projection field.

Sent wedding quote replies close their DecisionOS request by appending a
separate `decision_result` AFP successor. Active and resolved messages have
different stable idempotency keys, so closure never mutates quote history and
reloads cannot append either projection twice.

## 2026-10-05: Saved Model State Is Not Inference Health

The Master Agent model pill identifies a saved workspace configuration only; it
is not a connectivity or provider-health claim. When a command falls back after
a saved configuration cannot yield a usable response, the server sends explicit
`model_configured` fallback metadata and the UI directs the user to test that
model instead of saying no model is connected.

Platform-funded wedding AI remains separate from user BYOK and direct Master
Agent queries. Wedding vendor outreach requires an explicit server policy,
enforceable daily request limit, and a tenant-scoped shared-tool usage receipt;
the route fails closed if any are unavailable.

## 2026-10-05: Oracle Vendor CSV Has a Stable Normalized Export Contract

The Oracle vendor CSV uses the persisted `wedding_vendors` fields
`vendor_id`, `vendor_name`, `category`, `service_area`, `website_url`,
`source_url`, and `status`. Its `photo_count` is intentionally derived from
the existing stable `(vendor_id, slot)` `wedding_vendor_photos` rows, rather
than duplicated on the vendor record. Migration `0096` creates
`wedding_vendor_directory_export` with those exact eight columns, preserving
the CSV contract without count drift.

The 2026-10-05 snapshot has no unrepresented source fields: 130 unique rows,
valid status values, and non-negative photo counts. Any future source fields
must be retained as evidence/provenance before an import is accepted; they
must not be silently discarded by a schema reshape.

## 2026-10-05: Google Vendor Photos Use the Authenticated API Fetch Path

Google Places photo URLs remain same-purpose, server-side proxies; they are
not copied into Seaweed FS. Browser image elements cannot attach the workspace
Bearer token, especially when the API host differs from the static workspace
host. The comparison card therefore retrieves only the narrow, validated
Google proxy path via the existing authenticated API base, renders a temporary
object URL, and revokes it on cleanup. This preserves the server-side Places
credential boundary while retaining the existing truthful placeholder for a
failed image response.

## 2026-10-05: Static Docs Mount Is Deny-by-Format for Internal Sources

The Oracle Caddy container bind-mounts `docs/` for a small public static site.
That mount is also a deployment input and must not make operational Markdown,
TypeScript, SQL, review, or CSV files downloadable. Caddy rejects those
formats before static resolution at both the root and `/docs/` aliases.
Public HTML legal pages, static assets, and `/.well-known/security.txt` remain
available. Internal documents should be kept outside `docs/`; the deny rule is
defence in depth for an accidental staged file.

## 2026-10-06: Wedding Quote Decisions Are Pattern-Governed Server Projections

Wedding quote ingestion projects `wedding.vendor_quote_response@1` on the server at insert time and
repairs missed projections with a bounded five-minute reconciliation loop. Stable source and
decision identities, four explicit safety dates, append-only deferral/resurface events, and
supersession keep replay deterministic. A projection cannot reach DecisionOS unless the controlled
pattern verifier returns `VALID` or `VALID_WITH_OPTIONAL_GAPS`; malformed, stale, conflicting, or
unknown-pattern inputs append diagnostics rather than complete-looking cards.

The AFP ledger remains authoritative. Wedding Home and global DecisionOS are projections of the
same decision identity, and approval/send events must bind to the same immutable payload hash.

## 2026-10-06: Base Hosted Storage Is 1 GiB Free And 2 GiB Paid

New free accounts receive 1 GiB of hosted storage. An upgraded account receives a 2 GiB base quota.
The existing explicit storage add-on remains a separate 10 GiB increment. This is account storage,
not Oracle VM RAM allocation, and the server billing policy is authoritative over UI copy.

## 2026-10-06: Dependency Exceptions Must Be Unreachable And Explicit

Rust CI ignores `RUSTSEC-2023-0071` only while `rsa` remains lockfile-only through disabled
`sqlx-mysql`; neither crate is in the resolved build graph and upstream has no fixed release. The
exception must be removed if MySQL is enabled or a fixed RSA version becomes available.

JavaScript audit findings without compatible upstream fixes remain visible release risks rather than
being hidden by force-downgrades or blanket audit ignores. The current TipTap moderate advisory and
`image-size` high parser denial-of-service advisory require security disposition before GA, even
though the wedding path does not invoke PPTX image parsing.

## 2026-10-06: Mobile Navigation Is A Global Application Control

The phone navigation trigger is mounted at the application shell rather than inside an individual
view. It opens one modal drawer with the same supported destinations as the desktop rail, preserves
feature-gated Study, PARA, and Runner visibility, and keeps wedding workspace navigation available
from every page. Wedding submenu intent is written to storage and the URL before the lazy wedding
route mounts, so cross-page navigation cannot lose the requested section.

The drawer owns focus trapping/restoration, Escape and backdrop dismissal, background scroll lock,
safe-area spacing, current-page semantics, and zoom-safe auto-fitting controls. Page selection closes
the drawer, moves focus to the workspace shell, and returns the viewport to the top.

## 2026-10-06: Decision Cards Share One Typed Native Contract

Wedding Planner and general DecisionOS decision surfaces use the `content.decision_card` model with
one of eight explicit patterns: Choose, Approve/Act, Compare, Notice/Decide, Clarify, Coordinate,
Review, or Record. Every card has exactly one primary action, evidence references, verification
state, honest unknowns, and optional recommendations only when reasons and evidence are present.

The native Solid renderer owns the shared anatomy and wedding/general theme variants. Surface
adapters retain domain-specific actions: wedding deferral continues to append its existing durable
AFP event, general queue actions open the source workflow, and mobile deck actions remain guarded by
the existing confirmation bar. Vendor comparison is a Choose card whose desktop hero reuses
`WeddingVendorChoiceCard`; this avoids a second comparison implementation and preserves the
authenticated Google-photo, availability, evidence, and approval-gated outreach behavior.

## 2026-10-06: Wedding Production Closure Fails Closed At Human And Hosted Gates

Ranking policy v2 is additive and default-off behind `WEDDING_VENDOR_RANKING_POLICY_V2`. Its pure
quality, sentiment, value, seasonal-cost, location, confidence, interleaving, and diversity helpers
may be exercised locally, but v2 must not become an active production policy until a sanitised active
Oracle corpus has at least 40 cases, two independent human judges, deterministic replay, all probes,
aggregate NDCG@3 improvement of at least 0.05, and no case regression greater than 0.15. The gate
evaluator enforces those conditions rather than treating synthetic tests as release evidence.

Automatic shortlist launches use a database uniqueness claim over tenant, plan, category, material
fingerprint, and ranking-policy version. Failed or stale claims are retryable; browser storage is only
a latency optimisation. Outreach draft and delivery cards rebuild from append-only AFP messages, and
the mobile vendor deck uses those persisted projections rather than inventing a second local truth.

Hosted canary, provider resilience, bulk catalog writes, the 14-day SLO window, accessibility and
usability sessions, staged rollout, and named sign-offs remain external or human gates. Local code and
fixtures cannot close them. Any future Oracle deployment must retain guard commit `a95514e` (including
`7e1880d`) in ancestry and meet the documented disk-headroom precondition.

## 2026-10-06: Oracle UI Builds Must Stage Their CSS Toolchain Configuration

`solid-ui/tailwind.config.cjs` and `solid-ui/postcss.config.cjs` are production runtime-build inputs,
not development-only files. Oracle staging must copy both alongside the UI source. A deployment that
updates component class names without the matching Tailwind configuration can ship correct markup
with no generated utility rules, making text and controls appear missing in production.

Seeded demo messages are bounded to one per tenant. Existing signed messages are not rewritten by a
database migration: redundant seeds are removed, while the retained seed is clearly labelled as Demo
in the presentation projection. New accounts receive one explicitly labelled seed from the server.

## 2026-10-06: Application Views Participate In Browser History

Primary application view changes push a same-origin history entry with both a typed history-state
value and a reload-safe `view` query parameter. Back and Forward consume `popstate` without pushing a
replacement entry. Existing query, hash, and wedding-menu state are preserved so browser navigation
does not erase contextual routes.

Vendor shortlist completeness and vendor visibility are separate concerns. A strict search still
runs one online fallback when fewer than three suitable candidates exist and records the remaining
shortfall, but every real source-backed candidate found so far is persisted and rendered. Search
notes expand inline from their source artifact and do not reroute the user to Documents.

## 2026-10-06: Vendor Rooms Are a Child Table; Room Photos Live in Seaweed FS

Rooms (spaces, packages, accommodation) are rows in `wedding_vendor_rooms`, each with its own
pricing label, optional `price_from_cents` / `minimum_spend_cents`, inclusions, and availability
note. `wedding_vendor_room_photos` stores image bytes by `storage_bucket` + `storage_key` in
Seaweed FS, with `photo_url` only for externally hosted images (exactly one must be set). This
differs from the Google-proxy vendor photos above because room photos are operator-supplied
files, not provider content. Vendor-reply facts (price, minimum spend, availability) are also
recorded in `wedding_vendor_attributes` with `authority = 'vendor_reply'`; unknowns stay
`unknown` rather than guessed. Directory/listicle pages (Easy Weddings, Wedlockers, Hitchbird,
etc.) are not vendors and were deleted from `wedding_vendors`; search-cache ingestion should
filter them out (not yet implemented, so they may be re-cached as hidden `custom_vendor_search`
rows).

## 2026-10-08: Wedding Vendor Claim Directory

Spec: `Documents/design/wedding planner/wedding-vendor-claim-your-profile-spec.md` (WED-160..172).

Every seeded `wedding_vendors` row starts `unclaimed`. A vendor claims it through the existing
workspace auth form (`source=vendor_claim`), which assigns a `vendor` role and a `vendor_listing`
plan with a 0 B private quota. Vendor-only accounts get no workspace provisioning. Owner edits live
in separate owner tables and never mutate seed rows, so provenance stays honest and revocation is
clean. Owner photos are public listing data in a `wedding-public` SeaweedFS collection.

Each newly live owner photo must refer to a server-recorded Vendor Image Licence Agreement receipt. The server
selects the agreement version and source-document SHA-256, records the claimant, timestamp, hashed client IP and
bounded user agent, and rejects acceptance by a non-claimant. The phone consent control stays disabled until the
vendor has scrolled through the agreement; this is an informed-consent guard, not merely a UI acknowledgement.

"Verified" requires an email-domain, email-code or admin check. Self-declaration alone shows
"Claimed by owner".

Couple↔vendor enquiries are `wedding_enquiry` / `wedding_enquiry_response` AFP messages,
encrypted and signed on the sender's device with keys generated in the browser. The homeserver
relays ciphertext envelopes with minimal routing metadata and never holds keys on anyone's behalf.
Lead Quality Score is computed on the vendor's device. `MessageSchema` is unchanged. `AgentCard`
gains only an optional `encryption_public_key_hex`.

When present, `encryption_public_key_hex` is part of the AgentCard's signed payload. Cards without
the field retain the original AFP-v1 payload, so an existing card remains verifiable; removing or
replacing a published encryption key invalidates its signature. A vendor AgentCard is bound to a
deterministic managed Agent ID for that vendor/account pair before it can be linked to the listing.

Couples enquire from a free account. Vendor tiers (AUD, incl. GST):

- Starter: free.
- Pro: $79/month or $790/year.
- Founding: $39/month or $390/year, locked for life, for the first 100 vendors or until
  2027-03-31.

The enquiry inbox is never paywalled.

## 2026-10-08: Wedding Home Mobile Triage and Planning Window

The mobile deck leaves native controls (buttons, links, and fields) to their own pointer sequence;
the surrounding swipe recogniser never captures those taps. A completed swipe locks to its initial
axis, follows the finger without transition, then animates beyond the card boundary before applying
the existing action. Cancelled gestures always return to rest without an action.

Completed or deferred mobile items are mirrored in account-scoped browser storage only after the
AFP triage save succeeds. AFP remains the authoritative history, while the mirror prevents a
successfully completed recommendation flashing back during a route remount or slow refresh.

The schedule chart's canonical range begins at `planning_started_at` recorded with the wedding date
and ends one day after the wedding. Project task lead-time templates provide deterministic displayed
dates until a user sets a task date; an explicit task date wins and remains editable. Demo/seed
review tasks are deliberately excluded from the couple-facing chart.

## 2026-10-08: Same-Host Staging and Strict Production Policy

Staging is a separate compose project on the Oracle host, reached at `staging.omnyid.com`, so it
shares disk, RAM and the Docker daemon with production and does not rehearse host-level failures.
Its services are prefixed `staging-` so they can never resolve to production's `postgres`. It runs
with fresh keys, no mail provider and no paid API keys.

Production runs with `OMNYID_ENV=production`, so unsafe startup settings fail closed. That policy
treats Gmail OAuth as enabled whenever a homeserver URL or session secret is set, so it effectively
requires a Gmail client id and secret; staging supplies inert placeholders. Release evidence comes
from the Oracle runtime and local tags, not GitHub Deployments, because no GitHub release is used.

## 2026-10-09: Vendor Owner Photo Publication

The original vendor upload is never retained. A claimant uploads a bounded JPEG, PNG, or WebP
payload only after recording the current versioned image-licence receipt. The service enforces
source-dimension and decoder-memory bounds, writes full/medium/thumb WebP derivatives to the
public SeaweedFS namespace, and deletes stored derivatives if its database write fails. A public
derivative is served only for an active vendor listing that is claimed or verified. This keeps
metadata out of public delivery and prevents an unverified claimant from immediately publishing
to the directory.

## 2026-10-12: Wedding storage entitlement and database persistence

The storage limit is enforced at every server-side status and file-upload path: standard accounts
receive 50 MiB and paid Wedding accounts receive 100 MiB. Configured operator email accounts are
exempt; a client-visible plan string cannot grant that exemption. The profile uses the supplied
Stripe Payment Link without embedding a Stripe credential.

Database grid row, cell, and field mutations each emit an AFP message. Successful messages are
also projected locally until the dashboard refresh arrives, so a successful save is immediately
visible rather than appearing to fail. Field definitions use `database_schema_update` AFP messages.

## 2026-10-12: One-off Stripe Wedding entitlement

OmnyID Wedding uses authenticated server-created Stripe Checkout in `payment` mode instead of a reusable Payment Link, preserving an internal account binding and keeping credentials out of the browser.

The server accepts a restricted key and either a Price ID or Product ID. A product must resolve to one active AUD one-off price (or a matching default price). The webhook grants entitlement only for a signed paid Checkout event with server-issued Wedding metadata and a bound account ID. Workspace return URLs normalize to one `/workspace/` segment.

## 2026-10-12: Transactional email truthfulness and travel-tool resilience

Password registration remains account-enumeration safe, but a known failed confirmation-email delivery must not be presented as a successful inbox handoff. The registration response therefore reports a generic delivery retry state only when the server's own attempt fails; it does not disclose whether any address already exists. Oracle's Gmail OAuth client and file-backed secrets are present, but the refresh-token exchange currently returns HTTP 400, so a newly authorised refresh token is required before confirmation delivery can be verified.

Travel responses must retain useful planning guidance when optional live weather or map lookups fail. A response that is only tool-outage text is replaced with a clearly caveated, actionable itinerary-planning fallback; a partial answer with real guidance is preserved.

## 2026-10-14: Wedding planner navigation must stay within the wedding surface

The Wedding overview's vendor tile points to the Wedding Home vendor-follow-up panel rather than
the generic product Response Queue. It selects the wedding home and scrolls to that panel, so a
real vendor reply cannot be replaced by unrelated sample queue content. Vendor-search text is
held locally while typing and committed only on blur or submit; persisting each keystroke remounts
the planning surface and causes the page to jump.

## 2026-10-14: Vendor Follow-up must use native editable controls

The vendor follow-up surface uses a native textarea, email input, and date input
rather than a nested rich-text editor for its minimum viable reply path. This
keeps direct editing, text selection, clipboard use, and the browser calendar
reliably available. When an address is missing from the directory, the UI is
truthful about that fact and offers the stored official website rather than
inventing an email address or contact-form URL.

An empty `{}` encryption marker is a legacy plaintext representation, not an
envelope. It is rendered as plaintext; non-empty envelope metadata remains
unreadable until client-side decryption succeeds. Operational
`daemon_heartbeat` records are retained for monitoring but excluded from chat
responses and client render units.

## 2026-10-14: Vendor media is limited to verified direct or first-party sources

Couple-facing vendor cards may render a direct `images.unsplash.com` image or
the authenticated OmnyID Google Places photo proxy. The proxy accepts only a
validated `places/` photo resource name and a bounded width, keeping the
Google credential server-side. Arbitrary third-party URLs and arbitrary proxy
parameters remain excluded. This retains photos already stored in the vendor
directory without exposing image URLs or weakening the existing source policy.

## 2026-10-14: Guest RSVP edits are account changes, not local-only toggles

Changing an RSVP in the guest card writes the same durable guest, household,
and invitation ledger projection used by the rest of Wedding. Household records
are created with guest records and the UI presents their display names, never
their internal identifiers. Unassigned planning work defaults to the account
owner, who may then intentionally assign it to a partner or helper.

## 2026-10-14: Mobile Wedding action surfaces retain the persistent tab bar

The clear-decision state fills the available mobile content area but reserves the
fixed Wedding tab bar. Timeline uses its in-panel title and information control as
the sole mobile title; its task rows remain visually chart-like while opening the
same task/menu action as desktop. Older vendor-research task projections infer the
existing Vendors (`response_queue`) surface rather than falling back to a generic
task list.

Google Places remains server-only. Oracle receives it through the existing
`OMNYID_GOOGLE_PLACES_API_KEY_FILE` mount; the process environment is the relevant
runtime check because a later `docker exec` shell does not inherit entrypoint exports.

## 2026-10-14: Saved vendor comparisons use the live vendor-card action surface

Persisted comparison A2UI can describe data but must not carry action controls that
the generic renderer cannot execute. Wedding documents therefore render vendor
comparisons with the same interactive cards as Wedding Home: selecting a vendor
immediately writes (or removes) the follow-up reference, and outreach remains in the
approval-gated composer. Existing saved cards are rehydrated from the current vendor
directory where a safe image is available.

The permitted media set is deliberately narrow: direct Unsplash, the authenticated
Google Places proxy, or an exact `https://omnyid.com/wedding/assets/venue-photos/`
administrator-managed asset without a query or fragment. This adds legitimate
first-party vendor listings without accepting arbitrary remote image URLs.

## 2026-10-14: Wedding AFP UI projections normalise transport identifiers

The AFP send endpoint requires ULID-shaped message and thread identifiers. Wedding
UI features retain their readable domain identifiers in metadata and derive valid
opaque transport identifiers at the shared send boundary, so a local-looking
identifier cannot cause an account-sync failure. This also fixes persisted Vision
notes and vendor-selection changes without weakening server validation.

## 2026-10-14: Master Agent reasoning requires a usable connected model

The deterministic command router remains useful for internal routing only, but it
must not be displayed as a completed user plan when the account has no usable model.
The authenticated command endpoint therefore returns a model-setup boundary before
travel, browser-AI, search, or other deterministic fallbacks. The UI renders that
boundary as a Connect AI model first action and suppresses the generated card
renderer. Boolean retrieval expansion likewise preserves natural-language agent
commands unchanged.

Voice input is transcript-only: browser microphone permission is requested through
`getUserMedia` from the user gesture, the probe stream is immediately stopped, and
SpeechRecognition text is placed in the command field. No voice file is attached or
persisted by this flow.

## 2026-10-14: Vendor replies require inbound provenance

An older browser projection could classify its own A2Z vendor outreach draft as a
reply because it contained vendor wording. Reply projection now accepts either the
gateway's explicit `wedding_vendor_reply_received` kind, a known contact match, or
an authenticated Gmail inbound record with a Gmail message id. Migration `0110`
removes the one exact synthetic A2Z row for every account; it does not touch real
vendor contact or reply records.

## 2026-10-15: Workspace interactions retain durable AFP records

Thread rendering may use the authenticated dashboard bootstrap as a read-only
fallback only when the thread endpoint races or returns no messages. This avoids an
empty conversation after a valid list selection without replacing the authoritative
thread fetch. Note quick actions create user-owned AFP task or meeting-follow-up
records; they do not silently invoke an external calendar provider.

The Composio project credential is injected only by `COMPOSIO_API_KEY_FILE` from
the Oracle secret mount. It enables the shared provider project while each user
continues to create and own their individual Composio connection record and OAuth
grant.

## 2026-10-15: Platform-owned account mail uses Cloudflare before Resend

Account verification and password-reset mail now uses Cloudflare Email Sending
(`POST /accounts/{account_id}/email/sending/send`) with `hello@mail.omnyid.com`
as the configured sender. Resend is retained only as the platform-owned fallback;
the legacy Gmail mailbox gateway is not selected while either platform provider
is configured. This is intentionally separate from the vendor relay, which stays
behind its inbound-routing and security gates.

## 2026-10-15: Wedding focus is bounded and vendor-dependent decisions open research

Wedding Home may show at most three ranked decision cards. The mobile decision deck
contains those cards only; it does not append vendor comparison cards as additional
decisions. When a decision deterministically requires supplier research (for example,
choosing wedding rings), the surface opens a category-specific vendor search before
any vendor selection or message is prepared.

## 2026-10-15: Personalised recommendation import and facet rollout

A locally stored Wedding Understanding result imports after every successful account
creation or sign-in while it remains valid. The import is idempotent by the local-result
fingerprint and wedding plan, so an existing account holder who takes the quiz imports
once at their next sign-in without creating duplicate AFP profile successors or repeated
confirmation banners.

Venue style facets are the first released facet pass. Photographer `aesthetic.*` and
`atmosphere.*` facets are a subsequent independently evaluated pass and do not alter the
venue corpus or policy gate.

## 2026-10-15: Wedding LLM features use one fixed provider ladder

Platform-funded wedding LLM work uses Cerebras, then Mistral, then Anthropic. Each feature
resolves its own model override first and otherwise falls back to its outreach override and the
shared defaults. Invalid, empty, timed-out, or failed provider responses advance the ladder;
feature routes keep their own response validators and durable metering receipts. Anthropic is
last and defaults to Claude Haiku 5.5 (`claude-haiku-5-5`).

## 2026-10-15: Policy-v2 ranking is opt-in and fingerprinted

The production default remains ranking policy `1`. Policy `2` is selected only by
`VITE_WEDDING_VENDOR_RANKING_POLICY_V2`; it changes both the ranking execution and the
material-fingerprint/receipt policy version so a policy-1 result is never reused as a policy-2
result. The v1 utility calculation is isolated from the eligibility, availability, and grouping
orchestrator to preserve its baseline behaviour while v2 evolves independently.

## 2026-10-15: Facet vocabulary is a shared JSON build input

`solid-ui/src/lib/weddingFacetVocabulary.json` is the single `wedding_facets.v1` source. Vite
imports it with a JSON module attribute and the Rust catalog includes the same file at compile time.
The homeserver Dockerfile copies that specific build input, preventing a container build from using
a stale or separately maintained facet list. `style_facets` stores facet id strings; per-facet
confidence and evidence remain in the ordinary attribute notes until a structured attribute format
is introduced.

## 2026-10-15: Policy-v2 style uses deterministic facet matches

Under policy `2`, vendor facets are derived at rank time and matched to a deterministic preference
profile. Unknown facets use the neutral 0.5 prior with zero confidence, while user-confirmed
must-have conflicts exclude only when their conflicting vendor evidence is decisive (at least 0.7).
The original policy-1 path remains untouched. The R0 Bondi policy-2 fixture is now 52 rather than
the earlier pre-facet 42; policy 1 remains 38.

## 2026-10-16: Policy-v2 ledger and priority shift are deterministic

Policy 2 assigns the facet-match component the specified 0.20 base weight. Only a mapped
`topPriorities` anchor redistributes up to 0.06 from the other positive-weight components, and each
component records its signed `weightShift`; the total is unchanged. The reason ledger keeps exactly
one strongest facet result for each couple anchor, then adds location, budget, guest-capacity and
quality rows. It validates provenance before retaining a pro or con and exposes a per-candidate
drop counter for diagnostics. Policy 1 remains unchanged.

## 2026-10-16: Preference interpretation is advisory and successor-only

The preference interpreter may map only vocabulary ids anchored in the couple's submitted text; it
never ranks, invents a constraint, or persists a profile server-side. A missing key, failed
provider, malformed JSON, or fully invalid output yields an empty fallback so the deterministic
synonym profile remains active. Client confirmation upgrades facets to user authority and confidence
1.0, then emits a new `wedding_preference_profile` AFP message with the previous message as its
parent. The preference profile message id and vocabulary version are material comparison inputs,
preventing a confirmed reading from silently reusing an old comparison.

## 2026-10-17: Quotation intelligence is template-neutral and deterministic after extraction

Quotation source parsing and model extraction are untrusted proposal stages. Only versioned,
schema-valid facts with registered source anchors enter the quotation ledger and calculator.
Authoritative money uses integer minor units with checked i128 intermediates; unknown required
amounts remain outside exact totals. Comparison excludes only confirmed hard conflicts, keeps
unknown hard requirements conditional, and emits no winner for a single quote, ties, incomplete
evidence, scenario mismatch, or mixed currencies.

The quotation core uses a context namespace and generic/category registries. Wedding planning is
an adapter, not the owner of the core. Existing OCR, MinerU/LlamaParse, DecisionOS cards, A2UI
primitives, approval gates, and vendor relay remain the required integration points; no parallel
OCR, card foundation, renderer, or mail sender is introduced.

## 2026-10-17: Vendor quotation context is explicit fact-level permission

A future vendor experience receives no open-ended user context. A grant binds user authority,
target vendor, quotation/thread, purpose, allowlisted fact ids, approval receipt, issue/expiry,
single-use or reusable scope, and projection version. Expiry, revocation, recipient mismatch, and
single-use consumption are enforced when projecting. Competitor information, private notes,
hidden preferences, full-plan content, and internal scores are prohibited even if requested by a
malformed grant. Grant and revocation state remains append-only AFP lineage owned by the user.

## 2026-10-17: Quotation sources reuse the document-ingest provider boundary

Quotation ingestion resolves an existing authenticated thread message or attachment, then invokes
the same parser selection, MinerU/LlamaParse, readability, and image OCR implementation as ordinary
ingestion. A source receipt is content-addressed and records only source/version references,
capability/parser metadata, content fingerprint, page count, and retention state. Parsed text is a
transient extraction input; it is not copied into the source-received ledger event or operational
logs. Capability, ownership, size, MIME, and unreadable/encrypted failures remain typed fail-closed
states with a manual-entry path.

## 2026-10-17: Quotation extraction is an untrusted proposal with exact anchors

The shared wedding-funded provider ladder gains a quotation-normalisation feature but keeps the
existing Cerebras, Mistral, then Anthropic order. Quotation requests use temperature zero and a
prompt generated from the selected registry fingerprint. Provider JSON is deny-unknown and bounded;
confirmed or inferred fields survive only when an exact excerpt occurs in the parsed source and
their type, range, currency, unit, basis, and locator can be verified. Unsupported material is
downgraded to unknown or retained as bounded unmapped review material. Exhaustion creates a manual
review state, never a trusted normalisation. A structured vendor submission bypasses the LLM but
passes through the identical validator and receipt contract.

## 2026-10-17: Quotation review creates successors and gates material uncertainty

Review never mutates an extraction or quotation version. Each command binds the active version and
material fingerprint, and accepted confirm/correct/unknown/not-applicable actions create a new
content-addressed successor. Corrections require an anchor from the quotation's registered source
set and must pass the same normalised-quotation validator. Selection, contact, and closure remain
blocked while a high-materiality field is unreviewed, below the confidence threshold, unknown, or
conflicting. Source preview renders escaped text only and returns focus to its trigger.

## 2026-10-17: Clarification approval is content- and revision-exact

A quotation clarification is a persisted editable draft of at most three unanswered fact questions.
Approval binds the entire draft hash, recipient, quotation version, comparison revision, expiry,
and durable approval receipt. Any edit invalidates approval. The resulting idempotency key is passed
to the existing communication executor; the quotation module does not implement another sender.
Outbound context is structured and rejects competitor/private/internal/full-plan keys. Inbound reply
facts re-enter the normal evidence/review path with exact excerpts, and the old decision resolves
only after its direct quotation successor is durably stored.

## 2026-10-17: Booking closure is an evidence-backed state machine, not payment

Quotation selection does not imply contract, payment, booking, or budget commitment. Closure uses
revision-exact successors for selection, contract receipt and review, deposit request and paid
record, booking confirmation, cancellation, refund, and supersession. Changed quote-to-contract
terms block progress until explicitly reviewed. A deposit is cash flow unless explicitly identified
as a fee, preventing it from being counted twice. Only an evidence-backed booking confirmation
produces an idempotent quotation-version-bound budget commitment. Closure projections declare that
payment execution is false; payment remains out of scope.

## 2026-10-17: Generic quotation APIs derive authority from tenant AFP replay

Confirmed quotation, review, comparison, and state routes authenticate through the existing session
boundary and resolve their source/version ids only from messages visible in that user's thread.
Review operates on the replay-derived active quotation and appends a compact review record before its
normalisation successor. Comparison accepts scenario and evidence-linked requirement assessments but
recalculates totals and ranking from active server-side quotation versions; client totals are never
trusted. All writes use the existing private AFP store, preserving idempotency, relay notification,
indexing, and tenant isolation without introducing a quotation-specific database.

## 2026-10-17: Quotation release controls require versioned verified evidence

Accuracy thresholds are compile-time constants: 100% confirmed-material anchor coverage, zero
unsupported confirmed material facts, at least 98% exact money/currency, at least 95% inclusion
accuracy, and 100% determinism plus send approval/receipt enforcement. Empty data is untested and a
known failing threshold is failed. All quotation feature switches default off and are ignored unless
a `quotation.readiness.v1` verified gate plus hexadecimal evidence digest is configured. In-process
readiness can still force every requested feature off. Metrics accept aggregate counts, latency,
fallback, correction, and micro-cost only; raw source/model content is outside their schema.

## 2026-10-17: Clarification send reserves before delegating to existing Gmail transport

Quotation clarification does not introduce a mail provider or a second sender. The authenticated
adapter reloads the tenant-visible persisted draft and its parent-linked approval, verifies the
active quotation and comparison revisions, and then calls the existing Gmail transport. A stable
AFP reservation is inserted atomically before the provider call. A duplicate reservation cannot
send again: a completed retry replays its stored provider receipt, while a delivery-ambiguous
attempt requires explicit reconciliation. Gmail messages carry a deterministic RFC Message-ID and
the receipt references it, so the existing inbound email matcher restores the quotation thread.
Matched email bodies enter the shared source parser as tenant-authorised text and must still pass
exact-anchor extraction, review, successor persistence, and deterministic re-comparison.

Reconciliation is an audit of the already-persisted authorization, not a second authorization.
On retry, the adapter first requires the exact server-derived reservation, then searches the
connected Gmail account's sent mailbox by the deterministic RFC Message-ID. Exactly one provider message may be
projected into the durable sent receipt; no match remains reserved and multiple matches fail closed.
Because no new send occurs, an existing reservation remains reconcilable after approval expiry or a
later comparison revision, while an expired approval can never create a fresh reservation.

## 2026-10-17: Wedding closure consumes generic commitments through existing projections

The quotation core remains template-neutral. Only an evidence-backed `booking_confirmed` snapshot
can produce a generic `BudgetCommitment`; the wedding adapter maps it to the existing wedding
decision/budget projection with a stable commitment id and quotation/source-version references.
Contract and deposit deadlines map to the existing wedding task/reminder projection. Selection,
contract receipt, and deposit records alone never create committed spend, terminal states do not
leave an open deadline task, and every adapter output explicitly states that payment execution is
false.

## 2026-10-17: Content-addressed quotation events use AFP-valid deterministic ULIDs

The authoritative AFP write boundary accepts the canonical `afp-v1` protocol and only ULID-shaped
message and thread identifiers. Quotation normalisation, comparison, review,
clarification-reservation, and clarification-receipt events therefore derive a 128-bit ULID from a
SHA-256 digest of their event namespace, thread, and stable domain payload. Quotation projections
declare `afp-v1`. This preserves idempotent replay while satisfying AFP core and avoids cross-thread
primary-key collisions. Readable quotation/version/idempotency identifiers remain in content,
metadata, and typed references rather than being overloaded as transport message ids.

## 2026-10-17: Vendor responses extend generic quotation AFP, not the wedding planner

The WED-215 audit found claim ownership, AgentCard keys, quotation closure, context grants,
Gmail reconciliation, private AFP persistence, and A2UI projections on the clean `052acc7`
base, but no WED-170 enquiry runtime or WED-171 local-first vendor inbox. Vendor responses
will therefore use a template-neutral `quotation.vendor_response.v1` contract and the
existing singular `/quotation` route namespace. Claimed AFP, scoped secure-link, and email
channels converge on the same response fingerprint, evidence review, quotation successor,
and closure lineage. Wedding code remains an adapter/transport only.

Context purposes preserve the shipped `resolve_quote_gaps`, `refine_vendor_package`, and
`confirm_booking_details` values; submitting a revision is an allowed action rather than a
breaking purpose rename. Response access is exact-vendor, thread, grant, projection, action,
and expiry bound. It cannot disclose competitor comparisons, private notes, hidden
preferences, full-plan context, or internal scores. Existing decision/A2UI primitives are
sufficient, and no new foundational comparison or booking card is authorized. Closure and
vendor response capabilities remain independently fail-closed, and no transition executes
payment.

## 2026-10-17: Selection starts closure but remains a separate AFP fact

An authenticated quotation selection binds the exact active comparison AFP message,
quotation version, vendor, current selection, user authority, and idempotency key. The
server persists `quotation_vendor_selected`, then idempotently creates a distinct initial
`quotation_closure_transition` in `selected` state. This preserves the rule that choosing a
vendor is not contract acceptance, payment, or booking while avoiding an ambiguous gap
before later contract/deposit transitions.

Closure commands reload tenant-visible replay, require the active selection and exact
comparison revision, and accept evidence only when its source message exists in that same
thread. Replay independently enforces source visibility so a directly injected AFP event
cannot activate unsupported closure state. Active decision and closure projections are
suppressed while the release-evidence-backed closure flag is off; history remains
append-only. Quotation successors deactivate old selections and closures without deleting
them, and every persisted transport projection fixes payment execution to false.

## 2026-10-17: Closure presentation is a revision-bound replay projection

DecisionOS and A2UI consume the active tenant-visible quotation replay; they do not own a
second booking state. The closure projector reuses the existing Decision Card contract and
existing A2UI nodes, exposes at most one current closure mutation, and replaces stale
mutation controls with a refresh-only action. Every action carries decision, quotation,
comparison, closure, and grant revisions. The closure route additionally verifies the exact
predecessor closure event and records it in event metadata, preventing a same-state client
snapshot from standing in for the reviewed event revision.

The vendor-share preview renders only the fields in the server-produced least-privilege
projection. Because the canonical projection currently carries sorted field, fact, and
provenance collections rather than a field-to-provenance map, the UI does not invent that
mapping; it presents projection-level provenance separately. A small template adapter adds
wedding presentation metadata without copying quotation state, so future OmnyID templates
can consume the same generic projection. All closure copy states that OmnyID records external
payment evidence but does not execute a payment.

## 2026-10-17: Closure transitions consume validated evidence receipts, not client facts

Closure evidence is a template-neutral, tenant-private AFP successor produced only after the
existing authenticated source-preparation service resolves a visible message or attachment and
uses its existing PDF parser or image OCR boundary. The persisted receipt contains the selected
quotation/version, immutable source/version and content hash, bounded evidence facts, and
`payment_execution: false`; extracted document text is never copied into the receipt. Parser or
OCR unavailability yields manual review rather than inferred closure state.

Contract terms must validate against exact excerpts from the prepared source, and material changes
are derived against the active selected quotation. Contract review must reference the same
validated contract evidence used for receipt. Deposit amount, currency, dates, refundability, and
fee status are accepted only where conservative source text supports them; otherwise the result is
manual review. The closure mutation route no longer accepts authoritative client sources, changes,
deposit records, deadlines, or classifications. It requires a visible validated evidence AFP
message and derives those fields server-side while preserving explicit user authority.

Downstream templates consume one generic deadline projection. Its task identity is stable per
quotation version while every closure revision produces a distinct successor projection. Terminal
booking, cancellation, refund, or supersession archives the task without deleting prior events.
The wedding planner is an adapter over this output, and only the existing evidence-backed generic
booking commitment can enter its budget projection.

## 2026-10-17: Vendor response links are transaction capabilities, never login links

Quotation response capabilities are separate from `auth_magic_links`, account sessions, and vendor
claim authentication. A capability binds one approved grant, vendor, response recipient, quotation
version, commercial thread, projection fingerprint, and action set. The raw 256-bit link secret is
returned once; storage retains only a peppered HMAC and a bounded prefix for rate-limit lookup.
Database compromise therefore does not reveal a usable link without the separately managed service
pepper.

Exchange produces a short-lived transaction session constrained to `account_access = false`, an
HttpOnly Secure SameSite=Strict cookie scoped to the response path, a CSRF secret, and a one-time
submission nonce. Wrong recipient/thread/version/projection, expiry, grant revocation, quotation
supersession, claim dispute, and terminal closure collapse to the same unavailable result. Lifecycle
audit events contain only capability id, kind, time, and deterministic event id; projection fields,
raw secrets, contact details, and network addresses are excluded.

Vendor context projection is now exact-version and exact-recipient bound. Authoritative field
classes and a defence-in-depth key denylist reject competitor, score, private-note, hidden
preference, full-plan, and unapproved values even if a malformed grant names their fact ids. The
delivered canonical projection fingerprint must equal the couple-approved preview fingerprint.

## 2026-10-18: Capability authority is replayed, signed, and transactionally persisted

Response-link issuance requires the exact private AFP grant and canonical projection plus a visible
human approval receipt signed by the configured OmnyID server key. The grant is parent-linked to
that receipt, binds question IDs as well as actions, and must reference the active quotation version
for the same vendor. Unsigned development mode, a missing signing key, a missing 256-bit capability
pepper, or an unverified quotation release gate all fail closed.

Capability lifecycle storage lives in a small database module rather than enlarging `src/db.rs`.
Issue/audit, exchange/session/audit, consume/session/audit, revoke, and rotate use database
transactions and optimistic status/generation predicates. A single-use grant cannot issue again
after consumption, an exchanged link cannot rotate around its live session, and expiry is recorded
as a distinct terminal audit state. Because migration 0112 was already committed, expiry constraints
are introduced by additive migration 0113 rather than by changing applied migration semantics.

Every public exchange and consume replays the owner's tenant-private quotation thread and rechecks
grant revocation, active quote/version/vendor, claim dispute when a wedding listing exists, terminal
closure, and the canonical projection fingerprint. Token-prefix, Cloudflare connecting-IP, stored
vendor, and stored thread counters persist only keyed hashes; vendor/thread dimensions never trust
request fields. Public failures intentionally collapse to `response unavailable`. The shared request
middleware logs only request IDs, while capability route and persistence modules contain no request,
secret, or projection logging.

## 2026-10-18: All vendor response channels converge on one material fingerprint

`quotation.vendor_response.v1` is template neutral and is the only semantic response contract for
AFP, scoped secure-link, upload, and email channels. It binds the vendor, thread, grant, exact
quotation version, and approved projection, while transport channel, receipt, response ID, lifecycle
state, and attestation identity remain provenance rather than material response content. Canonical
fingerprints use immutable source content hashes where available, normalise equivalent timestamps,
media types, hash casing, and collection order, and therefore reconcile the same response across
channel-specific source and receipt IDs.

Confirmed commercial facts require exact anchors resolving to declared sources. Vendor-proposed
facts retain their proposed state, but the generic review projection maps their evidence to unknown
with an explicit user-review rationale; a vendor statement never becomes inferred platform truth.
Identical material submissions deduplicate. A material change must be parent-linked to the prior
response and preserve all transaction bindings. Response lifecycle stops at reviewed/rejected or
superseded: it contains no user acceptance, booking confirmation, payment execution, or
`wedding_plan_id`. Later wedding and other template adapters consume the same generic response and
review proposal rather than defining their own response model.

## 2026-10-18 - Claimed-vendor responses use ciphertext envelopes plus routing sidecars

- Reuse `wedding_enquiry_envelopes` as the only claimed-vendor commercial payload store. Its
  serialized AFP message must have null/empty content and an exact encrypted container; server
  code validates signed routing metadata but never decrypts or parses the canonical response.
- Keep authority outside ciphertext in a bounded sidecar: owner, vendor, grant, thread, quotation
  version, projection fingerprint, nonce, current AgentCard key, material fingerprint, and request
  digest. This permits IDOR prevention, revocation/key-change checks, replay safety, and dedupe
  without duplicating commercial facts.
- Treat the current signed AgentCard as live authority on every inbox read and response submission.
  Replacing its key hides invitations encrypted for the old key and invalidates old signature
  assumptions; claim dispute or revocation removes access without deleting evidence history.
- Browser-held keys perform X25519/XChaCha20-Poly1305 encryption/decryption and Ed25519 AFP
  signing. Server receipts prove durable transport only and never imply user review, acceptance,
  booking, contract execution, or payment.
- Gate the path independently with `OMNYID_QUOTATION_CLAIMED_VENDOR_RESPONSES_ENABLED`. Keep it
  disabled until the disposable-Postgres matrix and independent security review are recorded.
## 2026-10-18: Vendor-portal readiness requires a closed metric taxonomy and commit-bound evidence

Quotation funnel metrics use fixed event, category, and outcome enums rather than free-form labels.
Only bounded aggregate counts, elapsed time, fallback/correction counts, and OmnyID processing cost
are representable; identifiers, content, URLs, tokens, email addresses, and quote amounts have no
field in the contract. This supports the source brief's four investment questions without creating
a second commercial ledger or a surveillance signal such as email-open intent.

The DBV-10 verifier emits `untested`, `blocked`, `failed`, or `verified` evidence and a SHA-256
digest over quotation programme inputs. Local test success cannot satisfy Postgres, clean ClamAV,
provider, accuracy-corpus, independent security/privacy/accessibility, usability, human wording,
hosted-shadow, or cohort gates. External sign-offs must use the frozen small JSON contract and bind
the exact commit. Missing or malformed evidence stays blocked. Deployment and feature enablement
remain separate: no release flag follows automatically from code presence or a local green suite.

## 2026-10-18: Planning intelligence starts with closed, template-neutral evidence contracts

Planning intelligence is a reusable AFP-adjacent core rather than a wedding-only subsystem. Its
first boundary consists of six strict, versioned contracts: constraint, constraint evaluation,
cost trade-off, milestone dependency, quotation vendor change, and decision intervention. Values,
operators, states, explanation codes, source anchors, privacy, and authority use closed types;
unknown fields and schema versions fail closed. Rust and TypeScript share generic renovation
fixtures and canonical SHA-256 fingerprints so later planners and A2UI surfaces cannot silently
reinterpret the same record.

Constraint history is append-only. A confirmed successor may reference exactly one predecessor,
and a removal or explicit supersession tombstone must do so; an unconfirmed proposal cannot rewrite
confirmed history. Non-user ingress cannot claim user or confirmed-interpretation authority, relax
privacy, or bind another plan. Every planning-intelligence capability remains independently
default-off, and this contract work does not satisfy or bypass quotation, vendor-portal,
ranking-policy-V2, human-review, or deployment gates.

## 2026-10-18: Constraint memory is a tenant-private AFP projection, not a second database

The typed constraint ledger uses the existing per-user AFP message table because it already gives
append-only storage, deterministic retry insertion, immutable evidence, and tenant isolation. Each
constraint is wrapped in a closed envelope whose AFP ULID derives from the thread and canonical
contract fingerprint. List and append routes project only the authenticated owner's private table;
public thread messages are not constraint authority. No new relational table, destructive
migration, or conversation-history backfill is justified for this slice.

Projection is deterministic under shuffled and duplicate delivery. A logical identity may have
only one immutable payload and each predecessor only one successor; divergent identities, missing
predecessors, forks, cycles, or forged envelope bindings fail closed. Removal is a successor
tombstone, never deletion. Source message, source version, and exact excerpt must resolve inside
the same owned private thread, while canonical observed time survives PostgreSQL's equivalent
timestamp text and microsecond normalization.

Authenticated append uses three closed authority intents: machine/import proposal, explicit user
confirmation, and explicit user removal. The server rejects mismatched status/authority, makes
person constraints couple-private with pseudonymous identifiers, and serializes read-project-write
with a transaction-scoped PostgreSQL advisory lock so concurrent successors cannot both pass.
The route remains independently default-off.

## 2026-10-19: Wedding-home presentation is warm, task-honest, and protocol-opaque

The wedding home keeps the established warm wedding identity and mobile bottom navigation while
adopting one high-contrast hero, number-first domain tiles, one-tap vendor categories, and tactile
decision actions. Planning progress is derived only from completed planner tasks; it is never an
elapsed-time decoration or a separately stored claim. Locked seating routes to its guest-list
prerequisite, and empty domains use zero or a dash rather than enlarging instructions into data.

Untrusted search notices, readiness reasons, planning-need labels, and wedding decision-card copy
cross a bounded presentation mapper before rendering. Protocol, provider, database, schema,
payload, token, status-code, and machine-key language collapses to short user guidance; raw backend
messages are not rendered or placed in tooltips. This is a presentation boundary only: AFP, A2UI,
planning-intelligence, quotation, and rollout contracts are unchanged.

The two inherited wedding files already above 999 lines are capped at their exact existing sizes in
the line-budget test, so they cannot grow while new components remain below the limit. Older cached
vendor cards may omit later personalised evidence and room arrays; the card normalises those fields
to bounded empty collections rather than failing the whole comparison surface.

## 2026-10-19: Planning remarks remain private evidence until explicit confirmation

Remark capture is an interpreter over the WED-231 AFP ledger, not a second memory store. The exact
user note is first saved in the authenticated tenant-private thread. A capture proposal must point
to a byte-exact substring of that source and use the frozen constraint kind, operator, value,
strength, privacy, and authority vocabulary. Deterministic extraction runs first; an assisted pass
may use the existing metered wedding LLM ladder only when deterministic extraction has no match.
It may not invent anchors, kinds, people, diagnoses, protected attributes, or free-form values.

Deterministic and assisted results remain unpersisted proposals. Hard rules receive a distinct
must-have confirmation label, but every strength requires a user action before the canonical
record is appended with `user` authority and `confirmed` status through WED-231. Ambiguity,
prompt-injection language, unsupported or sensitive-only text, missing model capacity, and failed
metering receipts retain the source note and return a bounded plain-language question without a
typed record. Relationship controls accept only explicit opaque person references and remain
couple-private.

The capture route and home surface require independent default-off backend and build flags. API
responses expose no model, provider, attempt, database, or protocol diagnostic. The confirmation
surface consumes a small A2UI-compatible projection, maps untrusted errors at the rendering
boundary, and keeps the established mobile navigation unchanged. This slice does not satisfy or
bypass quotation, vendor-portal, ranking-policy-V2, human-review, or deployment gates.

## 2026-10-19: Constraint evaluations bind to immutable candidate revisions

A constraint evaluation is a pure projection of one confirmed active constraint and one bounded
candidate evidence snapshot. The evaluation's `candidate_ref` is the immutable quote or directory
revision reference, not a mutable vendor identity. Evidence facts must carry that same revision;
a material successor therefore makes the old evaluation stale without mutating or deleting it.
Input order cannot change the result or identity.

Satisfied and conflict results require an explicit candidate evidence reference. Missing facts,
unit mismatches, incomplete ranges, and contradictory explicit facts remain unknown with no
candidate evidence claim. Hard conflicts are blocking; unknown hard requirements are
decision-relevant, never silently satisfied. Person-scoped constraints remain couple-private and
presentation receives only an aggregate count label, never names or source excerpts.

Constraint conflicts enter the existing recommendation/Decision Card domain ahead of generic
graph topology advice and use source-facing evidence labels instead of degree counts. This core is
template-neutral and default-off through the existing evaluation flag; its presence does not
enable a route, vendor context, metric, provider, quotation release, or deployment.

## 2026-10-19: Quotation constraint evaluation consumes stored comparison evidence conservatively

The authenticated evaluation route reads the owner's private AFP thread and binds to an active
quotation revision plus its active, immutable comparison event. It does not accept candidate facts
or requirement outcomes from the browser. Only hard-conflict identifiers durably recorded by that
comparison become decisive facts; unknown hard requirements, absent identifiers, soft assessments,
and numeric limits without an actual measured value remain unknown. A comparison event therefore
cannot silently turn missing evidence into satisfaction.

The route requires both the constraint-ledger and evaluation flags and returns bounded evaluation
and presentation records without excerpts or vendor-visible private context. This adapter reuses
quotation replay and planning evaluation; it does not change quotation persistence, recommendation
policy, vendor context, or deployment gates.

## 2026-10-19: Directory evaluation uses exact closed attributes and fingerprinted freshness state

Directory constraint evaluation treats the established vendor directory as a rebuildable candidate
projection, not a second constraint authority. Its immutable revision fingerprint covers the vendor
category, service area, material attributes, source times and whether each validity boundary has
expired. Attribute ordering cannot change the revision; an authoritative material update or expiry
transition does.

Only exact known evidence becomes a fact: allowlisted boolean service capabilities, positive exact
style tags, service area and category. Missing tags, estimated/unknown values, expired evidence and
semantic approximations remain unknown. In particular, `wheelchair_accessible` is not widened into
`step_free`. The authenticated route reads constraints only from the owner's private AFP thread,
and presentation receives no vendor name, source URL, note or private excerpt. Frontend consumption
uses the current recommendation/Decision Card projection behind an independent default-off flag.

## 2026-10-19: Conflict interventions prepare existing clarification drafts without send authority

A constraint-conflict intervention is a deterministic couple-private projection over one confirmed
constraint and one current conflicting quotation evaluation. It reuses the frozen
`DecisionIntervention` contract for bounded accept, reject, ask-vendor and amend choices. The exact
remembered statement and current conflicting evidence are presentation fields for the couple only;
they are never copied into vendor context.

The ask-vendor option prepares the existing quotation `ClarificationDraft`, containing only a
closed operational requirement label and bounded question. Constraint, evaluation, quotation,
comparison and optional grant revisions are included in its canonical inputs. A successor or draft
edit therefore invalidates currentness and the existing draft hash/approval/provider-receipt flow
remains the only authority capable of sending it. Preparing an intervention neither sends a
message nor mutates a constraint, comparison or quotation.

The clarification contract's legacy `comparison_revision` field is consumed as the logical
comparison ID by its current send authorizer. Planning interventions therefore bind both that
logical ID and the immutable comparison AFP message ID. The former preserves compatibility with
the existing sender; the latter is included in the draft context, intervention identity, decision
event and currentness check so a material comparison successor cannot reuse an old approval.

Selecting an intervention option creates a separate tenant-private AFP decision event. Its message
ID is a deterministic ULID derived from thread, intervention and idempotency key; its content binds
the selected option and every constraint/evaluation/quotation/comparison/grant/draft revision.
Concurrent selection retries serialize under an advisory lock. Reusing a key for different content
fails closed. An ask-vendor selection persists the existing quotation clarification-draft message
before the decision, but does not create approval or send authority. This ordering makes partial
failure safe: an orphan draft is inert, while a recorded ask-vendor decision implies the draft was
already stored.

## 2026-10-19: Cost advice is a revision-bound projection, never an allocation command

Continuous cost advice derives candidate cost from the active normalised-quotation comparison and
budget state from the latest strict tenant-private AFP `planning.cost_evidence.v1` message. The
browser prepare request supplies only owned references. Candidate, budget, confirmed priority and
source revisions form the advice identity; any successor invalidates the advice and any prior
acknowledgement. Unknown cost remains unknown, uncertain cost remains a range, and an offset exists
only when a current package, allowance or range provides evidence in the same currency.

Offset order preserves confirmed higher-priority categories instead of maximizing nominal saving.
The projection may describe uncontracted categories and unresolved fee drivers, but cannot move an
allocation, select a vendor, buy, pay, book or negotiate. An over-budget path needs a deterministic
append-only tenant-private acknowledgement for the exact advice before a later consumer may
advance; in-budget paths do not fabricate receipts. Decision Card and A2UI are projections of the
same record. Accepted/corrected telemetry consists only of two unlabelled counters, with no amount,
category, identity or user text. Backend and UI capability flags remain independently default-off.

## 2026-10-19: Critical-path advice is derived from linked evidence, never a second task planner

The generic milestone projector consumes versioned definitions plus explicitly linked task or
calendar evidence. The wedding adapter supplies only closed milestone identifiers, genuine
prerequisites, conservative lead-time ranges and event-relative suggestions. It does not infer
completion from titles, rewrite a task/calendar record, or make a template suggestion authoritative.
A user-entered date overrides the template suggestion and retains its exact source reference.

Unknown or conflicting linked source state, missing predecessors, dependency cycles and an absent
event horizon remain explicit blockers. Completed and waived milestones remain in projection
history but leave the active path. Earliest and latest completion bounds use the conservative
maximum duration; critical wording is permitted only for computed zero or negative slack, while a
small positive bound is near-critical. At most one projected milestone receives a prepared
research/compare descriptor targeting the existing vendor-search surface. That descriptor carries
no authority to run a provider, send, book, pay, or mutate planning state.

The authenticated adapter queries only the signed-in tenant's private wedding-tagged AFP task,
calendar and decision projections. A closed `wedding_milestone_key` is the only task/calendar link;
titles and free text never classify milestones. The current wedding date comes from the latest
append-only wedding-date decision, with its calendar projection as a compatibility fallback.
Concordant task/calendar mirrors merge, but different states or manual dates block. Presentation is
a fail-closed projection into the existing Decision Card and A2UI contracts behind an independent
default-off flag; it exposes friendly closed labels and blocker counts, not private task titles or
technical diagnostics.

## 2026-10-19: Vendor-change interpretation starts after canonical response convergence

WED-237 consumes the validated canonical WED-220 `QuotationVendorResponse`; it does not reparse
email, portal, upload or AFP transport text. Cross-channel material fingerprints and parent-linked
successors therefore remain the deduplication authority. The interpreter recognizes only a closed
commercial-fact vocabulary tied to an active quotation object. Confirmed facts need exact source
anchors, and original terms need confirmed quotation anchors. Proposed or unanchored facts, stale
quote bindings, missing objects/evidence, ambiguous replacements or deadlines, and currency
mismatches remain typed review blockers.

The frozen vendor-change contract represents cost delta with non-negative money. Direction is
therefore retained by exact anchored original and replacement price terms, while `cost_delta`
contains the absolute magnitude. Interpretation is review-only and explicitly does not mutate a
quotation. A later acceptance adapter must reuse the existing quotation review successor lifecycle
and its stale-decision invalidation rather than editing the active revision.

## 2026-10-19: Vendor replacement review preserves independent unknown dimensions

Each anchored vendor replacement receives a deterministic option reference derived from the change
and complete source-anchored term. Constraint evaluations bind to that option reference, the active
confirmed constraint revision and the replacement source revision. Missing evaluation evidence is
unknown; it is not a match. Identical evaluation retries deduplicate by immutable evaluation ID,
while conflicting records, stale constraints and source mismatches block review preparation.

Aesthetic/palette fit is an explicit subset of the same typed constraint evaluations, not a text
similarity guess. Budget fit is computed only for exact same-currency old/new amounts against a
validated revision-bound headroom range, preserving an uncertain range result. Timing reports exact
calendar-day differences only when an RFC3339 event date or explicit vendor deadline exists. It does
not create an urgency band or deadline. The review binds response fingerprint, quotation version,
constraint revisions, optional budget revision and optional event-date revision; it never mutates or
accepts a quotation.

## 2026-10-19: Vendor-change preparation replays owned converged evidence

The vendor-change prepare endpoint accepts only tenant-owned lookup references. It obtains the
canonical response, active quotation, active constraints, current cost evidence and wedding date
from the private AFP thread. It does not accept replacement evaluations, budget figures or dates
from the browser. Same-material channel responses deduplicate by the established canonical response
fingerprint and use a deterministic representative, while a material response successor or active
quotation successor makes the old request stale.

Current cost evidence contributes only a same-currency headroom range when both budget and forecast
ranges cite their current AFP revision. Constraint/style results remain unknown until exact option-
bound evidence exists; response prose is not treated as semantic proof. The UI normalizer exposes
plain option, fit, budget and timing labels through the existing Decision Card/A2UI contracts. It
hides source excerpts and technical blockers, makes no automatic recommendation, and exposes only a
prepared review action. Acceptance remains a separate explicit successor operation.

## 2026-10-19: Vendor-change acceptance is a guarded quotation review successor

Accepting a prepared vendor replacement does not edit a quotation in place and does not create a
second quote lifecycle. The server reloads the tenant-private response, quotation, constraints,
optional budget evidence and wedding date, recomputes the prepared review, and requires the exact
review and option references. Any blocker, hard constraint conflict, exceeded budget, response
successor or quotation successor fails closed.

The accepted replacement becomes one of two guarded quotation-review actions: an exact line-item
replacement or an exact commercial-term timing replacement. The action binds the canonical response
fingerprint, source version and excerpt anchor, planning review, option and a hashed acceptance
reference. Only the immutable quotation successor registers the new vendor source. The generic
quotation-review route cannot submit these guarded actions.

Acceptance serializes per tenant thread and prepared review. Exact retries reconstruct the stored
command and verify its review identity, material fingerprint and successor content; if review
persistence succeeded but successor persistence did not, the retry may repair that same deterministic
successor. A different idempotency key cannot fork the now-stale parent. This operation records no
booking, payment, contract signature, outbound message or transport acceptance.

## 2026-10-19: Preference conflicts derive only from canonical private person constraints

The existing wedding preference-conflict builder has one production source: current WED-230
constraint-ledger messages. The adapter accepts only stored ledger envelopes that are user-confirmed,
couple-private, person-scoped, source-bound and fingerprinted. It supports a closed set of integer or
enum preference values. Free text, exact source excerpts, source locators and private rationale are
never copied into the conflict card or its AFP projection. People remain pseudonymous as Partner 1
and Partner 2, while the underlying constraint IDs retain provenance.

Derived conflicts use the existing resilience card, semantic object, A2UI payload and projection
queue; no second conflict card or ledger was added. A persisted conflict with the same active
constraint revisions suppresses a duplicate queue item. A changed constraint revision creates new
review work under the same decision area. The existing Review Later control now emits the standard
wedding decision-deferral event, and replay suppresses the matching card only while the deferral and
its dependency fingerprint remain current.

## 2026-10-19: Preference-conflict closure is exact-revision acknowledgement

Resolving or dismissing a partner preference conflict appends a couple-private lifecycle successor
to the exact visible conflict projection. The record binds the logical conflict, source message and
active preference-signal revision. It contains a closed outcome only and explicitly does not create
a planning rule, infer consent, select a compromise or expose either partner's private rationale.

Conflict projection IDs are revision-aware. Exact replay therefore remains idempotent in the local
projection marker, while a changed constraint revision receives a new projection ID and reopens
review. A terminal lifecycle successor hides only its exact source revision; a later preference
successor cannot be suppressed by an older resolved or dismissed record. Deferral remains temporary
and dependency-bound, while resolve and dismiss remain append-only terminal acknowledgements.
Terminal controls appear only after the source conflict revision itself is durably persisted.

## 2026-10-19: Planning interventions share presentation, not domain authority

The frozen `decision.intervention.v1` contract is normalized strictly before it can create a user
surface. Its options, reason codes, evidence references and prepared action remain the authority for
constraint-intervention choices. The frontend projects that contract through the existing Decision
Card and A2UI renderers; it does not introduce another decision record, card type or action executor.

Cost advice, critical milestones and vendor changes keep their established domain contracts and
execution boundaries. They reuse the same closed presentation vocabulary and A2UI projector rather
than being coerced into fabricated persisted intervention objects. Partner-preference conflicts keep
the existing couple-private resilience card owner and carry the same typed presentation metadata
through AFP replay. This preserves producer provenance and approval rules while making recommendation,
reasons, cost, timing, unknowns and evidence visually consistent.

Standard and full Decision Cards retain every alternative even when actions are bounded to one
primary plus at most three secondary choices. A2UI comparison tables own their horizontal overflow
and use a stable minimum table width, preventing high zoom or a 320 CSS-pixel viewport from collapsing
labels into one-character columns. Structured A2UI action maps normalize to visible labels, but no
presentation action bypasses the existing approval, send, booking or payment boundary. The unified
surface remains independently default-off.

## 2026-10-19: Ideal-agent rollout starts as an explicit dark package

The WED-230 through WED-239 programme is evaluated against one versioned nine-scenario manifest.
Each scenario names its producer, authority boundary, privacy boundary, automated evidence paths and
applicable human-review dimensions. The manifest is evaluation metadata only; it does not create a
second runtime policy, planning record or decision authority.

All seven backend planning flags and all seven frontend planning flags are explicitly false in the
example environment and deployment packaging. Static Rust and Solid audits fail if a flag, evidence
path, golden scenario, rollout stage or required release blocker disappears. The stages are ordered:
dark package, synthetic tenant, allowlisted couple, then permissioned vendor. The vendor stage
requires WED-225, WED-226 and mail/provider gates; machine tests cannot substitute for those reviews.

Kill switches stop projection and action while preserving AFP and commercial history. Evaluation
metrics remain content-free. Local disposable PostgreSQL and ClamAV evidence may establish machine
correctness, but it cannot authorize Oracle deployment, provider use, cohort enablement or release.

## 2026-10-20: Teal wedding brand supersedes the earlier rose/plum presentation

Commit `e3f04a9` remains the behavioral base for the mobile-first wedding home: concise vendor search,
one-tap categories, source-aware results, honest task-derived progress, number-first plan summaries,
safe UI copy and the persistent five-item mobile navigation. Because that commit is already an
ancestor of the advanced WED-215 branch, it is not cherry-picked again and the WED-187 worktree is
not copied over later planning-intelligence changes.

The Wedding Planner Surface contract in design-system section 11 now wins for presentation. Touched
wedding surfaces use named Deep Teal, Warm Porcelain, Ink Blue, white-card, warm-border, warm-ink and
warm-slate tokens; cards use 8-12px radii and primary/secondary actions are not pills. Older rose/plum
tokens remain available only for explicit migration of untouched wedding components, avoiding a
global replacement that could change unrelated flows.

The decorative progress ring is retired in favor of a keyboard-accessible six-step journey whose
position is derived from completed planner tasks. Up-next and saved-vendor context occupies a desktop
rail and stacks on mobile. Wedding Decision Cards and first-ranked vendor cards use a teal left edge,
retain checked facts and all valid alternatives, and separate amber unknowns from evidence-based Best
fit wording. These are presentation changes only: AFP records, A2UI authority, outreach persistence,
approval, booking, payment and feature-flag boundaries do not change.

## 2026-10-21: Task and budget surfaces project existing wedding evidence

The dedicated Tasks view is a read projection over existing AFP task and explicitly linked decision
messages. It may merge task revisions and decision option/selection evidence for presentation, but it
does not create another lifecycle ledger or infer a choice from prose. Missing, malformed or technical
fields fail closed. A task can therefore remain in progress while showing a choice already made, and
multiple explicitly attached decisions remain ordered and separately inspectable.

The Budget evidence hub is likewise a projection. Quotes use existing selected-vendor budget lines
and linked artifacts; contracts are classified from canonical Documents artifacts; deposits and
payments use existing payment-review candidates; forecast uses current category rollups and the
couple's saved allocations. Opening a quote or contract selects that artifact in Documents, which
remains the only file owner. The current budget editor remains the authority for allocation and
contribution changes.

Both projections use semantic status text in addition to colour, contained horizontal tab lists,
the wedding surface tokens and 8-12px radii. They add no send, signature, booking or payment authority
and do not alter any planning, quotation, mail, relay, provider or ranking-policy rollout gate.

## 2026-10-22: Vendor intent and outreach remain query-scoped and evidence-preserving

A freeform vendor request is classified before execution. An exploratory request supplies its own
category, location, guest count, budget, priorities and atmosphere to search, ranking, anchor rows and
verification questions; unrelated saved intake values are not blended into that comparison. A short
vendor-name lookup remains a private exact directory lookup. Known category mismatches are excluded
both during ranking and when reopening legacy comparison artifacts.

Vendor outreach reuses the shared email rich-text editor and carries sanitized HTML alongside the
plain-text approval record. Budget and sender names come from the same durable intake context used to
explain the draft, with the current budget tracker only a missing-value fallback. The server remains
the final normalization boundary for paragraph structure, AUD currency, verification topics and the
onboarding-name signature; it does not invent a sender name.

Changing a follow-up date is scheduling, not a new contact event. The authenticated schedule-only
route updates `follow_up_due_at` while preserving contact method, last-contact timestamp, recorded
reply and provider receipts. Future follow-ups remain visible so users can inspect and reschedule
them. None of these changes expands send authority or changes any rollout flag.

## 2026-10-22: Production walkthroughs are evidence, not replacement specifications

A scripted production walkthrough may identify a current user-facing defect, but its expected screen
shape and timing assumptions do not supersede the current wedding implementation, AFP/A2UI ownership
or security boundaries. Findings are first classified against the current commit as current,
already corrected, non-reproduced automation timing, deliberately excluded or out of scope. Only a
current defect authorizes a repair in that slice.

Wedding entry context may suppress generic tours, persona controls, app-page menus and internal
diagnostics because those surfaces compete with the dedicated planner. This does not create a second
router or data model: the persistent five-tab wedding navigation, AFP projections, canonical
Documents owner, approval gates and provider boundaries remain authoritative. Shared generic views,
such as Calendar, require an explicit theme input before their palette can change for wedding use;
they are not globally recoloured from a wedding-only report.

Rapid browser automation is not sufficient evidence of a backend failure or lost session. User-
directed exclusions and human reproduction results take precedence, while defensive UI copy may
still convert real rate limits, refresh failures and session expiry into calm recovery steps. No
walkthrough can satisfy or bypass the independent WED-225, WED-226 or policy-V2 rollout gates.

## 2026-10-22: Wedding navigation and transient search state stay template-scoped

Wedding vendor results are restored only from a session keyed by authenticated account and response
workspace. Editing or starting a manual query first records an empty result for that exact query;
only successful source-backed execution may attach its comparison action. Arbitrary persisted or
seeded artifacts are not a valid implicit current search result. A deliberate manual query may leave
date, budget or other facts as visible verification gaps, while unattended automation keeps the full
intake gate.

Wedding subpages remain inside the existing response workspace router. Template menu changes emit the
existing menu event so the application breadcrumb can represent Plan, Timeline, Tasks, People,
Seating and other subpages without creating a second router. Wedding task actions open a template
Tasks projection over the same `planningTaskItems`, AFP responsibility messages and local completion
state already used by People. Linked decision evidence remains a read projection; no task or decision
ledger is duplicated.

Applying a seating suggestion persists the current constraint-based assignment and confirms it in
place. The product has no 2D seat-map editor, so the action does not claim or route to one. None of
these presentation and routing changes expands outreach, booking, payment, provider, mail, policy-V2
or ideal-agent rollout authority.

## 2026-10-23: Acquisition pages reuse the existing static marketing surfaces

Vendor acquisition lives at `/vendors` in the existing root documentation/static surface. Persona
listicles use descriptive paths below `/wedding/`, rather than separate subdomains, so they share the
Wedding identity and can hand off to the same controlled workspace registration flow. Each listicle
canonically points to `/wedding/` while retaining campaign-specific source parameters on its one
repeated primary action.

Publication evidence is named in page copy without outbound source links. Vendor-facing price
transparency describes the customer-visible result while keeping margins, formulae, qualification
rules and exception policy private. The pages do not promise replies, prices or bookings and do not
expand outbound-message authority. No analytics provider, backend contract, application image,
source dataset or rollout flag is introduced by this static acquisition slice.

## 2026-10-24: Ranking labels and quotation release evidence remain separate gates

The Casper and Iris workbooks are suitable sources for a compact vendor-ranking relevance corpus,
but not for WED-225's quotation-normalisation accuracy corpus. The generated ranking corpus retains
numeric judgements and recorded ordering only; it excludes private source facts, links and free-text
comments. Disagreements remain unresolved values, missing order reviews remain missing, and reviewer
labels do not imply independent-review provenance. Ranking policy V2 therefore stays disabled.

A real scan against a disposable local ClamAV daemon is machine integration evidence, not the
independent WED-225 scanner sign-off. Likewise, running the full quotation verifier against local
Docker PostgreSQL and ClamAV with every consequential flag off is a dark rehearsal, not hosted
shadow evidence. These labels must remain explicit so local success cannot accidentally authorize
provider traffic, mail, payment, vendor permission, cohort advancement or production release.

## 2026-10-24: Vendor claim intake is not ownership authority

Starting a vendor claim creates a private, expiring proof attempt only. It cannot reserve the public
listing, grant the vendor role, accept the photo licence, publish an AgentCard or expose owner assets.
Multiple representatives may start proof so a squatter cannot lock out the real business. Ownership
is granted atomically only after exact verified work-email proof, control of the listed HTTPS
website through meta/well-known/DNS proof, or an operator decision with a recent high-risk session
and a review note. The winning claim abandons competing attempts and emits a private AFP receipt.

Social profile URLs are presentation data, not proof. Instagram/Facebook ownership stays unavailable
until an official provider authorization can attest business-page authority. Apple web sign-in is
likewise shown only with an explicitly configured Services ID and HTTPS return URL; state and nonce
are checked, and the backend fails closed without an expected audience.

The verified vendor dashboard is a projection over the existing listing, licensed asset and private
quotation-response architecture. It may correct public contact/social data and show a couple-facing
preview, but it creates no parallel inbox, ranking promise, booking authority or outbound-send
permission. Welcome email remains default-off and its completion guidance is calculated from stored
profile state.

Browser session persistence contains no reusable bearer token. A fresh token may exist in volatile
memory during the login transition, while reloads and WebSocket upgrades authenticate through the
HttpOnly session cookie. Cloudflare-derived client identity is trusted only behind Caddy's strict
proxy list; non-Cloudflare public origin requests are rejected at Caddy after deployment.

## 2026-10-24: Wedding hub summaries are navigation, not a second workflow

A wedding hub may structure its current counts as icon-and-label status shortcuts when each shortcut
opens the existing surface that owns the work. The People hub therefore points replies, rules and
family requests to Guests and points unassigned seats to Seating; it does not create another guest,
task or seating state. The same structured status, metadata items and outcome-led action labels are
available in its A2UI aggregate so alternate renderers do not have to infer meaning from punctuation.

Hub cards with one destination use one whole-card button, stretch to equal height and bottom-align the
visual CTA. Status uses wedding semantic tints plus explicit icons and words, and every interaction
keeps a visible focus state, 44px target and mobile stacking. These presentation rules add no booking,
mail, provider or release authority and do not satisfy any WED-225 external review gate.

## 2026-10-24: Vendor sender identity is verified presentation, not relay authority

A vendor may choose a connected Gmail business address or a reserved OmnyID identity only after the
existing listing-ownership boundary verifies the user/vendor relationship. The OmnyID form is derived
from public vendor name and locality as `<vendor>_<locality>@omnyid.com`; it contains no user, account,
claim or random database identifier. Operational aliases are reserved, collisions use a short neutral
word, and ownership transfer archives the prior identity instead of silently reassigning it.

The selected identity is signed inside encrypted response metadata and independently authorized at the
submission boundary. It identifies how the response should appear to the couple; it does not modify the
commercial fingerprint, send a separate email or grant booking/payment authority. A vendor cannot type
an arbitrary From address: the external option must be the address from its current Gmail OAuth grant.

Vendor apex identities and couple relay identities are separate namespaces. Couple relay remains at
`mail.omnyid.com`; existing apex operational aliases keep priority. External delivery for vendor masks
requires a separately reviewed catch-all Worker and ingress secret. Provider, mask, policy-V2 and mail
flags remain disabled until abuse, privacy, accessibility, provider-smoke and human rollout gates pass.

## 2026-10-25: Email Worker acceptance means encrypted quarantine, not AFP authority

The dedicated Email Worker sends exact bounded RFC 822 bytes to one fixed HTTPS endpoint under a
versioned timestamped HMAC contract. Its source configuration deliberately has no Email Routing
`addresses`; deploying Worker code cannot create, replace or enable the apex catch-all. Existing
explicit operational aliases keep priority, vendor apex masks and couple `mail.omnyid.com` masks stay
separate, and the first ingress slice resolves only a current verified selected vendor apex mask.

HTTP 202 is permitted only after a deterministic provider event and XChaCha20-Poly1305 quarantine
envelope commit atomically. Quarantine is not an AFP message, quotation fact, booking, contract,
payment or send authority. Existing ClamAV, MIME, file and AFP owners must process it in the next
slice before any user projection. Ingress remains indistinguishably unavailable unless vendor mail,
vendor masks and ingress are all enabled; all three remain false pending the independent WED-225,
security/privacy, hosted-shadow, provider, routing and cohort gates.

## 2026-10-25: Curator skips are durable markers, not per-pass audit events

The Knowledge Curator resolves only a registration whose persisted kind is exactly
`knowledge_curator`. Legacy and independently managed kinds such as `background_watcher` and
`state_synthesizer` are not aliases and must never fall through to curator authority.

Policy-ineligible, ephemeral, short and recognised-noise sources receive one content-free internal
knowledge-card marker. The marker excludes the source from future queue scans; it is not a user-facing
summary and it does not emit a `skipped` row on every pass. Completed, partial and failed useful work
retains normal audit semantics.

`curator_run_audit` is operational observability with a default seven-day retention window. Health
maintenance removes stale rows in independently committed indexed batches with a per-pass ceiling.
Large historic compaction remains an explicit maintenance-window action rather than an application
startup side effect.

## 2026-10-25: Recipient ciphertext has one public-key recipient; storage has separate app/admin identities

New vendor-email quarantine content is encrypted only to the current signed vendor AgentCard X25519
key. The homeserver stores the public key ID and ciphertext, never a private key or a server recovery
recipient. ClamAV scans exact inbound bytes before persistence and fails closed. This protects stored
mail from later server-key disclosure, but not plaintext while ordinary email is transiting the
provider or live gateway. Legacy AFP still needs an explicit device-key, recovery and migration design.

SeaweedFS is an internal object-store dependency. It has no production host port, uses file-backed
random credentials, gives the application bucket-scoped object actions, and keeps the storage-admin
identity out of the homeserver. Readiness uses authenticated bucket access. Root and Docker
administrators remain trusted infrastructure operators; this boundary excludes the public, ordinary
host users and unrelated containers rather than claiming protection from hostile root.

## 2026-10-25: Wedding message attachments are purpose-bound references, not client transport authority

Wedding enquiry and claimed-vendor response attachments use the existing private file ledger and
object store, but are admitted only under an explicit wedding-message purpose. The browser supplies
opaque attachment IDs; the server re-resolves tenant ownership, invitation binding, declared type,
size and SHA-256, then rescans the exact bytes with ClamAV before any provider send. Missing scanner,
cross-tenant reference, unsupported PDF/DOCX/TXT/image type, duplicate ID or changed bytes fails
closed. Vendor response envelopes expose only bounded IDs and hashes and keep the response encrypted.

Vendor suitability labels are evidence states, independent of source identity. An official or
verified business source alone remains a Suggested option; Potential, Strong and Verified match need
increasing preference and hard-constraint evidence, and Your preferred vendor is reserved for the
couple's selection. At equal requirement coverage, quote comparison orders complete totals before
ambiguous estimates and incomplete starting prices rather than presenting a lower uncertain number as
the better deal. Unknown availability prevents a booking recommendation.

## 2026-10-25: Normalized quotes and wedding stages are shared projections

A received quote has one normalized projection in the response workflow and Documents. The original
attachment remains evidence and is opened separately; it is not the user-facing comparison itself.
Date, guest count, availability, comparable total, inclusions, payment terms and verified attachment
extraction (when applicable) are prerequisites for a decision-ready recommendation. A low amount alone
must not produce a hold or booking recommendation.

Wedding task urgency and journey stage are separate dimensions. Every existing and new task is mapped
to one of Plan & budget, Venue & date, Celebrant & suppliers, Details & invites, Final prep, or Wedding
& after. AFP remains canonical for task creation, dates and completion; local records provide immediate
same-device feedback and broadcast one completion event so Home, Timeline, Tasks and People converge.
Research-backed template tasks are de-duplicated by stable identity/title rather than broad kind, and
only recognized prebuilt timing tasks have deadlines recalculated from the wedding date.

## 2026-10-25: Wedding attention is one visible item over a complete queue

The wedding focus queue retains every open user-facing planning task and active vendor quote response;
it is not a three-item daily allowance. The interface presents one item at a time and advances only
after an explicit completion, approval or deferral. A queue may claim completion only when there is no
active decision, task, vendor response or deferred local item; finishing one mode must reveal work in
the other rather than showing a false clear state.

Task responsibility is one AFP-backed projection across Wedding Home, Tasks, Timeline, People and the
generic task board. Local storage supplies immediate same-device continuity, while responsibility and
completion events update mounted surfaces and the latest AFP records restore owner/done state after a
refresh. Decision-card assignment must use this contract rather than emitting a parallel generic task
update.

## 2026-10-26: Wedding inference is input-addressed and enquiry consent is revision-bound

Wedding vendor outreach consumes a bounded structured fact packet rather than a conversation replay.
The stable prompt-prefix identifier and meaningful-input fingerprint are audit/cache keys; the saved AFP
draft is the tenant-scoped reusable result. Opening, typing in or reopening a prepared draft cannot invoke
the model. An explicit retry or a meaningful permission change may create a successor revision.

The existing account budget and append-only provider-usage ledger also enforce a per-wedding monthly
share. Reaching either token or cost ceiling never relaxes source grounding: outreach falls back to the
deterministic grounded template, while quotation normalization requires manual review. A configuration
override is the controlled top-up mechanism; the product does not silently buy capacity or switch to a
less trustworthy interpretation.

An enquiry permission snapshot is part of each AFP draft revision. Approximate budget and phone contact
default off; reminders default on; protected OmnyID replies are the default route. The couple must see
the exact recipient, content, attachments and shared facts and acknowledge that preview. The protected
route remains unsendable until the independently reviewed masked relay is available. Choosing connected
email is explicit and discloses that provider address rather than implying masked delivery.

## 2026-10-26: Vendor disclosure is per enquiry; quiz import is explicit and minimal

Each vendor enquiry owns its disclosure choices for date/season, general location, estimated guest
count, style/priorities and approximate category budget. The structured drafting packet omits disabled
facts, a changed disclosure fingerprint makes the prior draft unsendable, and a regenerated successor
records the updated permission snapshot. Phone contact, reminder and reply-route choices remain
separate because they do not change the generated factual content. Budget and phone remain off by
default; ordinary planning context remains on but can be disabled independently for each vendor.

The public Wedding Animal Quiz has no API transport and cannot silently populate an account. Quiz
progress stays browser-local; public partner/zoo hashes omit names, budget and the full brief. Only an
explicit “create account with this result” action writes a bounded 30-day handoff containing the budget
band, guest range, general location/season, style and priorities. After authentication it becomes
private AFP intake and preference events, preserves already-entered planning facts, then deletes the
handoff. Raw answer codes, names and friction detail are never imported.

Vendor onboarding must converge on the existing claim, portal, enquiry, quote, attachment, sender and
billing foundations. Its first commercial proof is one completed owned enquiry; payment follows value
and cannot influence organic suitability ranking. AFP remains canonical and A2UI is used for portable
read-only/decision projections where its allowlisted primitives fit.

## 2026-10-26: Deal-breakers are private AFP requirements; operator articles are durable data

A wedding deal-breaker is a private, E2EE-required AFP ledger event scoped to the wedding plan and
response workspace. Vision, enquiry preparation and quote review project the same latest-action set;
removal is another event rather than destructive history editing. Relevant deal-breakers may enter an
enquiry only under the existing per-vendor style/priority disclosure choice, and generated copy asks
the vendor to confirm them instead of treating them as verified suitability evidence.

Operator-uploaded Wedding blog HTML is sanitized into a bounded content fragment and versioned in
Postgres. The static Wedding journal fetches metadata and links to a server-rendered article route;
application source deploys therefore cannot delete operator-published content. Scripts, forms,
iframes, event handlers and unsafe URLs never enter the stored fragment. Publishing is a confirmed
operator action, while drafts remain non-public.

Cloudflare Email Worker ingress continues to be dark and recipient-key encrypted. Exact signed replay
receipts can bypass repeat malware scanning only after authenticated envelope validation and active
mask resolution; the transactional provider-event claim remains authoritative for races. Recipient
abuse buckets use a SHA-256 address digest, and scanner-clean ciphertext remains quarantined until the
separate MIME/AFP processing gate is complete.

## 2026-10-27: Public quote study requires specific consent and isolated raw storage

The public Wedding quote-intelligence study is not a private-workspace document path. A submission is
accepted only after separate affirmative study consent and uploader-authority confirmation against the
exact server notice version. That notice names unencrypted private SeaweedFS storage, authorised
operator access, OpenRouter processing with `openai/gpt-5-mini`, de-identified internal study use,
residual re-identification risk and deletion. This is deliberately stricter than a passive warning.

Raw source objects never use the encrypted user-document namespace or filesystem fallback. They are
bounded, content-type/magic checked, ClamAV fail-closed, stored under random submission identifiers and
downloadable only through the existing authenticated operator allowlist with `private, no-store`.
Deletion authority is a one-time public token whose SHA-256 is stored; deletion removes the object,
clears analysis/provider linkage and scrubs source-identifying metadata while retaining the minimum
consent/deletion audit row.

The existing `venue.v1` and `generic.v1` quotation registries remain the interpretation authority.
The model transcribes PDFs/images and proposes schema-bound fields; deterministic validation and the
study projection distinguish confirmed evidence, interpretation, missing material terms and unknowns.
The public surface cannot send, accept, book or pay. It remains dark unless
`OMNYID_WEDDING_QUOTE_STUDY_ENABLED=true`; the OpenRouter credential and SeaweedFS credentials stay
server-side.

Human release workbooks cannot convert unfinished machine work into sign-off. They expose no more than
three grouped, authority-dependent gates and block signed export while any configured autonomous work
remains. Each gate requires a matching frozen/hosted SHA, named authority, completed actions, stable
evidence reference and SHA-256 digest.

## 2026-10-27: Vendor lifecycle is an account-scoped AFP projection

Enquired, favourited, quote-received, booked and reminder are not independent UI flags. They project
from signed-in wedding-account AFP messages and use vendor ID first, with normalized business name as
a legacy fallback. Filter selection is disposable view state; underlying status is not copied into
browser storage.

Booking is an explicit confirmed ledger decision available only after quote evidence. It records
`payment_executed: false` and does not sign a contract, take a deposit or message a vendor. A reminder
appends its AFP event before updating the existing relational contact projection, and future waiting
cards remain off Wedding Home until they become due.

The public vendor directory reads bounded active public fields from Postgres and never embeds or
deploys the source dataset. Claim suggestions are authenticated, rate-limited, capped at eight and
fuzzy-match active business names; choosing one supplies the canonical listing slug to the existing
ownership-proof flow.

## 2026-10-27: Professional planners use a portfolio layer over ordinary Wedding plans

A professional wedding planner is an ordinary OmnyID account with an opt-in practice capability, not
a second wedding-planning product. Every client remains one ordinary Wedding template instance with
its own account- and plan-scoped AFP ledger. A practice coordination ledger may hold membership,
authority grants, assignments and a strictly allowlisted operational index, but it must not copy
messages, documents, guest lists, quote contents or other client histories into a parallel CRM.

The selected-client experience reuses Wedding Home, Tasks, Timeline, Vendors, Budget, People and
Documents. A thin practice shell adds Home, Clients, Inbox, Calendar, Suppliers and Settings, with an
explicit practice/client switcher and persistent mobile bottom navigation. Contextual A2UI cards may
project the next action, approvals, holds and quote summaries; deterministic server logic owns state
transitions, permissions, calendar conflicts and money arithmetic.

Supplier workflow states remain deliberately distinct. A temporary date hold is neither availability
proof nor a booking. Quote acceptance creates booking pending; configured confirmation evidence is
required before booking confirmed. Deposits and balances are evidence-backed tracking states and do
not execute payments. This preserves clear consequences while adapting useful competitive workflow
ideas without copying a competitor screen-for-screen.
## 2026-10-28: Wedding task controls update locally before background projection refresh

WED-287 treats the task-completion and task-responsibility browser events as the immediate
projection after the AFP save is requested. Assign and Reopen do not force a whole-workspace
refresh, because it moved focus, reset scroll and could leave Wedding Home inert. The durable
AFP event remains authoritative; deal-breakers become optimistic only after their AFP write succeeds.

Vendor outreach selects the matching couple-approved category allocation when a comparison
card has a known category and budget sharing is enabled. Structured category fields prevent the
total wedding budget being presented as one vendor's allowance; opt-out clears all budget fields.

Connected quote/booking effects remain evidence-aware. A single approved AFP transition fans
out idempotently to linked booking, budget, task and decision projections with a visible
explanation, but quote acceptance cannot masquerade as booking confirmation.

## 2026-10-29: Master Agent dispatch follows the resolved provider; run sheets remain Database projections

The Master Agent planning, execution, continuity and approval paths use the same resolved inference
backend and selected model as the signed-in account. OpenAI-compatible, Ollama, RunPod and hosted
backends are not translated into an Anthropic-only call. A connection test sends one bounded real
request because listing models does not prove that the chosen model can answer. Changing provider
without a replacement key clears the old provider credential rather than misusing it. Provider
failures are logged server-side and projected as bounded non-technical UI copy; plain model text is
preserved as a safe conversational response.

The wedding run sheet is a registered `wedding_runsheet.v1` profile inside the existing generic
Database surface, not another database screen or source of truth. Its rows and saved role views are
incremental projections of the wedding AFP ledger with checkpoints, source references and explicit
overrides. Users retain the ability to create blank and unrelated databases. Deterministic projectors
handle normal updates; an LLM may resolve only bounded ambiguity and must record source references,
cost, approval and revision history.

## 2026-10-29: Database contract V1 uses mounted writes with neutral-shape read compatibility

The canonical forward Database record remains `database_record`; append-only changes remain
`note:ledger_update` with `kind: database_record_update`. Both carry `contract_version: 1`, stable
database/record identity, monotonic revision metadata, an action idempotency key and bounded source
references. Schema writes use the same database identity. The older neutral `type: database` shape is
read-compatible only and is not dual-written.

The effective projection is deterministic: exact action retries have one effect, canonical revisions
must follow the current revision, cross-database targets and orphan revisions become conflicts, and a
tombstone removes only the effective row while AFP history remains. Until WED-290 creates durable
definitions, generic rows belong to the visible `database:legacy` definition rather than treating a
table label as database authority. Account-scoped AFP retrieval prevents a foreign database ID from
resolving another tenant's rows; additionally declared foreign account scope fails the Rust contract.

A read-only aggregate Oracle observation found no hosted database-family rows on 2026-10-29. No data
migration or rewrite is justified. Compatibility stays in place for fixtures, older clients and
restored histories, and must be shadow-inventoried after V1 writes are hosted before retirement.
## 2026-10-29: Owner authorization closes human decisions without weakening technical gates

The accountable owner explicitly stated that all human reviews in the email-security, hosted-human-acceptance and release-control workbooks are complete and authorised release of Policy V2, quotation intelligence and their workbook-gated capabilities. The repository records that decision without inventing reviewer identities or private session artifacts. Automated verification, exact source/runtime identity, provider readiness, allowlisting, independent kill switches and rollback checks remain mandatory and can still stop a release.

The Policy V2 browser flag is `VITE_WEDDING_VENDOR_RANKING_POLICY_V2`, matching the existing architecture decision and Vite's exposure boundary. The unprefixed historical implementation was not a deployable production switch. All quotation capabilities remain default-off in source and Oracle Compose and become effective only when the versioned quotation evidence gate is verified. Vendor mail, sender masking and ingress remain separate controls; release approval never implies a wildcard recipient allowlist.
# 2026-10-29 — Quotation release is separate from vendor-email transport readiness

- The owner-confirmed Wedding human reviews authorize Policy V2 and quotation-intelligence release from exact source SHA `518a106fdf2c8253144175d7ab591e51e47db1a7` with evidence digest `656705c72756eadbe221d624c0726fb513f391c978a562cc8607b8a7a950d5d8`.
- This authorization does not erase a technical transport prerequisite. `OMNYID_VENDOR_MAIL_ENABLED`, `OMNYID_VENDOR_SENDER_MASK_ENABLED` and `OMNYID_VENDOR_MAIL_INGRESS_ENABLED` remain false until WED-286 has provider-observed bounce or complaint evidence and its own release boundary.
- A human-workbook completion statement is recorded as owner authority, not transformed into invented reviewer names, signatures or unobserved evidence.
# 2026-10-29 — Database definitions are AFP authority; Legacy is compatibility only

- A database name, default table, profile and archive lifecycle are append-only `database_definition` and `database_archive` events scoped to the signed-in account. Component-local labels are not authority.
- The Database surface always filters rows and schema by the selected stable `database_id`. Tables with the same label in different databases cannot merge.
- `database:legacy` is a synthesized visible definition only when legacy rows exist or no canonical definition exists. It remains editable for record compatibility but cannot be renamed or archived as if it were a canonical definition.
- `wedding_runsheet.v1` is a registered profile choice only when the account's accessible messages expose a wedding-plan reference. WED-290 creates the definition hook but does not populate wedding rows or add a parallel run-sheet store.
# 2026-10-29 — Run-sheet projection plans are deterministic before they are transactional

- Structured wedding AFP facts map to bounded `wedding_runsheet.v1` fact packets without an LLM. Opening Database, switching databases or editing a cell never invokes a model.
- A pure projection-plan layer owns plan scoping, stable item IDs, source fingerprints, unchanged replay suppression, stale marking and human-readable change explanations. It cannot advance the durable checkpoint by itself.
- WED-291 remains open until a server command commits all record revisions and the projection receipt/checkpoint atomically. A failed server batch must leave the prior checkpoint authoritative.
- User-created or explicitly detached rows are outside projector overwrite authority.

# 2026-10-29 — Run-sheet checkpoint coordination is content-light; AFP remains record authority

- Wedding run-sheet rows, revisions and projection receipts remain account-private AFP messages. The relational projection tables hold only owner/database/plan identifiers, fingerprints, cursors, affected record IDs and deterministic message IDs needed to serialize retries; they are not a second run-sheet store.
- The authenticated commit command verifies the selected `wedding_runsheet.v1` definition and every source message inside the account's private schema, locks one database/projector checkpoint, and writes the AFP batch plus checkpoint in a single PostgreSQL transaction.
- The browser may prepare a deterministic bounded batch but cannot advance authority. A failed or stale batch leaves the previous checkpoint unchanged, exact retries return the stored commit, and a projector cannot revise a row whose original projection state is not `projected`.
- One profile definition is reused per wedding plan. Reopening an archived definition offers restore instead of creating a duplicate database.

# 2026-10-29 — Quiz account handoff is a bounded AFP import, not a second profile store

- The public quiz keeps raw answers, names and partner-link payloads in the browser. Only the explicit account action may create a 30-day bounded handoff containing planning facts.
- The workspace accepts both that handoff and the earlier `omnyid.wedding.coupleBrief.v1` result, but a compatibility adapter extracts only known fields and discards names, raw answers and unknown structure before any backend call.
- After authentication, quiz facts become deterministic private AFP preference, intake and deal-breaker events. Existing user facts take precedence, every event has a stable retry identity, and the browser payload is removed only after all writes succeed.
- The run-sheet marketing surface is labelled as a preview while WED-291's atomic server projection command remains open. It may explain the source-linked, approval-first direction but must not imply that vendor sharing occurs automatically.

# 2026-10-29 — Run-sheet editing is a Database profile plug-in with explicit source authority

- Wedding-specific filters, field order, mobile cards and time controls attach through the `wedding_runsheet.v1` profile registry. Ordinary databases do not import Wedding controls, and discovered custom fields remain available.
- Proposed relative rows may recompute deterministically from an anchor. Confirmed rows never move silently: drift becomes a conflict, and a direct confirmed-time edit requires an explicit confirmation.
- A run-sheet-only change is stored as a labelled override with the authoritative source unchanged. When a linked Wedding task exposes enough context, the user may update that task instead through its canonical AFP command. Unsupported source changes fail closed to the visible override path rather than synthesizing a second authority.
- Manual rows are detached user records. Keyboard alternatives, focus restoration, mobile reflow and colour-independent status text are part of the editing contract, not deferred decoration.

# 2026-10-29 — Run-sheet role views are field-policy projections; preview is not delivery

- Master, Vendor, Photo/video, VIP, Guest and Print use one `database_saved_view` contract and retain the source run-sheet record IDs. A role variant is never copied into a second database.
- Every saved view binds a profile revision and explicit field policy. Non-master presets deny contact resolution and exclude private notes, couple phone/email fields and projector internals by default.
- Previewing has no AFP or external side effect. Saving a view records only its definition. Printing is available from exact-content preview and records a private export intent containing record IDs and visible columns before opening the browser print dialog.
- Hosted sharing is a different transport boundary. It remains unavailable until a false-default grant implementation, expiry/revocation enforcement and independent security/privacy evidence exist; local preview or print success cannot activate or imply it.

# 2026-10-29 — Signup source selects presentation only; Wedding article taxonomy is additive

- The account-registration source is reduced server-side to `wedding` or `generic`. It may select verification-page copy, imagery and a fixed post-confirmation destination, but it never supplies an arbitrary redirect or changes authentication authority.
- Verification images are optimized local assets with attribution, so confirmation is not dependent on a third-party image request. The timed transition is visible, announced and pausable; an invalid or expired token does not redirect.
- A Wedding blog card keeps its existing featured category. Rich stakeholder, six-stage, location-when-relevant and emotion tags are additive article metadata and in-article context, and are included in the existing client-side search without crowding the catalogue cards.
## 2026-10-29: Wedding Tasks and Today are typed projections, not matching counters

The Wedding Tasks surface is the full planning-checklist projection. Today consumes a broader AFP focus projection that can contain tasks, decisions, approvals, vendor responses and dated actions. A task can require no explicit choice or several choices, so the two counters must not be presented as if every task is one decision. Custom tasks must carry both `template:wedding_planning` and `event:wedding`, because the canonical Wedding projection requires both. The preferred UI is one canonical typed work-item ledger with complete filtered lists in Tasks and one immediately actionable item in Today; counters should always name their type.

Home-section registration must remain structurally stable while users edit mutable content. Per-keystroke draft state is read through accessors rather than used to rebuild the section registry, and editor controls become visible from an explicit reactive ready signal. This prevents remount-driven selection loss and flicker without creating parallel editor state.

## 2026-10-29: Hosted run-sheet links are digest-only, expiring AFP projections

Hosted run-sheet access is a separate false-default capability, not an effect of saving, previewing or printing a view. A grant binds one owner, wedding plan, database, saved-view revision, role policy and exact source record IDs. The public capability has 256 bits of entropy, travels only in the URL fragment and request body, and is never persisted or logged; PostgreSQL retains only its SHA-256 digest and content-light lifecycle metadata.

Every open re-projects current rows from the owner's AFP ledger through the saved deny-by-default field policy. Revocation and expiry fail indistinguishably from an unknown link, while the authenticated owner can still list and revoke grants after the creation flag is disabled. Grant, view, expiry, revocation and vendor acknowledgement events remain private AFP audit facts. Vendor sign-off is an idempotent acknowledgement or change request, not authority to modify the run sheet. Downloaded and printed copies are explicitly outside recall.
## 2026-10-30: Run-sheet intelligence is a deterministic projection with authoritative intent resolution

Wedding run-sheet conflicts and buffers are derived from the same Database record revisions; they are not a second schedule store. A conflict requires explicit time plus the evidence appropriate to its rule. Missing owner, place, time or travel duration remains unknown, and unrelated simultaneous items do not conflict merely because they overlap.

Contextual guidance is represented as `a2ui.v1` card data, but card actions carry only bounded focus, filter or buffer-review intents. `DatabaseView` resolves those intents through the existing revision command. A buffer begins as `suggested`, shows every affected row before approval, and persists as `approved` with source references, input fingerprint, deterministic prompt version, zero token/cost accounting and revision history; it cannot set `confirmed`. The core makes zero model calls and remains fully available when account or wedding model budgets are exhausted. Hosted run-sheet sharing stays false-default and independent.

## 2026-10-30: Public vendor media is catalogue-bound and stale references refresh in place

A couple-facing comparison may render only an approved first-party asset, an existing bounded owner-photo route, or a Google media reference already present in the vendor photo catalogue. The public media endpoint never accepts an arbitrary provider reference merely because its syntax is valid.

Google photo references can expire independently of the vendor record. On a provider `400`, the server may derive the bounded place ID from the already-catalogued reference, request current photo metadata with the server-held provider credential, and retry one current reference. It replaces the stale catalogue URL transactionally only after current media succeeds. This refresh changes media provenance only; it does not create suitability evidence, alter ranking, or expose the provider credential.

## 2026-10-30: Run-sheet recovery is bounded, visibly stale, and never a second authority

The deterministic projector may split a rebuild into sequential batches of at most 80 record writes.
Each batch carries the preceding durable checkpoint, and a checkpoint conflict causes one fresh reload
and recomputation rather than replaying a stale prepared batch. Legacy or replayed projector rows with
the same logical item resolve by revision, timestamp and stable ID; detached user rows remain outside
projector authority. The review command calculates the same batch series without writing it.

The day-of offline copy is a 72-hour browser convenience, not AFP authority. It is scoped by account,
database and wedding plan, excludes source references, fingerprints, private notes and contact fields,
and retains only bounded schedule data. Its timestamp is always visible and the Database surface is
read-only until a server refresh succeeds. Projection telemetry contains counts plus explicit zero
model/token/cost fields and no titles, contacts or source identifiers. Hosted links remain controlled
by the independent false-default server flag; offline availability cannot create a share grant.

## 2026-10-30: RSVP extends the Wedding guest graph and has one shared response projection

RSVP responses are not a separate application, table or Home counter. Existing AFP guest profiles,
households and per-event invitations remain the canonical graph. Guest View, People, Wedding Home,
Seating, catering and follow-up tasks consume one deterministic response projection. A person may
have several event invitations; projection may never collapse them by `person_id` alone.

Attendance and operational completion are distinct. Pending, incomplete, changed and locked remain
visible, and an attending guest with a required missing answer is not treated as complete. Manual,
imported and future guest-submitted answers keep provenance. New guest profiles containing contact,
dietary or accessibility logistics are couple-only by default; vendor sharing remains a separate,
minimum-necessary preview and approval boundary. Public invitation capabilities remain false-default.
A controlled rollout sets both the global switch and an account-ID allowlist in the homeserver
runtime; a successful pilot does not imply broad activation. The byte-identical environment is
restored after the window, and retained capability evidence is redacted.

## 2026-10-30: RSVP writes are scoped AFP commands with atomic consequence receipts

An RSVP response is a versioned `wedding_rsvp_response` event in the account's existing tenant AFP
ledger, not a mutable RSVP row or parallel guest store. The original event invitation remains the
scope authority for wedding, workspace, person and event. An authenticated couple command must match
that authority, the current revision and the unlocked state before it can append.

The server serializes competing writes per invitation, treats an exact idempotency replay as a no-op,
rejects reuse of that key for changed answers, and writes the response plus its
`wedding_rsvp_impact_receipt` in one transaction. The receipt names the guest summary, Wedding Home
tile and final-count effects so connected information is not left for the couple to reconcile. Public
attendance remains separate from an optional opaque `encrypted:v1` private-answer envelope; plaintext
private answers are refused. Public guest capabilities remain absent until WED-303C adds and proves
random digest-only tokens, expiry, revocation and tenant isolation.

## 2026-11-01: Authenticated identity boundaries run before browser hydration

An authenticated account change must be resolved before any dashboard, Wedding,
contact, profile or persona-adjacent browser state is read. Properly
account-scoped values may survive, but a legacy or ambiguous value without a
provable owner is discarded rather than adopted by the next signed-in account.
Identity replacement triggers a reload after cleanup so existing reactive state
cannot retain the preceding account. The Wedding quiz brief is the sole bounded
handoff exception and is preserved only for an explicit `source=wedding_quiz`
signup. This client boundary complements, and does not replace, server tenant
isolation and deletion of account-owned database and object-storage data.

## 2026-11-01: Family-boundary approval is a scoped AFP transaction, not a browser decision

Family groups, households, rules, requests, guest profiles and invitations remain objects in the
account's canonical Wedding AFP ledger. Content-light global tables may hold only digest-only helper
grant enforcement data and idempotency receipts. A couple approval is serialized by request and
household, revalidates request, rule and household revisions plus current allocation, and writes the
guest, household successor, unsent invitation draft, request successor, decision and impact receipt
inside one transaction. It never infers attendance, sends an invitation, commits spend or changes a
vendor contract. Family-helper capability links remain false-default, expiring, revocable and limited
to minimum-necessary household summaries plus named add-guest proposals; helpers cannot approve.

## 2026-11-01: Per-user Runbooks extend the proactive engine rather than forming a second agent stack

Runbook definitions, instances, traces, escalations, waits and outcomes are per-user AFP objects.
Existing passive-event and Watcher AFP records are the event ingress; State Synthesizer handoffs are
the bounded evidence source; proactive policy, autonomy, provenance, outcome memory and current
approval surfaces remain authoritative. Matching is deterministic and model-free. LLM calls are
allowed only in schema-bounded classify/reason/draft steps, with model/cost/source history on the
step trace. Default templates are copied into the user's ledger and never act as one global mutable
catalogue. New focused modules must keep substantive logic out of the already oversized
`server/proactive_routes.rs`.

## 2026-11-01: Quiz results are bounded planning evidence, not inferred wedding facts

The Wedding Animal Quiz uses the supplied versioned, deterministic six-dimension scoring contract.
It may seed reviewable qualitative onboarding suggestions such as atmosphere, priorities and budget
comfort language, but it must not invent or silently confirm a numeric budget, guest count, date or
location. Answer, result and consent records are private AFP evidence with source and version
references; raw partner answers are not copied into the account ledger. A first successful identity
session is adopted in place so its quiz handoff survives, while an actual authenticated-account
replacement still performs the account-isolation reload.

## 2026-11-01: Family household mutations are versioned AFP successor commands

Household split, merge, archive, assignment, allocation, representative and request-window changes
operate on the canonical Wedding AFP ledger through tenant-scoped commands with expected revisions,
idempotency receipts and bounded impact receipts. Non-add-guest request approvals use explicit
mutation handlers rather than a generic patch surface. A configured two-partner request records the
first distinct couple-role approval without applying consequences; only a second distinct active
couple-role actor may apply the mutation. Sent or accepted invitation effects require elevated
confirmation. Private notes remain outside immutable events until an encrypted mutable-record
command exists, and all delegated/helper hosted capabilities remain false-default.

## 2026-11-01: Authenticated Wedding delegates receive projections and proposal rights, not owner authority

Planner and RSVP-guest access binds an exact registered OmnyID account to an expiring, revocable,
role-scoped grant. Activation requires both the global delegate switch and an owner-account allowlist.
A planner sees only selected household planning fields; an RSVP guest sees only their own invitation.
Neither receives private notes, another guest's records, couple approval authority, invitation-send
authority or direct spend/vendor powers. Delegate changes become pending AFP requests in the owner's
Wedding ledger and require the normal couple decision path. Forwarded grant IDs, cross-tenant reads
and attempts to approve from the delegate account fail closed.

Private guest notes are opaque `encrypted:v1` envelopes in a controlled mutable table keyed by owner,
Wedding, workspace and person. Immutable AFP events contain only the person reference, version and
operation, never ciphertext. Household capacity approvals take a household-scoped transaction lock;
group plus-one policies preserve named exceptions; changing representatives immediately revokes the
affected public helper links and the former representative's authenticated grant.

## 2026-11-01: RSVP rollout evidence is cumulative and external pilots are not repeated without need

The completed WED-303 hosted accessibility shadow and WED-305 authenticated couple check plus
single-account RSVP pilot together satisfy the RSVP rollout matrix. The pilot used one synthetic
household, proved exact-response idempotency and revocation, and restored the environment byte for
byte with the public switch false and pilot list empty. A later application candidate must rerun its
local and hosted flags-off verification, but it must not create another live capability or guest
response merely to reproduce evidence that remains valid. Any future public expansion is a separate
rollout decision and keeps RSVP publication, reminder-provider sending, Family helper access and
authenticated Family delegate access independently false by default.

## 2026-11-01: Family Boundary elevated impact is confirmed on the decision, not inferred from an old request

The couple's impact review confirmation is a versioned input to the server decision command and its
idempotency fingerprint. A helper or delegate cannot pre-authorise a consequential change by placing
a boolean on the earlier request event. Removing a guest after a sent or accepted invitation therefore
fails closed until the couple confirms the current impact. The mutation archives the active guest and
closes the invitation through successor AFP objects while retaining the immutable RSVP response.

One aggregate receipt records actor, causation, expected revision, affected projections, stable
invitation/history guarantees and plain-language connected updates without copying dietary, contact,
private-note or seating-conflict content. Exact retries return the stored receipt. Household changes
apply the same receipt shape and preserve invitation references. Planner, helper and RSVP-guest reads
are explicit allowlists rather than filtered copies of whole ledger objects. Rollout flags remain
false-default; these contracts do not authorise a hosted helper/delegate cohort.

## 2026-11-01: Family rule and household restructuring are reviewed server commands

An active Family Boundary rule is never edited in place. Archive writes a successor version on the
same stable rule identity; replacement writes a superseded successor plus one new active rule that
references the preceding identity. The server locks and revalidates the current version, derives the
affected households, guests and latest invitations, and requires current elevated-impact confirmation
when an invitation was sent or accepted. One idempotency receipt and one aggregate impact receipt
preserve history and explicitly record no-send, no-attendance, no-spend and no-private-copy guarantees.

The Couple surface uses the existing authoritative household command route for split, merge and empty
archive. It selects stable person and household references, sends expected revisions, and presents the
same deterministic impact preview before applying. These owner commands do not enable Family helper
or authenticated delegate access; both rollout flags remain false-default.

## 2026-11-01: Family access is owner-managed while rollout remains false-default

Family helper links and authenticated Planner/RSVP-guest grants share one owner-facing management
surface but remain different authority types. A link reveals its capability once and persists only a
digest; an authenticated delegate binds an exact account and never receives the link material. Both
use minimum-necessary scopes, explicit revocation and use-time expiry. Capability discovery may report
only the two rollout booleans and must not expose owner, account, grant or capability identifiers.

Allocation, deadline and non-wedding-scoped rules require structured conditions on both sides of the
API. Request deadlines are authority boundaries: after the deadline, the request becomes terminal and
cannot apply a guest, invitation, RSVP, budget or vendor mutation. Only pending and partially approved
requests appear in the review queue. These contracts are locally assured, but they do not enable the
hosted features; both Family rollout switches stay false until the hosted accessibility/usability
matrix and a separately authorised narrow cohort pass.

## 2026-11-01: Wedding task state and stage are independent projections

Wedding task completion controls must consume the same canonical completion result as the To-do,
Done and All filters. Approval metadata is not completion evidence. Wedding stage is a separate
six-value dimension, so every row displays its stage and the stage filter composes with every status
filter rather than replacing it.

Vendor lifecycle filters remain projections over the account-scoped AFP ledger. Selecting a vendor
opens the most relevant canonical Documents artifact instead of creating another vendor-detail store.
Category-free search remains valid and relies on the existing query evidence and ranking policy.

Retained vendors or contacts alone are not evidence of cross-account leakage. The account boundary,
server projection and browser-state evidence must be inspected before deletion or migration. Synthetic
tests can establish deterministic behavior and isolation, but cannot replace human comprehension,
subjective usability or a controlled external cohort.

## 2026-11-02: Wedding Animal Quiz v2 replaces the live quiz

- The supplied `OmnyID_Wedding_Animal_Quiz_Spec.docx` governs question content,
  signed weights, deterministic scoring, archetypes, comparison and privacy.
- Quiz v2 replaces the current public quiz at the same route; it is not a
  parallel product.
- Relationship compatibility percentages and scientific, psychological,
  diagnostic or predictive claims are removed. Partner comparison uses only
  practical per-dimension thresholds and explicit mutual consent.
- V1 has no LLM-generated narrative. Any later narrative is optional,
  evidence-cited, AFP-persisted before display and cannot alter structured
  answers, scores, archetypes or confirmed Wedding facts.
- Quiz-derived preferences remain `inferred` with provenance until the person
  explicitly confirms or edits them. They never overwrite confirmed budget,
  guest, date, venue, booking or send-authorisation facts.
- Implementation proceeds in `C:/Users/ozans/Desktop/projects/OmnyID-WED-316`
  on `agent/codex/WED-316`; the untracked primary-checkout specifications and
  art are read-only inputs until intentionally added to the task worktree.

## 2026-11-02: Wedding Binder and site measurement remain false-default release units

- Binder requests use a separate privacy-minimised delivery ledger rather than
  subscribing an address to the existing newsletter at capture time. Planning tips
  require a hashed-token confirmation before the newsletter row exists.
- Repeat Binder requests within 24 hours produce the same public response and no
  second email. The public capability remains disabled until both reviewed PDFs are
  installed by exact hash and real Gmail and Outlook receipt evidence exists.
- Public Wedding measurement uses no cookie, persistent browser identifier, IP
  column, user agent, form content or quiz answer. It honours GPC and DNT before
  sending, accepts only closed event/property sets, and retains rows for 14 months.
- `OMNYID_WEDDING_BINDER_ENABLED` and `OMNYID_WEDDING_MEASUREMENT_ENABLED` are
  independent false-default release controls. The matching privacy copy and both
  capabilities must ship as one exact-SHA release; provider acceptance alone is not
  Binder receipt evidence.

## 2026-11-02: Full-account browser evidence uses a disposable real stack

- Wedding full-account journeys run the production homeserver entry point and a production-built
  Solid UI against a random-port tmpfs pgvector container; they do not extend the component-fixture
  Playwright suite or use `build_test_router` as a browser substitute.
- Synthetic accounts must be created through `/auth/register`. A separate guarded seeder may verify
  only `@omnyid.test` rows and append deterministic AFP fixtures when the database host is exactly
  `127.0.0.1` and the database name is exactly `omnyid_test`.
- Every persona uses a separate browser context. Identifier substitution across couples is a required
  negative case, while all email and external integrations stay off.
- Cloudflare Email Routing is an inbound facility and does not authenticate Gmail UI send-as mail.
  Keep DMARC at reject; add outbound SPF/DKIM only from the chosen provider's exact verified records.
- The workspace service worker must never cache authenticated or potentially account-scoped API
  responses. `/api`, `/auth`, `/agent`, `/dashboard`, `/relay`, `/files` and `/wedding` are
  network-only; activation deletes the former API cache. Only explicit shell and hashed static assets
  may use the service-worker cache. This prevents revoked or previous-account wedding projections
  from being replayed locally.
## 2026-11-02: Operational email aliases use a private authenticated relay

- Gmail commands are sent from an exact real operator mailbox to an exact reserved OmnyID alias.
  Gmail's unauthenticated alias/send-as behavior is not part of the trust chain.
- Cloudflare's first trusted DMARC result and the existing Worker-to-Oracle HMAC envelope must both
  pass. The server independently enforces sender, alias, destination, scanner and replay policy.
- New commands contain one `To:` line; replies resolve only through an exact provider Message-ID.
  The selected alias is From and Reply-To, the operator is BCC'd, and no arbitrary thread party can
  be substituted.
- Relay storage is content-free apart from dedicated-key encrypted routing addresses. The feature is
  independently false-default and cannot share vendor-mail enablement as implicit authority.
- Provider acceptance is not delivery evidence. Live enablement requires a controlled BCC and
  bidirectional reply proof followed by route/flag restoration.

## 2026-11-02: Vendor commercial closure stays two-sided

- A couple quote acceptance is not a booking. A business source, verified representative and exact
  quote/date/amount/condition evidence are required before a booking-confirmed projection exists.
- Until that mutation exists, the couple UI says `Review booking terms`; it must not append a
  one-sided booked event.
- A missing vendor listing remains hidden through ownership proof and moves to operator review. It
  cannot rank or accept leads before verified ownership and an explicit publish decision.

## 2026-11-02: Wedding lead magnets consume existing planner authorities

- `wedding-budget-model.v1.json` is the authority for public and workspace budget guidance. Its
  explicit starting targets total 100%; its planning bands are non-additive guardrails. A generated
  public copy and parity test prevent the marketing site from drifting from the planner.
- The existing six journey-stage ids in `weddingJourneyStageState.ts` are authoritative. Countdown
  work must reconcile existing task and supplier lead-time sources into one catalogue before the
  public Countdown ships; it must not create a fourth stage vocabulary.
- Keep `/wedding/understanding`. A future public image-reflection surface submits one complete,
  visitor-approved image batch through that bounded route. It never calls inference on selection or
  keystrokes. A lower-cost multimodal provider requires a fixture benchmark before replacing the
  current provider.
- Supplier style matching is available only when the selected category has at least 50 listings with
  populated `style_tags`. Hosted evidence currently qualifies venues and photographers only. The
  threshold is code, while hosted counts remain queried operational evidence rather than hard-coded
  product truth.
- Lead-magnet continuation extends the existing consented import runner and existing AFP builders.
  It does not add a parallel import endpoint or a new AFP event type for each tool.

## 2026-11-03: Wedding understanding, RSVP and public claims remain bounded by existing authorities

- Wedding image understanding uses the existing explicit complete-batch route and calls
  `google/gemini-3.5-flash-lite` through OpenRouter. It does not infer on image selection or
  keystrokes, and the OpenRouter credential remains server-side/file-backed.
- RSVP setup, invitations, responses, Guest counts and Family boundaries remain projections over
  the existing account-scoped AFP ledger and capability routes. No parallel RSVP store is added.
- Creating a contributor or contact never transfers task ownership. An explicit assignment event is
  required; otherwise the owner remains `You`.
- The onboarding admin-study permission and the Documents permission control are one persisted
  false-default field. Either surface updates the same projection.
- Public lead-magnet copy may claim only LP-01 capabilities with executable evidence. Generic task
  email reminders, whole-plan date shifting and unsupported document subtypes remain gated until
  their respective implementation and tests exist.
- Operational alias commands remain fail-closed at DMARC. The real Gmail From identity must be
  `concensure@gmail.com`; Gmail send-as aliases at `@omnyid.com` are not a trusted substitute.

## 2026-11-03: Public journey controls describe only hosted capability

- Batch 2 lead-magnet launch posts stay unpublished until each proposed tool has its hosted route,
  deterministic output contract, consented AFP import and accessibility/privacy evidence.
- Wedding phase choices update adjacent visible content within the current visit; they do not create
  a second planning authority or silently persist a profile choice.
- Run-sheet context actions remain typed A2UI intents over the existing database projection. Fixed
  milestones are explicit run-sheet records, not every confirmed item, and vendor visibility remains
  an opt-in projection that excludes private notes.

## 2026-11-03: Batch 2 magnets share one declared-writer local profile

- Public Wedding magnets use the versioned `weddingMagnetProfileFields.v1.json` registry as their
  field, validation, provenance and writer authority. The static Wedding site consumes a generated
  copy, while executable parity tests prevent it from drifting from the workspace contract.
- The public profile stays browser-local until the visitor explicitly chooses an existing account
  handoff. Every value retains its source tool, update time and bounded history; one magnet cannot
  silently overwrite a field it is not declared to write.
- Batch 2 launch articles remain unpublished until the corresponding deterministic engine, reviewed
  content set and workspace handoff are present. A shared profile and document subtype alone are not
  evidence that Countdown, Invitation or Palette products are available.
- Chrome or Edge built-in language models are an optional read-only fallback for Master Agent text.
  Their output cannot invoke tools or create AFP events because the browser API does not provide the
  required model-cost and provenance evidence. Server-backed Agent Settings remain the authority for
  persistent or actionable work.
# 2026-11-03 - WED-323 action-specific decisions and Batch 2 intake handoff

- A Wedding decision action must name and open its actual consequence. A pending RSVP opens the
  existing reminder draft/approval/send flow in place; research tasks open readable evidence, not a
  generic task restatement.
- Research summaries may use saved Wedding artifacts, confirmed allocations and stated
  preferences. If live evidence is absent, the UI records the exact verification gap and must not
  invent routes, prices, availability or vendor facts. Overall wedding budget decisions are never
  used as the named scope or spend for transport/access work.
- Generated transport and hen-night briefs use the existing Wedding artifact AFP projection and
  Documents surface. The recommendation is a compact, clickable projection of that same evidence.
- Batch 2 profile intake extends the canonical `omnyid.wedding.magnetProfile.v1` registry. It is a
  reviewable prefill only: each fact retains source/result provenance, sensitive-tier facts default
  off, and the existing Wedding intake remains the sole confirmation and AFP-write authority.

# 2026-11-03 - WED-324 bounded decision research and non-visible Wedding retrieval

- Research enrichment is deliberately bounded to the currently ranked Wedding decision and its
  immediate successor. Later work keeps its ordinary task projection until it reaches that window,
  preventing speculative research and unnecessary inference cost across the future queue.
- A linked saved report is the evidence authority for its decision. Vendor research, RSVP follow-up,
  readable report and ordinary task actions open their existing surface in place; ordinary task
  opening continues to expose the existing owner and assignment controls.
- Public Wedding GEO work in this slice is non-visible infrastructure only: locale/canonical/social
  metadata, JavaScript-only question-and-answer semantics for existing stage choices, a deterministic
  public sitemap and crawler policy. No unsupported Organization/entity or ABN claim is emitted.
- Search/retrieval crawlers may access public pages while named model-training crawlers are opted out;
  private account, workspace, RSVP, claim and operational paths remain excluded.
- Cross-device Batch 2 import consumes the shared versioned magnet profile or a supported live Budget
  Reality Check result. It produces reviewable intake prefill and does not create a parallel store or
  bypass the existing intake confirmation and AFP-write boundary.

# 2026-11-03 - WED-326 Binder delivery and signed-in magnet continuation

- A Binder request has two independent success paths: the authenticated provider acceptance is
  recorded as email evidence, while the response always returns the canonical public downloads and
  Wedding workspace continuation URL. The page must not strand a couple when an inbox or provider is
  delayed, and it must not claim delivery when only provider acceptance is known.
- A failed Binder delivery is immediately retryable. Successful delivery is deduplicated for 24 hours
  and a concurrent pending request for five minutes, preventing duplicate sends without turning a
  transient provider failure into a day-long block.
- The three optional venue-quote articles are one server-owned constant used by Binder and Wedding
  registration mail. They remain visually and textually secondary to download and verification.
- Public lead-magnet continuation checks the existing authenticated session. Signed-in visitors see
  `Add to your plan`; everyone else keeps the registration handoff. Both paths reuse the existing
  profile, consent review and AFP import authorities.

# 2026-11-03 - WED-327 crawlable Wedding pages and aggregate Batch 2 measurement

- The three standalone Wedding planning landing pages remain public organic-search pages because
  they are independently useful and listed in the sitemap. They therefore use self-referencing
  canonicals instead of declaring themselves duplicates of `/wedding/`.
- Canonical, social and structured metadata is generated deterministically for public Wedding HTML.
  JSON-LD remains inert data and is excluded from executable-script CSP hashing; the executable
  `script-src` policy is not loosened.
- The public vendor directory renders canonical database records in initial HTML. Client JavaScript
  may enhance it, but is not the content authority. Individual vendor pages do not server-render
  imported photos until licence evidence has been reviewed; business identity still does not imply
  availability, price or suitability.
- Unknown root routes return 404. Legacy root aliases redirect to one canonical document, while the
  compatibility `/docs/*` surface is explicitly non-indexable.
- Batch 2 profile-import measurement stores only bounded counts and event names. Wedding facts,
  answers and free text are not analytics properties; the existing profile and intake remain the
  state and provenance authorities.

# 2026-11-04 - WED-328 Email Routing control plane, public metadata and shared catalogue

- Cloudflare Email Routing control-plane access uses one restricted, file-backed secret for the
  transactional, vendor-mail and operator-relay consumers. Local configuration points to a
  gitignored ACL-restricted file; Oracle mounts the existing root-owned `0600` runtime file. Token
  rotation is verified with non-mutating per-capability probes and never requires the value or its
  fingerprint in logs, Git, evidence or command arguments.
- A token capability check does not authorise a rollout. Rotation makes no DNS, Worker, route,
  allowlist, feature-flag or message-send change, and the existing runtime file path is retained so
  future deployments cannot revive separate stale token copies.
- Every indexable, unauthenticated OmnyID page uses `en-AU`, a truthful self-canonical, Open Graph
  and Twitter metadata, plus Organization, SoftwareApplication and WebPage or Article JSON-LD.
  Articles name Casper Wu and carry dates. Campaign duplicates are either self-contained indexable
  pages or excluded from both indexing and the sitemap; an executable sitemap smoke test enforces
  the contract for future pages.
- Wedding stage names and the existing workspace task slice now derive from one versioned catalogue.
  Public Countdown publication remains false until the complete vendor timing catalogue and reviewed
  Australian legal block are present; shared authority is not evidence that the public tool is ready.
- The future growth panel is a rebuildable, admin-only projection over existing AFP, auth, billing
  and first-party site measurement authorities. It does not use an LLM for routine analytics, does
  not infer revenue from client events, and does not claim 30-day cross-session attribution without
  explicit persistent-attribution consent.

# 2026-11-04 - WED-329 shared Countdown timing authority

- `wedding-catalogue.v1` is the authority for the public Countdown and the planner's dated catalogue
  tasks. It contains 65 unique tasks across the six established stages. All 31 vendor categories use
  the existing planner lead-time rules; the vendor decision pipeline imports those rules rather than
  maintaining a second table. The public wording calls them planning estimates, never availability
  or booking guarantees.
- For a vendor window, the public target is the earlier edge of the existing ideal research range.
  This follows the project's ample-preparation rule. A couple still confirms the supplier's actual
  availability, hold, booking and final-information deadlines directly.
- Federal NOIM wording is limited to current Attorney-General's Department guidance, section 42 of
  the Marriage Act 1961 and the federal NOIM page, checked 2026-11-04. The planning reminder is three
  months before the ceremony, while the legal boundaries remain no more than 18 months and at least
  one month before. Unverified state-specific lodgement statements are excluded.
- The public Countdown is deterministic and browser-local. A short plan keeps all tasks, moves
  incomplete past targets into `Catch up now`, and never displays an unusable past target. Its share
  fragment contains only the date and completed catalogue IDs; print and ICS output contain no
  names, email addresses or Wedding profile fields. No LLM or public server processing is involved.
- Countdown readiness is derived from executable catalogue coverage and generated-static parity,
  not a hand-edited launch flag. Invitation wording and palette publication still require their
  separately documented inclusive-language, professional-content, licence and diversity reviews.

# 2026-11-04 - GROWTH-00 event, KPI and privacy boundary

- `growth-events.v1` maps every canonical growth event to a named existing authority or marks it
  absent. In particular, Binder submission is not download evidence, and refunds are unavailable
  until the signed billing ingress accepts and reconciles them. Historic acquisition remains
  unknown when the corresponding touch was never recorded.
- A distinct canonical `wedding_plan_id` is the acquisition, activation, retention and payment
  unit. Registration is a user event, but only the first authorised durable Wedding scope creates
  an acquired Wedding. Partner acceptance is engagement and never increments acquisition.
- Activation v1 is limited to a durable saved intake plan, meaningful budget decision, selected
  vendor follow-up record or resolved decision. Page views, login, home arrival, quiz completion,
  partner acceptance and unsaved/generated AI output do not activate a Wedding.
- Cross-session attribution is false-default. Same-session attribution may use the existing opaque
  visit reference. A future persistent identifier requires explicit opt-in, no GPC/DNT signal, an
  approved privacy-impact notice, 30-day maximum touch/link life and deletion on revocation. Raw
  anonymous measurement has a 30-day target that GROWTH-01 must implement and prove; linked
  projection retention remains disabled pending that review.
- Growth metadata is allowlisted and excludes names, email, phone, guests, dietary/access details,
  messages, quote text, budget amounts, user IDs and Wedding IDs. Source IDs and tenant-scoped joins
  remain internal. De-identified rollups require periodic re-identification-risk review.

# 2026-11-04 - GROWTH-01 replay and raw-retention boundary

- Public measurement identity is created in the browser before transport and is unique within one
  opaque visit. The database key is `(visit_id, event_id)`, so network and navigation replays are
  harmless without treating a different event in the same visit as a duplicate.
- `sendBeacon` is delivery-attempt evidence, not acknowledgement. Beaconed events retain their IDs
  in session storage until a later same-origin fetch is acknowledged. This storage remains
  session-only and is not the unapproved 30-day cross-session attribution identifier.
- The approved root capture surface is `/` only. Wedding capture remains `/wedding` and its child
  paths; arbitrary root, workspace and private paths fail closed. Root and Wedding reuse the same
  same-origin visit and first landing snapshot.
- Raw public sessions and their cascading events are retained for at most 30 days and drained in
  bounded batches. GPC, DNT and known-bot suppression remain mandatory, and no third-party tracker
  is introduced.

# 2026-11-04 - GROWTH-02 same-session acquisition boundary

- Registration may carry only the existing 12-character opaque session visit. Campaign, landing
  and intent fields are resolved from the server-held measurement row; the registration client is
  never trusted to submit attribution facts.
- One visit can link to one newly created user, and one user can attach that link to only the first
  tenant-scoped Wedding plan. Existing-account login, partner acceptance and a swapped visit or
  Wedding cannot create or replace acquisition.
- First-touch and last-non-direct-touch are deterministic, time-bounded models. Direct, internal
  and unknown touches never overwrite a valid last non-direct touch; absent history remains
  unknown rather than being inferred as organic social.
- The browser link remains sessionStorage-only. A persistent cross-session identifier is still
  disabled until explicit opt-in exists and GPC/DNT are absent. Database touches and identity links
  expire or cascade within 30 days; this does not authorise a persistent cookie or localStorage ID.

# 2026-11-04 - GROWTH-03 activation projection boundary

- `activation-v1` recognises exact persisted intake-profile, meaningful budget-decision, selected
  vendor-follow-up and durable decision-resolution AFP shapes. Subtype and content kind must agree;
  passive views, login, generated drafts, unsaved previews and partner-invite acceptance never
  activate a Wedding.
- The projection unit is the existing tenant-owned Wedding ledger and `wedding_plan_id`. This lets
  delegated partner actions in the same ledger contribute without allowing an identical plan label
  in another account to merge with or increment that Wedding.
- The projector persists source message IDs, event names, timestamps, definition version and counts
  only. It never copies budget amounts, vendor details, decision text, messages or profile values.
- Source/event uniqueness makes retry and cursor rewind idempotent. Wedding creation and first
  activation are singletons; meaningful activity counts qualifying source actions once per Sydney
  calendar day. A deleted or unauthorised source does not project.

# 2026-11-04 - GROWTH-04 payment reconciliation boundary

- `billing_events` remains the signed provider authority. Growth accepts only live, paid one-off
  Wedding Checkout success and cumulative `charge.refunded` facts; checkout start, test mode,
  unpaid state and arbitrary client amounts are never revenue.
- The Checkout Session and PaymentIntent carry server-bound account, canonical Wedding, resolved
  Stripe price and product-key metadata. The requested Wedding must already belong to the account;
  multiple Weddings require an explicit identifier rather than a guess.
- PaymentIntent is the transaction identity. Exact event IDs and distinct success event IDs are
  both replay-safe, while cumulative refunds update partial/full state without deleting purchase
  history. A mismatched owner, Wedding, currency, price or product fails closed.
- Gross, tax when provided, cumulative refund, first purchase and 30-day maturity are reportable.
  Profitability is not: it remains explicitly incomplete until the effective append-only cost
  revision contains fixed payment cost, payment rate, service cost and the transaction has tax.

# 2026-11-04 - GROWTH-05 advertising spend import boundary

- A committed spend fact is an immutable, bounded CSV/manual source row plus reviewed conversion
  metadata. The browser never supplies a trusted parsed row; commit reparses the bounded source.
- SHA-256 identifies exact files and canonical source facts. Exact retries return the original
  receipt and overlapping files skip existing facts, so a renamed upload cannot double spend.
- Aggregation grain is explicit. Mixed account/campaign/ad-set/ad/creative/placement rows require
  an operator to choose one exact grain; totals are not silently combined with their details.
- Source currency and source amount remain intact. AUD is a separate reviewed value with rate,
  source and date. Corrections append operator, time, deltas and reason; source rows never mutate.
- CSV parsing executes nothing. Formula-like cells are prefixed for presentation/export, while
  size, row, column, cell, numeric, date and currency boundaries fail closed.

# 2026-11-04 - GROWTH-06 KPI time and maturity boundary

- Report dates are Australia/Sydney calendar boundaries resolved through IANA timezone rules, not
  UTC dates or assumed 24-hour durations. Current and previous periods have equal calendar length.
- A KPI always carries its numerator, denominator, unit, maturity and a typed available,
  provisional or unavailable state. Zero denominators and missing inputs never become zero rates.
- Days-one-to-seven return excludes activation day and immature Weddings. Canonical Wedding ID is
  the unit; duplicate source observations merge activity dates rather than adding denominators.
- Meta landing views remain provider-reported context. Only deduplicated eligible first-party
  landing sessions may be the OmnyID cost-per-visit denominator.
- Daily rollups retain only date-level counts and money minor units, never Wedding content or
  identities. Incremental refresh always revisits the mutable trailing 30 days and reaches farther
  back for payment or spend corrections recorded after its checkpoint.
- The six-card comparison is assembled on the server from current and equal previous windows.
  Seven-day activation/return and 30-day paid CAC stay provisional until their cohorts mature;
  missing spend and zero denominators remain unavailable rather than looking like performance.

# 2026-11-04 - GROWTH-07 admin API boundary

- Growth analytics is absent unless `OMNYID_GROWTH_ANALYTICS_ENABLED` is explicitly true. Every
  route still authenticates and checks the existing operator allowlist; navigation is not a gate.
- API filters are server-resolved and bounded. Results carry the definition, Sydney window,
  attribution model and coverage warning; raw AFP and private Wedding content are never returned.
- Meta landing views and imported spend remain separate from first-party sessions until an exact
  stored campaign key joins them. The dashboard must show unmatched rows, not guess attribution.
- Exports are aggregate-only, formula-safe and operator audited. Benchmarks remain empty until an
  operator creates a revisioned target; a generic industry target is not silently substituted.

# 2026-11-04 - GROWTH-08 operator experience boundary

- Growth analytics is a panel in the existing authenticated Cost/Usage shell, not a separate admin
  product. The backend remains the calculation and permission authority.
- Date inputs are drafts until Apply, and inactive detail tabs do not fetch. Refresh updates the
  active evidence without replacing the focused tab control.
- Unknown, provisional and unavailable are first-class labels. Tables are the canonical accessible
  representation; visual embellishment must not become the only way to read a result.

# 2026-11-04 - GROWTH-09 benchmark and export boundary

- Growth targets are append-only operator decisions, not external facts. Each revision records its
  author, rationale, effective window and predecessor; the product ships no fabricated benchmark.
- KPI units and comparison direction are server policy. Rate targets use basis points and cost
  targets use AUD minor units per canonical denominator, so a client cannot reinterpret a target.
- A target does not produce a success verdict for an unavailable, provisional or small sample.
  The panel exposes numerator, denominator, maturity and data-quality context alongside it.
- Aggregate CSV export requires the same authenticated operator boundary as the panel and creates
  a dedicated audit receipt. First-party evidence and Meta-reported evidence remain separate.

# 2026-11-04 - GROWTH-10 disposable release boundary

- A release candidate is exercised through the real registration, session, router, database and
  production UI surfaces. Component-only fixtures cannot substitute for this boundary.
- The harness refuses non-loopback or non-`omnyid_test` databases, uses only synthetic
  `@omnyid.test` accounts, disables external mail/provider integrations and owns cleanup of its
  tmpfs database and child processes.
- False-default is tested before enablement: the route must be absent and the Growth audit count
  unchanged. Enabled tests then reuse canonical source routes/projectors instead of writing KPI
  totals directly.
- A passing disposable run is not hosted evidence. Oracle runtime provenance, flag-off storage
  observation and rollback remain separate deployment-stage facts.

# 2026-11-04 - WED-330 assessment boundary

- Marketing assessments are discovery inputs, not implementation truth. Every proposed gap is
  checked against the current Wedding AFP/A2UI/public-site implementation before work begins.
- Fictional examples must be visibly labelled as examples and use original composite details;
  they are never testimonials, usage claims or customer outcomes.
- Replanning presentation must project existing guest, budget, booking, task and outreach
  capabilities. It must not introduce a parallel Wedding plan or imply that OmnyID changes a
  booking or sends a message without approval.
# 2026-11-05 - WED-331 no-account vendor response and quote-study activation boundary

- A vendor who has not claimed an OmnyID listing may respond through the existing quotation-response
  portal only after the couple has an active, unexpired, unrevoked quotation-context grant for that
  exact vendor and thread. The authenticated couple issues a one-time capability; the browser keeps
  the raw token only long enough to copy the fragment URL. Claiming a listing is not an authority
  prerequisite, but an unrelated vendor, thread or wedding cannot reuse the link.
- The public quote-analysis page remains false-default. Compose now passes the existing
  `OMNYID_WEDDING_QUOTE_STUDY_ENABLED` switch into the homeserver, but activation still requires a
  hosted ClamAV, private SeaweedFS and OpenRouter readiness check plus one consented synthetic
  upload/deletion proof. Presence of the page or server route alone is not release evidence.

# 2026-11-05 - Shared SeaweedFS clients declare an AWS SDK behaviour version

- Any directly constructed AWS service config must set an explicit behaviour version before
  creating its client. The current AWS SDK panics at runtime when `Client::from_conf` receives a
  config without one; compilation and raw TCP reachability do not detect that failure.
- The shared SeaweedFS client uses the SDK's current behaviour version, so uploads, downloads,
  exports, vendor photos and quote-study storage keep one tested configuration rather than each
  route creating a separate client.

# 2026-11-05 - Quote study keeps strict OpenRouter routing with model-supported parameters

- The quote-study route continues to require provider support for every request field and denies
  provider data collection. It must not weaken those controls to make routing succeed.
- Requests to `openai/gpt-5-mini` omit `temperature`, which that model does not advertise as a
  supported parameter. Structured JSON and bounded completion tokens remain explicit and tested.

# 2026-11-05 - WED-332 bounded research window and explicit assignment delivery

- Funded Wedding research is limited to the current decision and its immediate successor. Resolving
  or deferring the current item advances that two-item window by one; it does not pre-research the
  remaining queue.
- Assign is the authority boundary for delivery. The existing account-scoped AFP responsibility
  record is saved first, then a server route attaches the newest task-specific research to email.
  When the address belongs to another OmnyID user, the same bounded handoff is also stored in that
  recipient tenant with no source-workspace access grant.
- Delivery fingerprints include the research revision. Exact retries are idempotent, while newly
  generated research can be delivered as a new revision. Recipient email addresses are retained
  only as digests in delivery receipts.

# 2026-11-05 - WED-333 Invite Proposals reuses vendor workflow authorities

- Invite Proposals is a mode of the existing Wedding Home vendor card, not a marketplace, second
  inbox or parallel AFP system. Search state remains mounted when the couple switches modes.
- Saving a proposal brief is a private ledger action. Its AFP/A2UI record is pending approval,
  explicitly declares `external_action: false`, and cannot mark a vendor Enquired. A later slice
  must convert each approved recipient into the existing permission-fingerprinted outreach thread.
- A proposal batch is only a presentation convenience. Each vendor retains an isolated thread,
  delivery receipt, response capability and lifecycle projection. Budget and phone sharing default
  off; the first release caps selection at five recipients.

# 2026-11-05 - WED-334 category intent and lifecycle detail stay separate from visible query state

- Vendor category chips are structured search constraints. They must not rewrite a couple's typed
  search wording, and both the selected category and freeform descriptors feed the same search and
  ranking execution.
- Lifecycle detail is a projection over existing AFP messages, quote artifacts and booking events,
  not a second vendor inbox or booking store. An unsent message is labelled Draft; a quote is not a
  booking; and only an explicit booking-confirmed ledger event may display Booking confirmed.
- The lifecycle panel may compare another received quote in place, but the quote source and its
  normalized analysis remain reopenable through the existing Documents authority.

# 2026-11-05 - WED-333 proposal eligibility consumes directory authority and fails closed

- The authenticated route requires a verified vendor claim plus the existing verified agent link.
  A verified business email is a separate route; an unclaimed listing with an email can use only
  the existing scoped, expiring no-account capability. These states must not be conflated.
- Inactive, disputed, opted-out, category-mismatched, explicitly interstate and no-channel vendors
  cannot be selected. The UI explains the exclusion without leaking internal policy fields.
- This browser projection is preparation evidence only. A future external transition must re-run
  eligibility server-side, check provider suppressions and enforce per-wedding, vendor and
  destination rate limits before it creates an approval request or delivery attempt.

# 2026-11-05 - WED-333 approval spends quota only on a new external transition

- Invite Proposals preview and preflight are read-only. They never consume per-wedding, vendor or
  destination send quota; only the first approval of a new exact-content fingerprint does.
- One approved batch retains an isolated outreach thread and stable Message-ID per vendor. A retry
  first reconciles sent-mail evidence and cannot duplicate a successfully accepted message.
- An unclaimed vendor's initial path is its verified private business email. The existing scoped
  no-account quote capability is created only for a real quote transaction, so the UI must not
  imply that the invitation email already includes a public vendor link.

# 2026-11-05 - WED-336 account-scoped persona presentation and bounded operations reporting

- Hiding Sprout and choosing a persona image are account-scoped server preferences. The image is a
  small validated WebP, JPEG or PNG data URL; local paths, SVG and remote image URLs are rejected.
- Wedding subtasks are child task events in the existing AFP ledger, identified by
  `parent_task_id`; they do not form a second task store. Suggestions are deterministic and never
  enter funded research unless the user explicitly chooses Research for that child.
- The weekly operator email reuses existing aggregate Growth and public Wedding measurements. It
  contains no account identifiers, tokens, page text or private Wedding content, accepts only the
  fixed operator recipient, and uses a migration-backed weekly receipt to avoid duplicate sends.
  Credential reminders consume expiry-date metadata only, never credential values.

# 2026-11-05 - WED-337 cached vendor count is not descriptive-query coverage

- The vendor directory remains the first, low-cost candidate authority, but a count of generic
  category rows does not prove that a descriptive request has been answered. Descriptive terms
  must appear in evidence for at least three cached candidates before live discovery is skipped.
- Ranking Policy V2 remains the sole final ranking authority. The coverage check decides only
  whether to gather more evidence; it never declares suitability, availability or verification.
- Vendor source verification and couple suitability remain separate. New directory records are
  unclaimed and carry explicit pricing, availability and package caveats until vendors confirm them.

# 2026-11-05 - WED-338 Invite Proposals publishes a category opportunity, not a recipient batch

- The Wedding Home Invite Proposals mode no longer asks the couple to choose recipients. It
  publishes a category and service-area opportunity. Only authenticated vendors with a verified,
  active claimed listing in that category can discover it; publication is not an enquiry or send.
- Publishing and closing are tenant-private AFP lifecycle events. The global opportunity, grant,
  response-fingerprint and aggregate-event tables are operational routing projections, not a
  parallel wedding ledger. Accepted proposal content is written only to the couple's private AFP
  schema and reuses the Documents projection.
- An unclaimed vendor gets a 256-bit bearer capability whose plaintext is returned once and never
  stored. Its digest expires after 14 days, responses are replay-suppressed, public responses are
  no-store/no-referrer/noindex, and closing an opportunity atomically revokes every grant.
- Admin visibility is category-level counts only: open opportunities, replies, unique claimed-
  vendor views and links created. Couple identity, brief text, response bodies and capability
  values are excluded from the operator rollup.
# 2026-11-06 — WED-340 separates vendor-published supply from couple availability evidence

- `wedding_vendor_availability` remains append-only, couple/plan-scoped evidence
  about a vendor. It is not a vendor calendar and will not store vendor-wide
  offers.
- Vendor limited-date specials use separate offer and slot records because a
  useful opportunity is date + space + session + package, not a date alone.
- Internal pricing is a separate ciphertext-only record. Public/couple queries
  operate on venue-approved guidance and cannot serialize internal formulas.
- Exact date/package/price detail is projected only after Ranking Policy V2
  selects a vendor into the couple's top three. Base map markers disclose only
  identity, approved media/location and that a special may apply.
- An enquiry never creates a hold. Vendor confirmation, a provisional hold
  with expiry, and a booking are separate explicit state transitions.
- Limited Specials will reuse existing claim authority, secure capability,
  Leaflet map, enquiry approval, masked mail, referral and AFP components.
  Applying migration 0149 creates no active offer and enables no rollout flag.

# 2026-11-07 — WED-340 commercial terms belong to the available date

- Offer-level commercial facts are defaults. Each date + space + session can
  carry its own maximum capacity, minimum spend, indicative per-head amount,
  inclusions and public conditions because quiet-date terms can differ.
- The indicative total is calculated from vendor-approved facts as
  `max(minimum spend, guests × per-head price)` plus only known approved fees.
  The couple's category budget is never used to set or alter that price.
- Vendor command routes require the existing verified claimed-listing authority
  and a false-default account allowlist. Vendor-wide supply uses versioned
  operational events; a couple AFP event begins only when a couple creates an
  enquiry, hold, quote, booking or another couple-specific consequence.
- Enquiry, provisional hold and booking remain separate states. Pausing cannot
  erase a hold, and an offer with an active hold cannot be withdrawn silently.

# 2026-11-07 — WED-340 management links exchange once and share command services

- A vendor management link contains a 256-bit secret in the URL fragment so it
  is not sent in the initial HTTP request, referrer or ordinary server log. The
  database stores only an HMAC-SHA-256 digest and short lookup prefix.
- The link exchanges once for a 30-minute HttpOnly, Secure, SameSite=Strict
  session and a separate CSRF secret. Reuse, expiry, revocation and rotation
  fail with the same unavailable response; creating a generation consumes all
  earlier offer-scoped sessions.
- The capability never confers account access and cannot submit vendor or offer
  identifiers. Its scope comes only from the server-side grant. Claimed portal
  and link actions call the same optimistic, idempotent command services.
- Operators may issue a link for an unclaimed listing only when both the
  false-default rollout allowlist and existing operator authority permit it.

# 2026-11-07 — WED-340 search receives a safe special signal before exact details

- The canonical vendor-search request may carry the couple's exact selected
  date and guest count. A season, vague date or absent count stays unknown; the
  server does not invent a date or party size.
- Before top-three selection, a vendor special contributes only a fresh,
  vendor-confirmed availability signal. The browser does not receive offer or
  slot identifiers, package copy, price, inclusions, conditions or other dates.
- Stale, paused, withdrawn, unpublished, unapproved, out-of-range and
  over-capacity slots fail closed in the server query. Ranking Policy V2 may
  use the surviving availability fact, with a couple-facing explanation.
- Effective special pricing must be computed and returned by the later
  server-validated top-three projection. Sending every candidate's price to a
  client-side ranker and merely hiding it in the UI is not an acceptable gate.
- Discovery has a separate false-default flag and account allowlist from vendor
  management, so enabling vendor editing does not silently expose offers to
  couples.

# 2026-11-07 — WED-340 map discovery is an exact-date view, not a vendor calendar

- Limited Specials may return a bounded marker only when an active, approved,
  fresh slot matches the one date the authenticated couple explicitly queried.
  Repeated range queries and full date inventory are not part of this contract.
- Marker data is limited to directory identity, coordinates, locality, safe
  description, style tags, aggregate rating and a photo backed by the existing
  live owner-photo licence receipt. Package terms, price and internal IDs stay
  behind the later server-validated top-three projection.
- The month calendar is a visual context for that one confirmed date. It must
  not imply that unmarked days are unavailable, and it always carries the
  indicative/subject-to-confirmation warning.
- Hover is supplementary: Leaflet markers retain keyboard titles and the same
  selection is exposed through an accessible list and detail card below.

# 2026-11-07 — WED-340 location and guest filters are server feasibility gates

- Sydney, radius and the canonical guest count are search inputs only. Using or
  changing them in Limited Specials must not mutate the couple's profile,
  wedding date, guest ledger or vendor records.
- Radius and hard capacity feasibility are enforced in the authenticated
  server query. A browser cannot recover distant or capacity-incompatible
  offers merely by hiding controls or altering client-side marker data.
- Approximate distance is calculated from stored vendor coordinates and the
  query centre, rounded for display and never presented as travel time.
- Zoom clusters are an accessible presentation of already-authorised markers,
  not another ranking or disclosure authority. Cluster expansion cannot fetch
  package terms, offer identifiers, wider date inventory or internal prices.

# 2026-11-07 — WED-340 exact commercial guidance is a server-ranked top-three projection

- Limited Specials runs the availability, personal-utility, evidence and
  actionability stages on the server. The browser may provide bounded search
  inputs but cannot nominate vendor IDs or assert rank.
- Unknown distance, price, style or review evidence receives a neutral prior:
  it is not treated as a failed requirement and does not gain an artificially
  high score from a smaller denominator. Hard date/capacity failures remain
  excluded before ranking.
- The couple's category budget may affect utility and its explanation but is
  never an input to the vendor's price calculation. Approved date terms alone
  determine the indicative total.
- Marker rows and candidates outside the current top three receive no package,
  minimum-spend, per-head, inclusion, condition or inventory identifier fields.
  The authenticated top-three detail carries opaque offer/slot IDs and the
  exact revision solely so pre-send approval can recheck and bind the receipt;
  those IDs confer no authority and stale/swapped values fail closed.
- Coordinates, preference facet IDs and budget travel in an authenticated JSON
  POST body, not a URL query string, to keep them out of ordinary access logs.

# 2026-11-07 — WED-340 outcomes reconcile through AFP; operators do not resend

- A Limited Special enquiry reuses the ordinary explicit-preview vendor send.
  Its private draft and sent AFP records carry the exact offer, slot and slot
  revision; the server accepts a link only after finding that tenant's matching
  persisted provider receipt and conversation thread.
- Quote, tour, hold, booking, lost and unknown states are a read projection over
  that conversation plus authoritative slot state. Message bodies and private
  pricing are not copied into the operational special-offer tables.
- Delivery failures are bounded, content-light and visible as operator counts.
  An operator cannot retry a couple's message: retry remains in the existing
  couple-owned approval flow so an old approval cannot become a new send.
- Provisional holds are explicit vendor actions, hidden from discovery, expire
  automatically, and may not exceed seven days. Current UI uses a clear 48-hour
  hold action.

# 2026-11-07 — WED-341 guest detail requests extend protected RSVP links

- The couple may ask a named household to confirm name, email, phone and
  relationship in the same expiring, revocable RSVP capability. No second
  public contact form or guest store is introduced.
- Invitation previews remain free of contact addresses. After link creation,
  the private couple UI resolves the already-saved guest email and opens a
  reviewed native mail draft; OmnyID does not turn the RSVP feature into an
  outbound relay.
- Guest-supplied fields are accepted only when the server-stored capability
  requested them and are appended as a successor guest-profile AFP record in
  the same tenant ledger. Other households cannot be addressed by the token.
## 2026-11-08 - WED-342 Limited Specials uses verified, bounded availability authority

- A Limited Special remains vendor-authored indicative availability, not a booking guarantee. Exact
  commercial terms and inventory identifiers are revealed only for the couple's top three ranked
  matches; broader map markers disclose only current indicative availability.
- Private management links are reusable only until a bounded expiry, rotation or revocation. Each
  exchange creates a short-lived, CSRF-bound, operation-scoped session and grants no account access.
- A booked date can return to availability only through the explicit cancelled-booking transition,
  with a retained reason, fresh confirmation window and append-only event. Silent state reversal is
  forbidden.
- Discovery ranks a bounded candidate pool before applying the UI display limit. Missing evidence is
  unknown rather than a negative match, and unknown mandatory costs cannot support a budget-fit
  claim.
- The selected special date enters the ordinary draft/approval pipeline and respects the same
  per-enquiry date-sharing control. The email send, AFP receipt and special-slot linkage remain
  separate idempotent facts.
## 2026-11-08: Limited Specials availability and shortlist reactions remain evidence-scoped AFP projections

WED-343 presents an open vendor calendar date as dated evidence, not as a
couple-specific availability confirmation, temporary hold, or booking. Those
four states use distinct labels and authorities. Missing capacity, price or
accessibility evidence remains `unknown`; it is never converted into a failed
requirement or a permanent green suitability badge.

Interested, favourite, concerned-with-reason and need-more-information are
append-only `wedding_vendor_shortlist_preference` events in the existing
account-scoped Wedding AFP ledger. A favourite also projects into the existing
vendor lifecycle filter. Quote comparison continues to read the canonical
quote artifacts and links extracted totals and inclusions back to their source
artifact; it does not create a second quote or vendor store.
## 2026-11-08 — WED-344 vendor-link adoption is content-light and availability remains scoped evidence

- Operator-created calendar links reuse the existing 256-bit digest-only,
  expiring, revocable vendor-offer capability. A QR is generated locally from
  the one-time displayed link; no QR service receives the bearer secret.
- Link visits count unique exchanged sessions. A signup attribution is accepted
  only when both the account and its claim were created after that exact grant,
  so an existing claimed vendor revisiting a link is not reported as a signup.
- `calendar_open`, direct `vendor_confirmed`, a bounded provisional hold and a
  confirmed booking remain four different authorities and couple-facing
  labels. An open calendar never becomes a booking or permanent green badge.
- An optional Loom greeting is stored on the existing household-scoped RSVP
  capability, not guest answers or a new message system. Only HTTPS Loom share
  or embed URLs are accepted, and prior suggestions remain owner scoped.
# 2026-11-10: Coupled public quote assets are versioned and missing prices remain unknown

WED-351 treats the public quote page HTML, deterministic engine, controller and
component CSS as one browser contract. Their URLs carry the same release token
so an older cached controller cannot operate a newer DOM. The non-user
honeypot is also hidden in HTML, rather than relying on CSS alone.

A quote without a stated or user-applied core package price has a `null`
estimated total. It is never formatted as A$0, used to name a cheaper vendor or
divided into a per-guest figure. Explicit analysis may apply only
source-validated, high-confidence fields that are still unset; ambiguous terms
remain choices and every applied value remains editable and source-linked.

Limited Specials permits map images only from OpenStreetMap's tile hosts under
the workspace CSP. Filter edits are draft state until the couple selects
`Update map`, avoiding resource churn on each keystroke. Date enquiries build a
directory-backed choice card and reuse the existing reviewed vendor-outreach
composer and information permissions in place; they do not navigate through a
synthetic vendor search or introduce another send path.

# 2026-11-10 — WED-352 vendor lead feeds are listing-bound capabilities and Wedding databases are projections

- A vendor proposal lead URL is a 256-bit capability bound to one active vendor
  listing. Only an operator or that listing's verified claimant may issue or
  revoke it. The plaintext token is shown once in a URL fragment; only its
  digest is stored. A new link revokes the old one and every request rechecks
  expiry, revocation, listing status, category and service-area eligibility.
- The unauthenticated feed grants no account access and returns only the brief
  and context the couple explicitly published through Invite Proposals. It is
  no-store, no-referrer and noindex, and token-scoped rate limits protect both
  reads and replies. Proposals, indicative suitable dates and requests to
  notify the couple all reuse the existing response row plus tenant-private AFP
  document; an offered date remains evidence, never a hold or booking.
- WED-338's aggregate-only operator projection is superseded only for the
  authenticated operator surface requested for proposal support. It may show
  the account email and the submitted category, date, location, guest count and
  brief, but must not query or expose unrelated messages, documents, budget or
  wedding history.
- The Database Wedding plan is synthetic and read-only. Budget, Timeline and
  Seating rows are calculated from the same account-scoped Wedding AFP messages
  each time the view renders; no database records are written. The projected
  database opens on Budget by default while user-created databases and the
  existing run-sheet profile remain independently available.

# 2026-11-10 — WED-354 authenticated browser state is account-only and quote sharing is content-free

- Supplying an authenticated account id always resolves mutable browser state
  to that account's namespace. It never reads a browser-global legacy value as
  fallback. Anonymous public handoffs may retain their explicit one-time import
  path, but successful import consumes them.
- The encrypted Profile Ledger's payload, salt, consent marker and session
  fallback key use the same account scope. Switching accounts in one browser
  re-scopes the ledger before profile or consent surfaces read it.
- The Wedding Database Run sheet is a read-only projection, like Budget,
  Timeline and Seating. Confirmed arrival or on-site times in account-scoped
  vendor messages may become source-linked day-of rows; they do not create a
  second scheduling authority.
- Public quote-sharing PDFs are generated in memory from the reviewed browser
  snapshot and sent as an attachment. The database stores only event id,
  timestamps, delivery status and a coarse provider error class. It never
  stores proposal text, calculations or recipient email addresses.
# 2026-11-10 — Authenticated Wedding browser mirrors use an account namespace

- Shared starter plan and workspace identifiers are product templates, not tenant boundaries.
- Every mutable authenticated Wedding browser mirror must include the signed-in account ID even when its durable source is AFP. Unauthenticated quiz/lead-magnet handoffs remain explicitly separate import inputs.
- OAuth access to alpha integrations is a server-enforced account grant, not a presentation-only warning.

# 2026-11-10 — WED-356 Overview notes and vendor-card media reuse canonical authorities

- Budget, Guests and Seating notes created from Wedding Overview are ordinary
  account-scoped AFP `note` records with a `wedding_overview_note` subtype. The
  Overview and Notes view project the same message; there is no separate note
  database or browser-global fallback.
- Task assignment persists through the existing responsibility projection and
  updates in place. A successful assignment does not reload the whole Wedding
  workspace.
- Vendor comparison photos remain restricted to approved first-party assets,
  managed public-photo routes and the authenticated Google media proxy. The
  image-overlay heart writes through the existing favourite/selection ledger;
  it is not a second shortlist state.
- The vendor management portal first-release boundary is complete. Field-level
  publication revisions, named-resource/bulk calendars and vendor-team
  entitlements remain explicit P1 work rather than implied browser controls.

# 2026-11-11 — WED-357 setup and decorative UI never become parallel planning truth

- Missing wedding date, budget target and first guest are ranked PersonalOS
  decisions derived from the current account projection. They replace the
  separate setup checklist; accepting or opening them continues to use the
  existing Timeline, Budget and Guest authorities.
- Vision overrides, Today layout, custom planning items, important-detail
  edits, seating guidance and optional Today photo cards use the authenticated
  Wedding account namespace even when two accounts share starter plan or
  workspace identifiers. No authenticated surface reads another account's
  legacy browser key.
- Today photo cards are optional presentation state rather than wedding facts.
  Images are compressed in the browser, stored only in the signed-in account's
  browser namespace and rendered contain-fit. Durable decisions, guest data,
  vendor status and planning evidence remain AFP-backed.
- Vendor research contact actions operate on the compared vendor evidence:
  website opens the recorded URL, email enters the existing approved enquiry
  composer, phone uses the recorded dial target, and address resolves into an
  in-place OpenStreetMap surface. No contact field is inferred.

# 2026-11-11 — WED-358 vendor portal extensions reuse canonical vendor authorities

- Vendor profile edits are drafts. A field-level publication revision snapshots
  only eligible public fields; contact-only revisions may publish immediately,
  while changed descriptions retain the prior public snapshot until an operator
  accepts or rejects the new revision. Both the crawlable directory and live
  comparison search read that accepted snapshot.
- Named vendor resources extend `wedding_vendor_rooms`; their date ranges remain
  `wedding_vendor_special_offer_slots`. Bulk writes require the current offer
  revision and reject the complete operation if any selected date is a confirmed
  booking. Resource/calendar truth is not copied into a portal-specific calendar.
- Vendor staff access is listing-scoped and role-scoped. Only the owner manages
  membership. Invited email access activates only after that same verified email
  signs in. Managers cannot delegate team authority, and profile, calendar,
  enquiry and read-only roles do not imply one another.
- Notification preferences are per vendor member. Security/account notifications
  are always on and optional product updates default off. Paid portal features
  derive from the canonical `vendor_subscriptions` row; downgrade changes access
  but never deletes profile, enquiry, resource or calendar records.
- Portal audit events are content-light and idempotent. Descriptions, contacts,
  prices and messages remain in their canonical stores rather than being copied
  into event metadata.

# 2026-11-11 — WED-359 celebrant calls are a verified availability projection, not a second vendor calendar

- Celebrant consultation settings are keyed to the canonical `wedding_vendors`
  record and are shown inside the existing vendor Availability area. Wedding
  dates continue to use the Limited Specials/calendar authority; consultation
  windows and bounded live sessions answer a different question.
- An Attorney-General register check establishes pilot eligibility only. Public
  **Available now** is derived independently from a non-expired live check-in,
  sufficient remaining time and atomically reserved capacity.
- First-time public requests use provider-backed phone verification. Phone
  numbers are encrypted at rest, phone lookup uses a keyed digest, and the
  callback number is returned only to an authorised celebrant after acceptance.
  Verification codes and numbers are excluded from content-light lifecycle
  events.
- Acceptance and a connected call are separate outcomes. A consultation does
  not silently become a hiring lead; the existing vendor-enquiry authority is
  the only permitted conversion path after explicit couple approval.

# 2026-11-11 — WED-359 celebrant profiles and no-account calendar links

- Public celebrant profiles are integrated vendor-directory projections, not
  separately generated microsites. Reviewed official-site evidence supplies an
  own-word summary, strengths and ceremony types; the canonical vendor row,
  accepted owner publication and consultation ledgers remain authoritative.
- Discovering an image URL on a celebrant website does not establish a licence
  to republish or hotlink it. Until a verified owner supplies an authorised
  image, the directory renders an explicit initials placeholder rather than a
  misleading or unlicensed photograph.
- A no-account calendar-management URL is a revocable, expiring capability for
  exactly one celebrant. It exchanges into a short-lived HttpOnly/SameSite
  session and may change only that vendor's consultation windows and bounded
  live status. It cannot read callback requests, couple details, messages,
  private phone values, listing publication or another vendor's calendar.
- Consultation availability is evidence with scope and freshness. The public
  directory may say **available now** only when the rollout flag, official
  register verification, live-session expiry and capacity checks all pass. A
  prepared calendar alone never implies that the celebrant is available for a
  couple's wedding date.

# 2026-11-11 — WED-360 reviews extend AFP and vendor publishing authorities

- A review is new lifecycle metadata plus a tenant-private AFP revision, not a
  second account, wedding, vendor, attachment, message or ranking system.
  `wedding_plan_id`, `response_workspace_id` and canonical `vendor_id` bind the
  subject; cross-partner unique indexes make both partners update one review.
- Private narrative and proof stay in the existing tenant-private AFP message
  and protected attachment authorities. Relational review rows carry status,
  revision pointers, permissions and purgeable evidence references. Content-
  light events reject narrative, contact and attachment fields.
- Eligibility, verification, publication and invitation origin are independent.
  Only a current, public, moderator-approved, scored venue review verified as a
  wedding actually held enters the venue aggregate. Booking reviews may be
  public with their truthful label but cannot affect that score; enquiry/tour
  feedback is private in the pilot.
- Public review text exists only in the accepted publication projection.
  Directory, comparison, profile and DecisionOS surfaces consume that derived
  projection and fail independently. Review volume, vendor payment and missing
  reviews do not change organic ranking.
- `Read the couple's story` remains absent until a real couple grants separate
  excerpt/case-study permission and assistance/withdrawal handling exists.
# 2026-11-12 — WED-360 review drafts, submissions and proof reuse

- A saved review draft is deliberately incomplete: rating, title and narrative
  may remain unselected/empty. Submission applies the stricter subject,
  audience, rating and authored-text rules. This preserves neutral onboarding
  without allowing an incomplete review into moderation.
- Review narrative is an immutable tenant-private AFP revision. Relational
  review rows keep lifecycle facts and pointers only. An authenticated command
  receipt is scoped to `(owner_user_id, idempotency_key)`, hashes the complete
  request and contains no narrative, display identity, evidence or contact.
- Review evidence reuses the existing private upload/object-store authority.
  The author may link only an attachment in their tenant to their own current
  revision. The review schema stores a purgeable attachment ID and bounded
  expiry, never bytes or storage/download URLs. Operator access and purge use
  the separately audited, purpose-bound boundary recorded below.

# 2026-11-12 — WED-360 review proof access is purpose-bound and fail-closed

- An authorised operator receives the existing short-lived signed attachment
  capability only after giving one enumerated review purpose. The access audit
  stores operator, purpose, review and evidence-reference IDs, never storage
  coordinates, file names, review text, contacts or proof content.
- Review-proof deletion is a two-step schedule/execution path. Execution removes
  the existing object-store file and tenant attachment record before marking the
  reference purged; a storage failure leaves it scheduled for retry rather than
  writing a false deletion result.
- A saved visual seating optimisation is current seating truth for decision
  counts. Explicit vendor categories are hard eligibility constraints, while a
  genuinely generic “wedding vendors” request may search a bounded cross-category
  directory without inventing a synthetic category constraint.
# 2026-11-12 — Wedding review eligibility is claim-specific and operator-reviewed

- Canonical planner activity, enquiries and bookings are reused only for the
  claim they establish. An enquiry cannot verify a booking, and neither a
  booking nor an elapsed authored date can verify wedding delivery.
- `verified_wedding_held` requires a claimed event month wholly before the
  current month plus operator-accepted post-event invoice or correspondence.
  Evidence acceptance requires a recent audited access for the explicit
  eligibility/evidence purpose.
- Probable duplicate matching is limited to a private operator assessment and
  produces `conflicted`; source record identifiers and match fields are not
  returned to authors, vendors or public projections.
- Eligibility has its own monotonic version and idempotency receipt, remaining
  independent from invitation origin, moderation and publication.

# 2026-11-12 — Review correction and withdrawal preserve distinct authorities

- A correction writes a new tenant-private AFP revision and resets the current
  claim to `unreviewed`. When a moderated version was already public, the review
  becomes `edit_pending`; the prior publication is neither overwritten nor
  superseded until a moderator accepts the correction.
- Author withdrawal changes the canonical review and any current publication
  to `withdrawn` in one transaction, immediately removing it from consumers
  that filter the public projection correctly.
- Withdrawal accelerates purge only for proof uploaded by the withdrawing
  actor. Another contributor's protected attachment remains governed by its
  own retention or an authorised operator decision.
- Author status/history returns lifecycle metadata and evidence counts, never
  AFP narrative, attachment identifiers or moderator user identifiers.
# 2026-11-12 — Wedding review publication is an audited minimal projection

- The authored narrative remains in its tenant-private AFP revision. An
  operator can open only the bounded fields that could become public, and that
  access is audited against the exact revision before any decision.
- Publish/reject/restrict/restore commands use expected revision and
  verification versions plus operator-scoped idempotency receipts. Operators
  do not rewrite author text; substantive changes return to the author.
- Public review reads consume only `wedding_review_publications`. The snapshot
  excludes account/contact/evidence/duplicate identifiers, and score/count use
  the same current eligible scored wedding-held set. Name-bearing display modes
  fail closed until an explicit separately approved public couple label exists.

# 2026-11-12 — Vendor review responses remain private until independent moderation

- A verified vendor owner, manager or profile editor may report a current
  public review or write an attributed reply, but both narratives are stored in
  that acting member's tenant-private AFP schema.
- Vendor-facing reads contain only the public review snapshot and the vendor's
  own reply/report workflow state. They never expose author identity, evidence,
  eligibility signals or operator notes, and vendor commands cannot alter a
  publication.
- Publishing a reply requires a recent audited operator preview of the exact
  private revision. A report adds a reason-coded dispute to the shared queue;
  restricting the review remains a separate operator decision.

# 2026-11-12 — Database run-sheet preview is a reactive projection, not a second schedule

- The visual master sequence reads the same `wedding_runsheet.v1` presented
  rows used by the grid, saved views, print and sharing controls. It does not
  copy times, owners or notes into another store.
- Source controls focus the canonical projected record. Changes in the
  underlying AFP source continue to trigger the existing source-ID/timestamp
  fingerprinted projector, so the visual sequence and editable table update
  together and preserve the record revision trail.
# 2026-11-12 — Shared Wedding truth uses explicit canonical-owner membership

- A partner account receives access only after accepting a single-use,
  exact-email, expiring invitation. Both accounts then project AFP records that
  carry the exact Wedding plan and response-workspace identity.
- Membership does not union general workspaces, private Contacts, personas or
  unrelated messages. Contacts require a separate encrypted grant containing
  only fields the sharer selected, for one active recipient, and are revocable.
- Review identity includes the canonical Wedding owner. This preserves one
  review across partners while preventing unrelated accounts with identical
  starter plan labels from colliding.
- Operator presentation uses the same server-side email allowlist authority as
  operator APIs. The client must not infer authority from a hard-coded address.

# 2026-11-12 — Celebrant outreach, participation and availability remain separate authorities

- The operator register check records only an official-register status, source,
  date and actor. It does not imply invitation, consent, publication or a
  completed consultation.
- Outreach stores channel, lifecycle dates and status without message content.
  An opt-out is terminal without a separately recorded fresh consent: it
  revokes every active management grant/session and blocks link reissue.
- A vendor-scoped no-account link may manage consultation participation and
  hours only. Wedding-date availability continues through the independent
  vendor-special authority; the session exposes a truthful capability manifest
  rather than copying dates or broadening the bearer token.
- Minimal operator-created listings are hidden, unclaimed and unverified.
  Duplicate checks and publication/claim/register decisions remain separate.

# 2026-11-12 — Review operations preserve prior event vocabulary

- Review invitations attach to an existing canonical author review and reuse
  approved outbound delivery. They remain distinct from vendor-management
  capabilities, are bound to the invited authenticated user and allow at most
  one reminder before expiry, decline, opt-out or review submission suppresses
  them.
- Author appeals are personal author commands even when two people share one
  Wedding. A co-owner may share Wedding truth but cannot appeal, correct or
  withdraw the other person's authored review.
- Migration constraints that enumerate AFP-compatible event kinds are
  cumulative contracts. A later migration must retain every earlier legal
  kind; migration 0172 forward-repairs the omission of
  `eligibility_decided` from migration 0170.

# 2026-11-12 — Couple coworking is a revisioned two-person Wedding scope

- Launch membership is one owner plus at most one active co-owner. Partner
  acceptance serialises on the owner membership row so concurrent pending
  invitations cannot create a third full member.
- The first canonical plan/workspace tuple is stable. Supplying a different
  response-workspace label cannot rebind an existing or revoked membership.
- Owner revocation and partner leave advance membership revision, revoke the
  leaving member's selected-contact grants and invalidate both affected
  dashboard caches. Neither operation deletes either person's account or
  private objects.

# 2026-11-15 — Wedding startup resolves account truth before choosing a surface

- A signed-in Wedding launch does not treat an empty starter projection as
  proof that the account is new. It waits for both account onboarding state
  and the canonical Wedding refresh, then renders either intake or workspace,
  never both during the same initial load.
- A failed empty refresh produces a bounded retry state rather than exposing
  onboarding to a potentially returning account.
- Wedding's 1.1 readable scale is a root typography token, not a post-render
  transform. Deep-link, saved-lens and same-page authentication paths apply
  the Wedding presentation before the planner surface becomes visible;
  operator accounts remain excluded.

# 2026-11-15 — Vendor sales operations project canonical evidence instead of copying it

- The claimed-vendor portal reads response dates and delivery acknowledgements
  from encrypted Wedding enquiry envelopes, resource names from
  `wedding_vendor_rooms`, and availability from Limited Specials slots. It does
  not copy couple details, message bodies or quote bodies into a second CRM.
- The only new mutable authority is a content-light, revisioned customer stage
  and next-action date. Stages are deliberately non-linear and every change is
  append-only, actor-attributed and idempotent; changing a stage does not send
  a message, accept a contract or move money.
- Room dates set aside for price review are withheld from couple discovery.
  Unknown dates remain unknown rather than being presented as unavailable.
- Vendor exceptions are computed from canonical timing evidence: unanswered
  inbound enquiries, overdue next actions, expiring holds and approaching
  price reviews. Reporting counts distinct customer journeys so revisiting a
  stage does not inflate the printable totals.
## 2026-11-15: Quote analysis degrades to grounded extraction, not an unavailable tool

The paid structured extractor remains the preferred Quote Intelligence path.
If the provider fails, returns invalid JSON or changes schema, the server may
return only deterministic fields whose exact wording is present in the quote.
It does not invent inclusions, exclusions or a whole-package total, and all
arithmetic remains in deterministic client code. This keeps an explicitly
submitted quote useful without weakening the existing no-retention boundary,
weekly cost cutoff or source-grounding contract.

## 2026-11-15: Imported list type is explicit; planner projections stay canonical

The Wedding import surface asks the user whether a file is a budget, guest
list, seating chart, vendor list, timeline or general planning list before it
is read. That declaration guides the existing artifact and planner projections;
it does not create a parallel import database. Original files and projected
rows remain reviewable in Documents before reliance. User-created overview
notes are removed by relational tombstone events so AFP history remains
auditable and account scoped.
## 2026-11-16: Ranked celebrant consultations reuse ranking, capability and calendar authorities

Only the current top-three comparison cards may request the public consultation
projection, and each request carries the canonical vendor slug selected by
Ranking Policy V2. Fresh positive wedding-date availability continues to rank
through the existing availability evidence; consultation windows are not a
second ranking score and do not imply wedding-date availability.

Twilio Verify remains the phone-possession boundary. A scheduled request is
pending, not booked, until a user authenticated to that claimed vendor approves
it. Approval and the vendor/couple Calendar entries commit atomically. Email is
an independently recorded delivery outcome so a transport outage does not
undo an approved appointment. Public capability links remain vendor scoped and
expose aggregate request counts only; names, phone numbers and request details
require claimed-vendor authentication. AFP-compatible lifecycle evidence is
content-light and never contains the phone number or capability bearer token.

The editorial archive may seed a missing public article, but reconciliation
must never overwrite an existing live article from an older archive copy.

## 2026-11-16: Mobile Wedding chrome yields to the task surface; budget suggestions remain deterministic

The phone viewport has one owner for full-width and bottom-inset layout. The
workspace shell removes its outer frame on phones, and the immersive Wedding
home does not add a second viewport height or tab-bar clearance. Font-size
controls are desktop-only. Sprout is quiet by default on each phone/account
pair and can be explicitly restored in Agent Settings; the server preference
continues to govern whether it may appear at all.

Remembered-answer review is evidence-derived: it renders only when a supported
website handoff contains actual facts. It is not a generic first-run card.
Budget starting figures reuse the existing balanced seven-category guidance,
apply only small bounded lifts for user-authored preference signals, normalize
back to 100%, and reconcile rounded dollar amounts to the entered total. They
are editable planning suggestions, never market prices or quotes.

## 2026-11-16: A ranked celebrant enquiry is slot-first, but never auto-sent

For a current top-three Celebrant card, `Enquire` reveals only the canonical
vendor slug's published consultation slots. The couple must explicitly confirm
one slot before the existing outreach owner regenerates an editable draft. The
selected Sydney time is recorded in both the visible wording and content-light
AFP draft provenance; changing the slot creates a fresh draft rather than
silently reusing an earlier one.

Confirming a slot neither sends the draft nor books the call. Phone possession
still passes through Twilio Verify, the public request remains pending, and only
an authenticated user for that claimed vendor may approve it. The existing
atomic couple/vendor Calendar update and separately recorded confirmation-email
outcome remain the authorities. No second enquiry, calendar or messaging store
is introduced.

## 2026-11-16: Wedding browser mirrors require account identity; Sprout stages rather than acts

Starter wedding plan and workspace IDs are presentation identifiers, not tenant
boundaries. Every browser-side completion, deferral, mode and staged-update
mirror must include the authenticated user ID. Server authority remains the
user's tenant schema and account deletion drops that schema before removing the
user, so recreating the same email produces a fresh identity and ledger.

Under the Wedding lens, Sprout's primary surface is a Wedding-only assistant.
It reuses the existing authenticated platform-funded OpenRouter ledger, request
limits and hard weekly spend cap. The model may explain or suggest a destination;
deterministic code chooses allowed Wedding navigation targets. A requested field
change is staged in the current account for review in its canonical Wedding view
and is never silently saved, sent or approved. Persona, settings, minimisation
and customisation remain available as secondary Sprout tools.

## 2026-11-16: One Celebrant capability link may open two calendars, but the evidence remains separate

A newly generated Celebrant management grant carries two explicit scopes in one
short-lived, single-vendor session: `consultation_availability` and
`wedding_date_availability`. This is a navigation and capability consolidation,
not a data-model merge. Consultation windows and live phone-call status remain in
the Celebrant consultation authority. Wedding-date evidence is written to the
canonical Limited Specials offer and slot tables with freshness, state, revision,
idempotency and vendor constraints. An open wedding date never proves a phone slot,
and a consultation time never proves wedding-date availability.

The bearer session exposes request totals only. Names, phone numbers and request
detail still require an authenticated membership for the claimed vendor. Approval
remains a signed-in vendor action. Older consultation-only links remain safe and
show a replacement-link message rather than gaining authority retrospectively.

## 2026-11-16: Cultural event suggestions require an explicit private planning preference

RSVP does not infer culture, faith or identity. The couple may opt into cultural
or community event suggestions with an unticked checkbox. That choice reuses the
existing private Vision preference AFP projection, whose action target is also
Inspiration, rather than creating a second profile flag. Removing the preference
records the existing removal action. Event names remain editable; the opt-in only
widens the datalist and does not choose, publish or invite anyone.

## 2026-11-16: Vendor claim return is same-origin and browser storage is optional

The vendor claim page records only its validated `/workspace/vendor.html` return
path for the duration of authentication so an OAuth callback that loses its query
parameters still opens the existing vendor portal. The workspace accepts only that
same-origin path prefix, removes it after use, and falls back to the source query
when session storage is unavailable. It never accepts an arbitrary redirect URL.

## 2026-11-18: Runbook foundations remain private, deterministic proposals until durable integration

WED-375 consumes the WED-308 design on the current WED-374 application lineage.
Runbook definition history is rebuilt per authenticated ledger owner, rejects
forks/gaps and uses parent-linked successors. Archive is terminal. No mutable
shared definition store or cache was introduced. Envelope owner checks are
consistency checks; only the authenticated database partition supplies authority.

The pure matcher follows priority, specificity, version and ID ordering and
uses a domain-separated JSON tuple hash for owner/event/definition/version.
Duplicate winning instances still consume their dedupe group and event slot,
so replay cannot promote a previously suppressed definition. Exact-once dispatch
still requires an owner-scoped atomic append/lock; a shadow match is not that
receipt. Typed numeric filters preserve integer precision and missing fields
fail closed. Input selectors cannot request unrestricted history or later steps.

AFP runtime builders keep questions, descriptions and model/tool details in
private content and only project IDs/status/version into metadata. The existing
private storage boundary must still encrypt/store these proposals. No route,
Watcher hook, execution flag, provider, timer or tool is enabled by this slice.

## 2026-11-18: Runbook setup and edits share the existing private AFP ledger transaction

WED-375 stores definitions in the account's existing private messages table,
using the standard XChaCha content envelope and server Ed25519 signature. It
does not use the snapshot API, which prunes history. Timestamps are canonical
UTC microseconds before encryption/signing to survive PostgreSQL round trips.
Only IDs, version, status and enablement remain in searchable metadata.

Setup, projection and edits acquire a transaction-scoped owner advisory lock;
edits compare the expected parent under that lock. A shared lock on the existing
account row coordinates with account deletion, and the store never recreates
schemas. Exact edit retries use a content-addressed AFP message ID and return
the original revision even after subsequent edits. Changed content with an old
parent conflicts. Starter roots have owner/pack-version/runbook-derived IDs,
and setup never overwrites an existing definition. Template upgrade previews
are read-only; applying one requires the normal expected-parent successor write.

No parsed-definition cache is added. The complete history is bounded at 4,096
records and fails closed if truncated, corrupt, unsigned or encrypted with an
unavailable key. Key rotation/migration needs the existing key-management work;
this implementation does not silently fall back to plaintext or trust a record's
self-asserted signing key.

Management endpoints require authenticated owner derivation, write/read rate
limits and explicit OMNYID_RUNBOOK_MANAGEMENT_ENABLED=true. Responses are
no-store. This management flag conveys no execution authority. Starter templates
are disabled by default, and runtime integration remains a separate dependency.

## 2026-11-18: Dispatch freezes the first committed plan; local step commits confer no authority

WED-375 reads trigger IDs from the existing owner-partitioned afp_messages
ledger and normalizes them under the same owner transaction used for runbook
storage. A private dispatch receipt and all matched instance roots commit
atomically. The receipt includes suppressions and binds the normalized event
hash. Replaying the event returns that original plan even if definitions later
change; changing the normalized event under its existing ID conflicts. A new
event uses current definitions. Receipt and instance IDs are deterministic.

Instance revisions and local read/transform traces are encrypted and signed in
the same private AFP table as definitions. Each instance binds its original
definition version. Starting or advancing rechecks current enablement; disabling
or archiving prevents further work. Local-result commits are for trusted executor
code, not caller-supplied HTTP results. They do not resolve evidence or invoke
tools/models. Unsupported step kinds fail closed until authority integrations
exist. Exact committed-step retries return the recorded trace; changed input or
output conflicts. Returning an old trace never advances a terminal instance.

Wait persistence only supports a current, declared Wait step with a bounded
delivery time and a distinct, later expiry deadline (`wait_expires_at`). A due
follow-up is not itself a timeout. Cancel and expiry append terminal revisions plus private resolution
events; no history is deleted. There is no generic resume API capable of
bypassing approval or epistemic answers. Timer delivery, retries/cooldowns,
evidence resolution and external execution remain separate unfinished work.
All operations remain disconnected from live HTTP ingress and daemon hooks.

## WED-375 bounded evidence boundary - 2026-11-18

Reference resolution uses exact owner-partitioned IDs in existing AFP tables,
with no search, history scan, link expansion or cross-store fallback. Account
and row locks protect erasure and concurrent modification. Watcher metadata
relevance gates encrypted reads; trusted caller limits have hard count/byte/
decrypt ceilings. Account budget integration remains pending.
Fresh snapshots reuse StateSnapshotContent and SynthesizerToMasterHandoff;
stale snapshots and mismatched handoffs are omissions. Evidence conveys no
authority, including embedded instructions and claimed approvals. Presence
checks only recognize non-null top-level facts: downstream operations must
validate schemas and conflicts. Packet and item hashes are deterministic;
private packet persistence and runtime binding remain pending.

## WED-375 atomic read execution - 2026-11-18

RunbookRuntime::execute_read binds selectors and required facts to the frozen
instance definition. The original dispatch's normalized event hash must still
match on first execution. Prior-step selectors require completed traces in the
same owner/instance; snapshot input is accepted only when declared. The owner
transaction covers source reads, encrypted runbook_evidence receipt, step trace
and next revision. Exact retries return the committed evidence, even after
source changes or cancellation, and never advance again. Changed parameters
(including budget or expected revision) conflict. The instance points to its
saved packet. Missing facts remain explicit in evidence for downstream
escalation; read completion makes no claim that those facts are resolved.
There is no HTTP route or live event hook for this internal executor. Tool,
approval and account-budget integration remain separate prerequisites.

## WED-375 tool policy intersection and denial receipts - 2026-11-18

The internal tool preflight accepts only owner, instance, current step and
expected revision. The tool identity comes from the frozen definition; source,
model and connection metadata cannot name an alternative tool or claim approval.
It reads a unique healthy, unrevoked owner capability and existing account
policy under the same transaction. Unknown/ambiguous connections and
suggestion-only modes fail closed. Latest definition edits may restrict frozen
authority but cannot expand it, including an observe-only frozen ceiling.

Existing ProactiveAutonomyTier, AutonomyDecision and proactive_policy determine
the capped account preference and surface policy. The receipt's tier records
that preference; it is not an execute grant. Every permitted proposal still
requires review pending validated action dispatch. Unknown tools and all writes,
sends, spending, booking, publication and irreversible/destructive changes are
hard approval boundaries. No policy exception currently permits exact execution.

Denials atomically append an encrypted Denied trace, failed instance revision
and encrypted runbook_policy receipt. Review appends a Waiting trace and an
AwaitingApproval revision. No new approval queue/card is emitted. Receipts are
historical audit results; retries neither execute nor resume anything. A future
approval executor must bind exact action inputs and recheck live policy and
revocation, rather than treating these receipts as approval tokens.

Fresh-database verification exposed existing Db helpers querying nonexistent
account-policy tables. The helpers and preflight now use the actual migration
0047/0048 tables, heuristic_autonomy_overrides and user_proactivity_config.
No parallel settings table or migration was added. These older tables lack
user foreign keys, so account deletion explicitly removes their owner rows.

## WED-375 missing facts and durable follow-ups - 2026-11-18

Missing-fact detection uses the frozen current step's required fields and the
instance's saved bounded evidence packet, never caller-supplied evidence.
The owner lock serializes one epistemic_escalation per instance/step. Its exact
fields, reviewed scalar answer schema and expiry are immutable. A typed
runbook_input_supplied event must answer exactly those fields; its authenticated
owner, open question, instance, current step, revision and deadline must match.
The input event, Answered successor and Running revision commit atomically.
Answers remain separately attributed facts, not source edits or authority.
Duplicate answers are rejected. Timeout and cancellation preserve the original
question and append Expired/Cancelled successors. No generic start/resume can
reopen a question or terminal instance. UI projection remains a separate task.

Waits now atomically append runbook_schedule AFP and the waiting instance.
Schedules contain a stable cancellation key, source refs, causation, declared
follow-up type, due time and distinct expiry. Rescheduling appends a linked
successor and updates the waiting instance revision; it never updates a row.
Both frozen and latest declared follow-up lists constrain creation/rescheduling/
delivery. A bounded due scan returns hints for a future shared daemon adapter.
Delivery rechecks the latest schedule under the owner lock and appends one
runbook_follow_up, completed Wait trace and next Running revision atomically.
Exact delivered retries return historical receipts without advancing or reopening;
stale rescheduled scans conflict. Expiry fails the instance without delivery.
Cancellation/expiry resolve schedules in the same transaction as the instance.
All control records use the existing encrypted/signed private ledger and account
row lock, and disappear with private-schema account erasure. No independent timer,
external action, public event injection or daemon hook has been enabled.

## WED-375 activity, event normalization and completion - 2026-11-18

Authenticated runbook management gains summary detail, instance activity, cancel
and typed answer endpoints under the existing default-off flag, owner/session
boundary, body limit, rate limiter and no-store response policy. Activity exposes
trace links and question requirements/status but omits source bodies, answers,
raw definitions and model/tool inputs. Answer submission only resumes ledger
state; no executor is called. There remains no HTTP start or completion endpoint.

Event normalization preserves bounded typed refs, optional reviewed urgency and
explicit causation. Native Watcher resolution events lack confidence, represented
as 0.0 rather than fabricated certainty. Absent urgency is omitted on serialization
to preserve existing event hashes. Private follow-ups use a distinct authenticated
store read that verifies signed/encrypted delivered records; the public adapter
still rejects claimed follow-up kinds. Normalization cannot confer authority.

Complete reads the frozen sequence and committed completed traces, checks required
facts from saved evidence or answers to that same step's question, and derives
instance.outputs.<step_id>.{status,output_hash,output_refs}. Every declared filter
must match. Unknown outputs fail; starter review_ref business outputs are not
invented. Completion/failure trace and terminal revision commit atomically, and
exact retries return the original trace. Other typed output schemas/executors,
provenance and provider approval integration remain prerequisites for rollout.

Compatibility: absent urgency stays absent in serialized normalized events.
Events that already contain newly recognized refs, urgency or causation can now
hash differently from an old saved dispatch. Those old instances fail closed
with event_replay_conflict; do not rewrite receipts to conceal the mismatch.
There is no live runbook ingress deployment in this branch. Any future migration
of such development/hosted instances requires an explicit reviewed versioning
or cancellation/restart policy before rollout.

### WED-375: envelope-only private-ledger indexes (2026-11-18)

Use the existing private messages table's (type, id) and (type, thread_id, id)
B-tree indexes for bounded kind/history and instance-thread reads. Queries emit
only supplied predicates with bound values, preserving signature verification,
decryption, complete-history limits and owner transaction locks. No secondary
definition authority or plaintext cache is introduced. Bootstrap requires both
indexes so existing schemas upgrade through the established bootstrap path on a
fresh Db handle; runbook reads do not bootstrap or recreate erased accounts.
Indexes cover all private envelope types to support prepared parameterized queries.
Creating these indexes can lock writes during bootstrap on large existing tenant
tables; assess tenant sizes and rollout timing before any deployment. No production
migration or deployment is performed in this implementation slice.

### WED-375: gated existing-event hooks and ledger-backed UI (2026-11-18)

Use the existing daemon AFP insert boundary for Watcher alert/resolution matching.
The passive HTTP route calls a small bridge only after persistence and preserves
the requested event_type (previously omitted from its content). The bridge writes
a bounded unsigned server-derived projection into the existing daemon ledger,
retaining the source ID and reviewed references/metadata without duplicating raw
payloads or mail context or misrepresenting the original source signature.
Dispatch re-reads the owner partition and uses existing durable dedupe receipts.
Both event hooks and follow-up delivery are default-off, require an explicit
valid account allowlist (at most 100 owners), and do not start any executor.
Event hooks have a five-second timeout; failures leave the source persisted and
log a fixed content-free warning. Recovery currently requires source redelivery
or explicit internal dispatch; there is no automatic ingress backlog scanner.

Use the existing health-maintenance daemon's wake/timer path for due waits,
regardless of its unrelated maintenance cursor. Process at most 20 due schedules
per allowlisted owner within a ten-second pass; delivery retains existing owner,
revision, declaration and terminal-state checks. No per-runbook scheduler exists.
This is eventual delivery at the maintenance cadence, not a precise deadline SLA.
Large allowlists and persistent failing due records need fairness/throughput
evaluation before rollout; do not enable execution from these internal tests.

The Fleet owns starter selection, enable/disable successor controls and activity.
The existing Decision Queue hosts runbook question forms. Semantic A2UI kinds
reload authenticated summaries before offering controls; card payloads never
grant authority. Narrow enable/disable requests prevent normal UI from fetching
raw definitions. Export is explicit, confirmed and aborted on session change.
The server's closed definition schema excludes credentials/storage keys; exported
user-authored text still needs review before sharing. No raw tool/model inputs,
saved answers or evidence bodies enter the normal projection. Summary references
remain visible for audit; approval links navigate to the existing Decision Queue.
Use existing DialogShell focus handling, EmptyState and toast primitives. Mutations
carry expected revisions/parents and stale/error states require refresh.
Instance listings validate immutable inputs, prioritize waiting questions and
fully validate displayed histories under the owner lock; a 50-run cap is explicit.

### WED-375: account-erasure lock ordering (2026-11-18)

Parallel control tests exposed PostgreSQL 40P01: one erasure held a users
RowExclusive lock while its FK cascade waited on another tenant's agent_task_queue;
the other erasure held that tenant's DDL lock while DROP SCHEMA waited for
AccessExclusive on users. An ordinary Runbook KEY SHARE read was also a victim.
Account erasure now acquires the users AccessExclusive lock first, before all
other locks, matching the lock already required when tenant FK constraints drop.
This serializes erasures and lets existing users-first Runbook transactions
finish before DDL begins. It deliberately blocks account-table access during
erasure; measure deletion latency before deployment. Concurrent erasure is tested;
the fix does not claim to redesign all unrelated worker lock ordering.


### WED-375: bounded evidence, private provenance and outcome feedback (2026-11-18)

Keep parsed definitions in a bounded, store-lifetime cache keyed by owner,
version and the verified full-envelope hash. Every access still locks the account,
reads the ledger, verifies signatures and decrypts; successors invalidate older
entries. No process-global plaintext cache or cached authorization is introduced.
A missing account clears the store cache; other stores cannot bypass deletion.

Typed document references identify exact private parsed_document AFP records;
task references identify exact private task records. Do not search entity names,
follow provider URLs, resolve an ambiguous entity ID or fall across stores.
Header type, metadata relevance and existing per-request count/byte/decrypt
limits precede body access. All runbooks for an account additionally share 128
source-evidence decrypt attempts per UTC day. Reserve attempts atomically in the
existing owner-keyed behavioral_memory counter on a separate committed connection
while holding the account lock, so failed/deferred steps cannot reclaim allowance.
This counter contains no evidence; it does not consume token/cost budgets or claim
an existing global Watcher decrypt quota. Pool exhaustion fails closed and requires
an available second connection; no decrypted evidence is read on reservation error.
Internal signed definition/receipt validation is distinct from source retrieval.
Erasure explicitly removes behavioral_memory and proactive_outcomes, which predate
user foreign keys, in the existing users-first deletion transaction.

Use the shared provenance_record/action AFP content and builder; store companion
records with standard private encryption/signing in the same transaction as their
trace. Hash the frozen definition, frozen normalized trigger, evidence packet,
step input and output; record revision, model/cost fields and explicit absence of
approval in current local/policy/wait/completion paths. The shared proactive adapter
only gains reusable source deduplication. Never place source bodies in provenance
metadata or operational logs. EvidenceItem Debug redacts content and references.
Tool/model/approval executors are still separate unfinished work; their eventual
adapter must supply actual output and validated approval evidence, not treat a
policy receipt or accepted outcome as an execution grant.

Feedback uses immutable encrypted owner-bound receipts and a transactional row
in existing proactive_outcomes per trace. Exact retries do not add samples; one
accepted result can be regretted, preserving its original receipt while updating
the projection. Dismissals cannot turn into acceptance. Colon-bearing identifiers
are escaped in runbook:<runbook_id>:<step_id> keys to avoid ambiguous grouping.
Only verified private Runbook receipts influence matching, excluding arbitrary
heuristic claims submitted through the older generic outcome endpoint. Reuse
shared exact/family summaries, suppression and priority functions over 30 days;
exact cooldowns expire from the latest outcome, family feedback changes ranking
only, and feedback can never promote a deduped/capped match or expand authority.
Do not backfill a suppressed winner in a frozen dispatch plan. No rollout flag
or external execution is enabled by this batch.


## 2026-11-19 — Independent vendor calendar capabilities (WED-376)

Generating another calendar link preserves existing grants. Only a valid, unexpired,
non-revoked grant for an active, participating vendor may renew to now + 14 days on
exchange; expired links are never revived. Short sessions and CSRF checks remain.
Non-celebrants receive wedding-date authority only. Vendor-before-grant locks serialize
changes and opt-outs; independent grants share a single underlying calendar offer.
All/category issuance uses bounded keyset pages and a frozen upper vendor ID. No link
plaintext is persisted and generation never sends vendor outreach automatically.
Workbook import withholds private contact details, preserves claimed existing records,
and leaves newly created general celebrants out of the default curated directory.
Literal substring search includes otherwise unfeatured active listings. Production
import rejected non-ID mappings to avoid same-name identity conflation.

## 2026-11-19 — Quote fallback boundaries (WED-377)

An explicit proposal total takes precedence over component prices. Optional, additional,
and hourly per-person charges cannot become the package's base per-person rate. A fixed
package quoted for one guest count is not an estimate for a different count: retain its
source line and return an unknown revised total until the vendor confirms pricing.
Public changed scripts receive versioned URLs because the edge caches script assets.
The active sign-in form is in /workspace/; the Docs preview modal has been retired.

## 2026-11-20 — Soft Wedding message, scenario projections and focused RSVP extension (WED-385)

The default Wedding promise remains broad: “Less wedding admin. More of a wedding
that feels like you.” Intimate ceremonies and small weddings are named alongside
larger celebrations in supporting copy, not used to narrow the product headline.
Static `index.html` copy and the runtime starting context must remain identical in
meaning because the context script replaces the static hero after load.

Quote item changes remain projections over immutable vendor evidence. A couple-added
optional item is included immediately in the Scenario estimate but is not added to
the original quote; it can be deleted from the scenario. Extracted optional rows can
be included or excluded without deleting their source. Mandatory and bundled rows
lock both inclusion and quoted quantity; an attempted deduction or resize requires
vendor confirmation. Public device-only and authenticated AFP choice boundaries from
WED-383 remain unchanged, and no parallel quote calculator or store is introduced.

The microwedding research is used directionally, not as authority to rebuild RSVP.
WED-303 already supplies named household links, per-person/event replies, immediate
amendment, reminders and AFP responses. The follow-on plan therefore selects only
three remaining UX lifts: production-faithful household preflight/test, a durable
returning confirmation/edit experience, and one evidence-based actionable follow-up
card. Preview/test cannot mutate production lifecycle evidence; returning public
views never expose private-answer plaintext; provider acceptance, delivery, link
open and completed response remain distinct evidence.

## 2026-11-20 — RSVP confirmation and follow-up reuse existing authorities (WED-386)

The public capability open response may project the latest response only after the
current capability has re-established owner, plan, workspace, household, invitation,
person and event scope. The guest-safe projection contains attendance, controlled
non-sensitive answers, private-question presence markers, revision, completeness and
submission time. It never contains private plaintext, ciphertext or contact details.
Expired and revoked capabilities return no confirmation.

Returning edits continue to use the existing append-only response command, revision
check and idempotency key. The browser hydrates public answers, skips unchanged named
people and requires a changed person's private fields to be re-entered before replacing
them. It does not introduce a mutable RSVP snapshot.

Household preview remains a local projection of the saved setup and guest invitation
facts; it does not create/open a capability or send a message. Host follow-up remains in
`WeddingDecisionRsvpFollowUp`: a pure projection combines existing capability lifecycle
AFP events, canonical response completeness, reminder provider receipts and the deadline.
“Provider accepted”, “delivered”, “private link opened” and “RSVP complete” remain
separate literal evidence. Completed households are omitted from the action list.

## 2026-11-20 — RSVP test delivery is separate, false-default evidence (WED-386)

Preview, test and production render from one pure household-experience projection.
Canonical event date, local time, time zone, venue name and address remain optional
fields on the existing RSVP setup AFP event; directions and calendar actions are
derived only when their source facts exist. A short-lived test fragment is data-only,
cannot satisfy the production capability-token contract and exposes no submit action.

Test-to-self reuses approved-message/provider receipt infrastructure but records
separate reservation and receipt AFP kinds explicitly marked as non-mutating for the
household lifecycle. `OMNYID_WEDDING_RSVP_TEST_SEND_ENABLED` is false-default. A real
allowlisted provider receipt plus non-mutation evidence is required before cohort
enablement; deployment approval alone does not satisfy that gate.

## 2026-11-21 — Workspace artifacts and RSVP send gates have separate release proof (WED-386)

The homeserver image label is not evidence that the workspace volume contains the
matching frontend. Every release that changes built workspace assets must record both
the frozen application SHA and the packaged/static asset hash, then verify the public
route loads that asset. A stale workspace bundle is a failed release even when the
backend image and health endpoints are current.

Test-to-self may remain enabled after a real provider-accepted receipt only while all
three boundaries remain true: the action requires authenticated exact-content and
exact-recipient approval, recipients are constrained by the reviewed allowlist, and
test reservation/receipt events provably do not mutate production household lifecycle
evidence. This does not enable public capability publishing, reminders, inbound mail
or vendor welcome delivery. Any of those remains a separate false-default cohort.

## 2026-11-21 — Public Wedding home stays focused; Sprout remains contextual (WED-387)

The public `/wedding/` home does not load or render the floating Ask Sprout control.
Its primary planning and sign-in actions remain the intentional conversion path. This
does not remove the authenticated Wedding assistant or the existing Sprout entry on
public directory/article pages. The boundary is enforced in both static and browser
tests so a shared public-script sweep cannot silently restore the home control.

## 2026-11-21 — Wedding cards wait for a bounded three-step evidence window (WED-389)

Wedding decision presentation may prepare only the current, next and following queue
items. The deck stays behind an explicit preparation state until every available item
in that window is research-ready; a fourth item cannot trigger advance research. This
prevents loading prose or internal ranking language from being presented as advice
while keeping inference bounded.

Decision cards state one question, known facts, the most important missing fact and
the consequence of the primary action before optional recommendation detail. Deferral
continues to use the existing `wedding_decision_deferral` AFP record. A couple-selected
future reminder date is additional input to that same authority, not a reminder store
or scheduler, and dependency-change resurfacing remains intact.

## 2026-11-21 — Workspace releases preserve stale-client asset graphs (WED-389)

Hashed workspace assets are published additively before the new HTML shell becomes
visible. At least the active and immediately preceding client graphs remain available
through the release transition; an old browser tab must not fail merely because its
HTML references a prior hash. Retention is paired with application-level recovery:
an unrecoverable lazy-import failure reloads the current shell instead of retrying the
same rejected module promise indefinitely.

Oracle health probes follow the deployed authentication contract. Anonymous 401 from
`/healthz` or `/readyz` is healthy when the endpoint is deliberately protected; swap
logic must verify the expected status and container readiness instead of requiring an
anonymous 2xx. A mismatched probe is a release-script failure, not evidence that a
listening authenticated service is unhealthy.

## 2026-11-22 — Venue discovery may precede the exact wedding date (WED-393)

An exact wedding date is not a prerequisite for the existing venue lead-time
research task. Venue availability commonly helps a couple choose the date, so a
season-only or date-less plan may surface venue discovery in Decision Focus. This
exception does not relax date prerequisites for legal, RSVP or run-sheet decisions,
does not assert availability, and does not permit booking without the existing
approval path.

The vendor catalogue's declarative `mustDecideFirst` signal is carried into planning
task metadata. PersonalOS uses it as a two-point sequence tie-break only after the
normal priority, deadline and lead-time urgency weights. Equal-urgency venue work
therefore precedes another vendor; materially more urgent work still wins.

## 2026-11-23 — Couple-side RSVP management shares scope; guest links do not (WED-396)

Authenticated protected-link status, list, create, revoke and regenerate
operations resolve the exact active `WeddingScope` before selecting a ledger.
Both partners therefore manage the canonical owner's existing grants without a
copy, and lifecycle AFP records retain canonical owner and acting member as
separate facts. Authenticated manual RSVP responses follow the same scope and
continue to use the existing expected-revision and idempotency contract.

The public RSVP open/respond boundary remains a separate restricted-external
authority: a digest-held token is limited to its recorded household,
invitations and event. It does not resolve partner membership and does not
grant general Wedding access. A public guest action has no invented account
actor.

## 2026-11-23 — Shared Budget reuses existing Wedding decisions (WED-397)

Budget allocation and contribution remain the existing
`wedding_decision_selection` AFP records and local drafts remain convenience
state. A scoped adapter may select the canonical Wedding owner ledger only for
the two established budget decision shapes with exact plan/workspace metadata;
it must not become a parallel budget store or a general cross-account message
route.

Canonical owner and acting member are separate stored facts. Either active
partner reads the same allocation/contribution records through normal Wedding
refresh without receiving copied messages. Money conflict/recovery UX is a
separate protected-write slice: actor attribution is not an expected-revision
substitute.

## 2026-11-23 — Shared Budget uses per-artifact optimistic revisions (WED-398)

Allocation and each contribution are independently revisioned artifacts in the
existing AFP Budget decision stream. The scoped server serializes competing
writes on canonical owner/plan/workspace/artifact and accepts only the current
expected revision; the winner appends the next revision with owner and actor
provenance. This concurrency control is not a second Budget store.

A conflict is a review state, not an outage or a local-save success. The client
keeps the unsaved draft, reloads canonical messages and explicitly tells the
couple that their partner changed the shared budget. Historical actor-local
Budget copies are excluded from the shared projection once canonical messages
are available.

## 2026-11-23 — Vendor-stated holds are not quote validity or booking (WED-400)

Quote validity, a temporary date hold and booking lifecycle are separate source
facts. Ranking may use the earlier explicit vendor deadline, but presentation keeps
both deadlines visible and never derives urgency from quote arrival time. With no
stated deadline there is no countdown. Accepted quote selection is a chosen state,
not proof of booking, payment or vendor contact.

Venue acceptance extends the existing AFP decision record with stable successor task
ids and dependency releases. It does not create a second quote or task engine, and a
non-venue quote cannot release venue-dependent caterer or photographer work. Proactive
plain-language signals appear only from saved reply timing, decision-load, budget or
watcher metadata. The existing card layout and approval/provider receipt boundary are
unchanged.

## 2026-11-23 — Plan edits are revisioned facts with dependent decisions (WED-401)

Need-To-Know and intake-profile projections use a fingerprint of the material
planning context. Re-saving the same facts stays idempotent; changing guest count,
budget or relevant preferences creates a successor in the existing AFP stream so
before/after reasoning is possible. This is not a parallel planning store.

Vendor terms are authoritative for guest-count confirmation. Without an extracted
threshold, the bounded product safeguard is at least 20 guests, or at least 10 guests
and 20% of the prior count. That fallback is deliberately proportionate for intimate
weddings and is a prompt to reconfirm, not a pricing or availability assumption.

A lower total budget produces one existing DecisionOS trade-off task only when saved
vendor amounts exist. Ranking favours projected or reduced-allocation costs and
protects saved priorities and vision. Guest and budget tasks record a choice and may
prepare work, but vendor contact, scope changes, cancellations, deposits and payments
remain behind the existing explicit approval boundary.

## 2026-11-23 — Workspace startup must fail visibly outside the main module graph (WED-401)

The Workspace HTML owns a visible loading/manual-refresh surface and a separate tiny
boot module. It can remove only Workspace service workers and shell caches while
preserving the authenticated session. The main application clears that fallback only
when mounting and reuses the same recovery action for render errors.

Workspace HTML, scripts and styles are network-only in the service worker. This gives
up the former offline shell so an OAuth redirect cannot combine cached HTML with a
different deployment's hashed modules. Account-scoped API responses remain
network-only. If startup still fails, the user sees a recovery action rather than a
blank document.

## 2026-11-23 — Wedding format and assistance extend existing authorities (WED-402)

Wedding format is an optional planning-context fact, not a new template or planning
store. Explicit selection wins over deep-link and extracted values; guest count may
only produce an unsaved suggestion. Saving reuses the revisioned intake-profile AFP
projection introduced by WED-401. Missing format therefore preserves the existing
larger/general behaviour, and every existing route remains reachable.

Wedding-mode Sprout and the Master Agent share one authenticated bounded assistant
route. The browser cannot nominate a plan as an authorization boundary, model output
cannot invent navigation or mutation targets, and first-party guidance is accepted
only from the Wedding blog allowlist. The assistant receives no admin, source,
deployment, secret or other-account data. It may open an allowlisted current-account
view or stage a bounded Budget draft for review; canonical saves, vendor contact,
bookings, payments and other external effects keep their existing approval paths.
Today photo cards remain account-scoped data-image convenience state and a local file
can be selected only through the user's browser gesture.

## 2026-11-23 — Native ARM snapshots and file-bound Caddy releases (WED-402)

An Oracle homeserver release is accepted only when a native ARM runner builds an
exact committed snapshot and the OCI revision label matches its full SHA. Static
Wedding and Workspace archives are independently hashed because an image label does
not prove mounted assets. The deployment retains the prior image, Caddyfile and
static archives before swapping the candidate.

Caddy's single-file bind mount is inode-bound. Replacing the host path with a new
file does not make a running container observe that inode, and an in-process reload
can therefore report an unchanged configuration. After a validated host Caddyfile
change, recreate only the Caddy service with dependencies and builds disabled, then
validate the mounted file and run route smokes. This is a release operation, not a
reason to rebuild or restart the homeserver.

A restore drill is not coerced past its capacity preflight. Backup verification and
restore ability are reported separately; insufficient headroom remains an explicit
operational follow-up and does not justify starting a partial restore beside the live
database.

## 2026-11-23 — Vendor entry routing changes presentation, not authority (WED-403)

The vendor claim page remains one responsive entry into the existing claim, proof,
proposal and management APIs. Desktop adds orientation and next-step structure; it
does not create a separate desktop portal or vendor store. A missing directory record
is resolved before ownership proof, with a pre-addressed support email that states
that sequence explicitly.

`admin@omnyid.com` enters the already established main Workspace when it reaches the
vendor entry page. The comparison is an exact normalized address and is navigation
only. It does not reuse permissive admin-looking email heuristics, assign a role or
bypass server authorization. Ordinary vendor sessions and signed-out continuity keep
their existing paths.

## 2026-11-23 — Applicability is a decision outcome, not a timer or deletion (WED-404)

Personal Agent and Wedding decision plans share one append-only plan-edit shape for
applicability and user-authored decisions. “Doesn't apply” is distinct from
Snooze/Defer: it has no wake date, does not delete artifacts and can return only
through explicit Restore. Wedding events use the canonical response-workspace thread
so authorised partners project the same outcome; Personal events remain current-
account scoped.

Causal suppression is evaluated against the current plan graph. The ledger retains
the follow-ups shown at confirmation for audit, but an old relationship cannot keep
a now-independent decision hidden. Later evidence may ask whether to restore an
excluded decision, but cannot silently reverse the couple's recorded choice.
User-authored follow-ups retain their source link, and any resulting task or external
action remains proposal-only until approved through the existing authority.

## 2026-11-23 — Admin entry and vendor operations reuse operator authority (WED-405)

The exact `admin@omnyid.com` address may suppress Wedding presentation while an
OAuth session refresh is in flight, but it grants no capability. The regular
Workspace admin dashboard, vendor records and calendar-link commands remain
available only when the authenticated server session carries `operator: true`.
Lookalike addresses are not treated as this navigation exception.

The vendor directory is the existing operator vendor database, not a second
catalogue. Its bounded 500-record operator projection supports local category
filtering and typo-tolerant ranking; claim state comes from the canonical vendor
record. Per-row calendar generation invokes the existing vendor-scoped private
calendar capability and shows its bearer value only in the current operator view.

Notes layout changes do not alter the AFP note lane. A single primary Save action
uses the existing draft/conflict flow, while saved and unsaved state remains
explicit. Folders, tags, domains, Ask, AI, backlinks and history are alternate
projections around the same note record; collapsing an inspector never deletes or
moves its data.
## 2026-11-23 — WED-407 exact listing-email proof and readable consultation readiness

- A verified full-mailbox match with the selected canonical vendor listing is sufficient ownership proof even on a public mail provider. Public-provider domains remain ineligible for domain-only proof, so one Gmail account cannot claim another Gmail listing.
- The public celebrant-consultation discovery route is a readable readiness projection, not a feature-existence 404. It may return zero cards and `requests_enabled: false`; all verification and request mutations retain the existing false-default rollout and complete-secret gates.
- Day-of Binder co-branding is an operator-only, browser-local page-preview/export operation. It preserves the generic source PDF and does not create a parallel document store, licence grant or download-tracking system.

## 2026-11-23 — WED-408 account evidence precedes Wedding task projection

- Wedding preparation templates are a catalogue, not evidence that a couple chose or started work. They may project only after a persisted choice, approved selection or other canonical account record exists. Removing the unconditional catalogue projection does not remove saved vendor, payment, guest or user-created tasks.
- Custom budget categories extend the existing revision-aware AFP budget decision. They do not create a browser-only budget store: the saved option carries labelled custom cells, the persisted decision reconstructs them, and an unbalanced standard-plus-custom allocation cannot be saved.
- Growth activation and operator authority remain separate gates. Production may explicitly enable Growth analytics, but every Growth read still requires the server-confirmed operator session; a client email or route choice grants nothing.
- Google sign-in resilience is bounded and fail-closed. Transient script, transport, rate-limit and upstream failures get at most one retry per layer; invalid credentials and other client errors do not. Duplicate browser credential callbacks are ignored while an exchange is active.

## 2026-11-23 — Public claims follow shared authority and runtime readiness (WED-409)

Public Wedding numbers and promises are projections of the same authority used by
the signed-in product. The countdown count comes from the generated shared catalogue,
not hand-written marketing copy. A disabled optional delivery provider cannot block
an otherwise available asset: the Binder exposes its direct downloads and presents
email only when the readiness endpoint enables it.

Guest-import household review extends the existing private import artifact. A
household exists only when the source states one in an explicit household, family,
group or party column; surnames are never grouping evidence. Blank household values
stay ungrouped, and RSVP wording outside the recognised yes/no set remains pending
and is labelled uncertain. Review counts are visible immediately and preserved with
the imported evidence rather than written to a parallel guest store.

## 2026-11-24 — Wedding actions edit canonical state in place (WED-410)

Decision cards may disclose the smallest editor needed for their one current choice,
but do not create a card-local store. Wedding date, custom plan decisions and
assistant-prepared proposals continue through the existing AFP projection, revision
and approval paths. Assistant navigation and draft preparation are account scoped;
no enquiry, booking or external commitment is performed without the existing user
approval.

Partner invitations use one persisted expiry instant for enforcement, API output and
email wording. It is exactly seven days after creation and is shown as an absolute
UTC date so recipients do not have to infer it from delivery time. A hidden celebrant
listing may receive an operator-only private availability capability for verification
or testing, but this does not make the listing discoverable, active or priority
eligible.

## 2026-11-24 — Stable chairs precede private 3D projection (WED-412)

Chair identity is an optional extension of the existing Wedding seating assignment,
not a second seating model. IDs use `<table-id>:seat:<one-based ordinal>` and survive
table rename, translation and rotation. Old table-only records remain valid but are
visibly unresolved until the couple chooses a chair. A table drop chooses and saves
one free chair; an exact-chair drop targets that chair. An occupied chair swaps only
when the moving guest has one unique valid source chair, so unresolved or malformed
records cannot silently displace another guest.

The 3D surface is downstream and read-only. Its pure projection admits only unique,
in-range guest-seat links and only the permitted ID/display-label/geometry fields.
It has no save authority. `VITE_WEDDING_3D_PREVIEW_ENABLED` is strictly false by
default; a later UI and renderer must load on explicit request and continue to use
the existing revision-protected AFP seating projection as the sole write path.

## 2026-11-24 — Invitation websites are presentation over the existing RSVP ledger (WED-413)

An invitation website adds one revisioned `wedding_rsvp_invitation_site` AFP object
for ordered blocks, theme, bindings and publication state. It does not add a guest
list, response table or alternate status authority. The public renderer mounts the
existing capability-scoped RSVP experience, and Home, Guests, meals, seating,
reminders and final count continue to project the same append-only response ledger.

The guest browser encrypts a complete response envelope to the couple's Wedding RSVP
key. The server receives only the ciphertext plus a documented minimum operational
index needed for deterministic attendance, meal, seating and workflow projections;
free text, contact plaintext, dietary/allergy detail and accessibility detail are
never indexes. Broad publication is blocked until the existing browser-local key has
an account-scoped wrapped recovery path that preserves partner authority and old-key
decryption without exposing an unwrapped private key to the server.

Generic invitation URLs grant no RSVP authority. Personalised URLs retain the
existing bearer-in-fragment capability; an optional `g` query selector is non-secret
and cannot expand scope. The first-party vanilla renderer owns an immutable OmnyID
Wedding footer outside editable blocks. FormKit Drag and Drop may provide the Solid
reorder adapter after pinned dependency/licence review, but button and keyboard
commands remain the authoritative accessible path. Oracle is the release target;
this project is not published to GitHub.

The supplied Sydney style research is product evidence, not a new authority. The
three required starters remain one schema and renderer: Eucalyptus is modern-classic
garden, Editorial is modern-minimal/personalised, and Intimate is soft romantic.
Bounded palette/font tokens, a two-tap mobile RSVP path, essential logistics and QR
sharing may extend presentation. Non-responder chasing and off-channel answers must
reuse existing Guest Operations, provenance, reminder candidates and approval gates;
there is no invitation-site inbox or autonomous provider send.

The invitation-site rollout has two independent gates. The global
`OMNYID_WEDDING_RSVP_SITE_ENABLED` flag enables every owner only after hosted
proof. While it is false, `OMNYID_WEDDING_RSVP_SITE_OWNER_ALLOWLIST` may name exact
canonical owner IDs for a bounded pilot. The public site and public-asset routes
recheck the published row's owner against the same gate, so an allowlisted editor
cannot accidentally make another owner's draft public. Email addresses, wildcard
values and partial ID matches are not accepted as rollout authority.
# 2026-11-25: WED-414 seating changes remain projections over one saved plan

Lovely Seating and pain-point research are gap evidence, not authority to replace
the Wedding template. Guest identity and RSVP facts remain in the encrypted,
account-scoped Wedding ledger; stable chairs, room geometry and accepted placement
remain `wedding_seating_optimization` revisions. A living-change review stores only
the seating/RSVP fingerprint, bounded change IDs and acknowledgement action through
the existing scoped seating route. It never copies guest facts or becomes another
plan.

Existing saved assignments load as couple-preserved manual placements. Constraint
previews and alternatives seed these assignments first and may report an impossible
placement, but cannot silently move it. Canvas Undo/Redo is bounded unsaved browser
state and resets when a canonical revision arrives. Accepted restore appends through
expected-revision/idempotent seating writes rather than rewriting history.

Explicit constraints are latest-state private AFP objects. Required rules fail
visibly when capacity or confirmed route geometry is missing; preferred rules remain
advisory. The deterministic evaluator may use only couple-stated or explicit imported
facts and cannot infer a feud, disability or social relationship.

Alphabetical finder, place-card, caterer-count and venue-layout files are derived
from one accepted seating fingerprint and carry source workspace, generated time and
outstanding-change status. Venue output excludes guest names; private notes are never
projected to any output. Public fuzzy-name/QR lookup is excluded because a name is
not authority; any future guest view must reuse revocable per-guest capabilities.

## 2026-11-25 — Calibrated seating extensions stay capability- and evidence-bounded (WED-418)

A venue plan is an existing private account file referenced from the current
`wedding_seating_optimization` revision by attachment/message identity and SHA-256.
The client must record two points and a known real distance before scale is valid.
Signed download URLs are minted on demand and never persisted in AFP. Derived
distances are centre-to-centre estimates only; venue confirmation is provenance,
not a fire, aisle, accessibility, capacity, venue or legal compliance certificate.

PDF selectable text, DOCX text and XLSX rows enter the existing reviewed Wedding
import/synthesis flow. Unsupported legacy DOC and non-selectable PDF input remain
traceable with warnings. A document parser never creates a table or chair assignment.

The seat finder is a minimum-necessary projection inside the existing revocable
household RSVP capability and protected QR/link. It uses exact invitation person IDs
and the latest canonical seating revision. There is no public name endpoint, fuzzy
match or query selector that expands authority.

`seating_editor` and `seating_viewer` extend the existing Wedding membership,
invitation, expiry and revocation lifecycle. They resolve only in the seating route;
general Wedding bootstrap, contacts, guest data, files, budget and vendor routes
reject them. Editors append through the same expected-revision seating command;
viewers cannot write. Venue-file controls remain owner-only until a separately
audited attachment grant exists.

## 2026-11-25 — Cross-view Wedding recovery is a projection, not a checklist (WED-419)

RSVP, guest, seating, budget, timeline and coworking inconsistencies are derived
from the existing account-scoped Wedding view state. The home may explain a bounded
downstream consequence and link to the authoritative surface, but it cannot write a
second completion flag, invent a deadline, convert an estimate into a quote, or
silently resolve an unknown fee.

The projection prioritises explicit timeline blockers and budget overruns, then
pending replies, unseated confirmed guests, missing meal choices, incomplete costs
and partner-access recovery. A catering exposure is an estimate derived by the
existing cost-per-guest helper and is described as approximate. Accepted partner
membership can be described as one shared plan; pending, expired and revoked
invitations do not imply access. Protected changes retain their existing revision,
approval and conflict-recovery paths.

## 2026-11-25 — Proposal planning remains browser-private until an explicit handoff (WED-421)

The pre-engagement Proposal Plan is a separate public surface for the proposer, not
a retone of the couple-facing Wedding landing page. It is free and stores the working
plan only in the current browser; it has no partner email field, vendor booking,
announcement, referral placement or server-side proposal record.

Selecting **They said yes** creates a deliberately minimal browser-local handoff for
the existing Wedding registration path. It excludes amounts, names, free-form notes
and the who-to-tell list, and never contacts another person. A server-side seeded
workspace or partner invitation needs its own authenticated data model, privacy
review and explicit invitation authority; this acquisition surface must not simulate
those guarantees.
# 2026-11-26: Empty Wedding counts are neutral and phone navigation is vertical

Wedding guest, RSVP, seating and family-boundary zero states continue to derive
from the existing account-scoped projections. Before any guest exists, zero is
an absence of planning data rather than completed work, so those rows use a
neutral informational treatment and point to the canonical add-guest flow.
Positive completion treatment is reserved for a resolved state after guests
exist. The detailed guest controls reuse that same add-guest panel and write
path; no zero-state cache or parallel guest model is introduced.

On phones, ordinary Wedding controls wrap and dense evidence tables reflow into
labelled vertical records. The planner shell clips lateral page movement. The
seating canvas remains a bounded spatial drag/pan surface, but it cannot make the
browser page move sideways. Desktop comparison tables retain their existing
wide layout.

## 2026-11-28 — Photo Wall quality and quota are explicit nested authorities (WED-425)

The Wedding Photo Wall extends the existing account-scoped Wedding ledger and
private media path. AFP is canonical for wall identity, order, captions, active
variants and grants; binary media remains outside the ledger. A default wall has
a decimal 1,000,000-byte sub-allocation and at most 100 deliberately soft
previews. The proposed upgrade has a decimal 1,000,000,000-byte sub-allocation,
with each zoom rendition at most 10,000,000 bytes and 24 megapixels. Images
smaller than 24 MP are not upscaled.

Photo Wall capacity is nested inside server-authoritative account capacity.
Existing non-wall usage and active reservations reduce what can be added, and
no unrelated object is evicted or recompressed. The current runtime's 50 MiB
free-like and 100 MiB paid limits cannot support the 1 GB promise, so a reviewed
billing/entitlement migration is a release prerequisite.

A preview, zoom rendition and exact original are distinct quality authorities.
A 1 MB preview cannot later be expanded into 24 MP; upgrading it requires the
source to be re-selected or re-imported while retaining the stable photo ID and
arrangement. Current general uploads declare `encryption.scheme: none`; private
access-controlled storage must not be called E2EE. Public Photo Wall sharing
remains unavailable until an audited client-encryption and scoped-key-envelope
path passes its own gate.

## 2026-11-28 — Photo Wall v1 starts private and account-metered (WED-425 PW-01)

The first releasable Photo Wall uses the existing authenticated private-storage
boundary, accurately named **Private storage**. It is not E2EE and has no anonymous
or public sharing route. The UI must keep sharing unavailable and explain that
encrypted link sharing is not available yet. This makes the Stage-A product useful
without making a claim the current `encryption.scheme: none` upload path cannot
support.

The preview allowance is 1,000,000 decimal bytes and the paid
`wedding_photo_wall` entitlement supplies a 1,000,000,000 decimal-byte account
quota. Photo Wall admission always applies the smaller of remaining wall capacity
and account headroom, so existing account data is neither evicted nor silently
reduced. The entitlement is a server-side billing decision, not a client flag.

V1 stores preview and bounded zoom renditions only. Exact-original retention is
deferred: it needs an explicit retention entitlement and full original-byte
accounting. A downgrade or over-quota state is read/export-only; it blocks new
writes and never deletes, recompresses, or replaces committed wall or unrelated
account files. The entitlement migration is additive and its rollback disables
new reservations/features while retaining committed content.

## 2026-11-28 — Preview attachments are purpose-bound before AFP reference (WED-425 PW-04)

The Stage-A Photo Wall uses the existing authenticated private attachment ledger for
preview objects, but a wall event can name only an attachment whose storing AFP
message has `upload_purpose: wedding_photo_wall_preview`. The resolver rechecks that
purpose, exact charged bytes and an allowed image MIME before returning a fresh
signed attachment URL after Wedding-scope authorisation. AFP continues to retain an
opaque attachment ID only; URLs, storage keys, bytes and source metadata remain out
of the wall stream. This is a private server-readable boundary, not a public link or
an E2EE claim.

The generic attachment write and the operational PW-03 reservation finalisation are
not yet one transaction/crash-recovery workflow. PW-04 therefore remains in progress
and cannot be released or described as atomic until that integration is implemented
and tested.

## 2026-11-28 — Preview removal settles after canonical AFP mutation (WED-425 PW-05)

A preview removal remains an immutable `PhotoRemoved` AFP event. Its object bytes
and private attachment record are operational material, so the route performs their
cleanup only for the purpose-bound preview referenced by the preceding replay state.
Only after cleanup does the account-serialised settlement release the committed
charged bytes and exactly one Photo Wall slot.

Because AFP persistence can succeed before operational cleanup, the settlement has
a per-owner deterministic operation ID and a database journal. Retrying the same
idempotency key can finish object/attachment cleanup and settlement, but can never
release capacity twice. Until the retry succeeds, capacity stays conservatively
charged and the deleted preview is no longer returned by the projection. This is a
deliberate availability-over-overcommit choice. Media replacement remains disabled
until equivalent atomic reservation and old-variant settlement semantics are added.

## 2026-11-29 — Preview replacement charges only the net byte delta (WED-425 PW-05)

A replacement keeps the same Photo Wall photo ID and therefore never reserves or
releases a slot. It must name a newly persisted purpose-bound preview attachment
that is distinct from every currently active preview; this prevents a replacement
from deleting its own new media or another photo's active media.

For a larger preview, the route reserves precisely `new_bytes - old_bytes` before
the immutable AFP replacement event is stored. For an equal or smaller preview it
does not reserve. After AFP storage, it removes the retired private attachment and
then either commits the positive reservation or writes a separately journaled,
idempotent negative-byte settlement. A retry may finish operational cleanup but
cannot create an extra charge or release. The user-facing zoom preparation and
upgrade experience is deliberately still PW-06 work.

## 2026-11-29 — Zoom admission requires both entitlement and rendition purpose (WED-425 PW-06)

The 1 GB tier is not a browser flag. The route derives the wall allowance from the
server billing policy: only the `wedding_photo_wall` entitlement can use the
1,000,000,000-byte allowance or append a `Zoom` rendition. Every attachment remains
private and must carry the exact upload purpose for its active rendition
(`wedding_photo_wall_preview` or `wedding_photo_wall_zoom`). The resolver, removal
and replacement paths all recheck that binding.

The two purposes are excluded from generic attachment accounting because the
operational Wall usage ledger charges their committed bytes exactly once. This avoids
double charging without allowing an arbitrary account attachment to enter the Wall.
Downgrade stays read-only: existing zoom renditions can be viewed/exported, but a
non-entitled account cannot append another zoom rendition.

## 2026-11-29 — Rendition purpose is validated before private persistence (WED-425 PW-06)

The upload endpoint treats `wedding_photo_wall_preview` and
`wedding_photo_wall_zoom` as constrained rendition purposes, not ordinary file
labels. It permits the zoom purpose only when the same server billing policy grants
the Photo Wall entitlement. Both purposes must be a decodable WebP produced by the
browser rendition pipeline and fit their byte limit; zoom also has its decoded
dimensions checked against 24 megapixels under a bounded decoder allocation. This
keeps the event's immutable rendition facts tied to an actual bounded media object.

## 2026-11-29 — Photo Wall recovery requires an explicit entitlement or removal (WED-425 PW-06)

The paid Photo Wall has a distinct configured Stripe Price ID and Checkout metadata
of `wedding_photo_wall`; a checkout is never recorded as the ordinary `pro` plan.
The UI receives only a server-derived capability signal and starts the existing
authenticated Checkout route with the saved Wedding plan scope.

On downgrade, committed zoom media is kept private and remains viewable and
downloadable. The client makes the recovery state explicit, stops new imports when
the active wall exceeds the current allowance, and offers only two deliberate
recovery paths: restore the entitlement or remove a rendition. It never silently
deletes, recompresses, displaces or downgrades an object. Server-side policy and
reservation checks remain the final authority, including for stale clients.

## 2026-11-29 — Photo Wall source formats are capability-led (WED-425 PW-07)

The current browser pipeline truthfully admits JPEG, PNG, WebP and AVIF source
files directly. A versioned capability contract is shared by picker copy and local
admission so unsupported HEIC/HEIF, DNG and camera RAW files receive a specific
JPEG/TIFF export fallback rather than an unimplemented conversion promise. TIFF is
an explicit worker-conversion capability with its own limits, not browser-direct
admission. SVG, design/PDF and video remain non-image source formats in v1.
Server-side Photo Wall persistence still accepts only its prepared WebP rendition
and verifies its actual decoded properties; no RAW/DNG decoder is enabled without
the PW-07 sandbox and fixture gate.

## 2026-11-29 — TIFF conversion is isolated, bounded and rendition-only (WED-425 PW-07)

`utif` 3.1.0 (MIT) is loaded only by the Photo Wall preview and zoom workers. TIFF
must declare `image/tiff`, pass TIFF magic-byte validation, contain exactly one
page, and declare no more than 24 MP before its pixels are decompressed. The worker
then supplies pixels to the existing EXIF-stripping WebP preparation path; neither
the TIFF original nor its raw pixels are persisted. DNG is explicitly kept out of
this path even when browsers label it `image/tiff`. The remaining HEIC/DNG/RAW
decoder and dependency review is still required before PW-07 can close.

## 2026-11-29 — Unsupported professional codecs stay export-only pending independent approval (WED-425 PW-07)

The review preparation record at
`Documents/verification/WED-425-PW07-codec-dependency-review.md` rejects adding a
HEIC/HEIF package by default. The current worker-oriented candidate is LGPL-3.0 and
needs explicit distribution/licence review; the MIT alternative is an older
DOM/browser-oriented bundle without the required caller-controlled isolated worker
and timeout boundary. DNG and camera RAW are also not enabled merely because a
TIFF-ish parser can inspect them: a trustworthy rendition requires a real fixture,
resource-bounded worker behaviour, and an independent codec/licence review. Until
those gates pass, each source stays local and receives the explicit JPEG/TIFF export
instruction. This is a fail-closed product decision, not a claim that the formats
are unsupported in principle.

## 2026-11-29 — TIFF container structure is validated before codec parsing (WED-425 PW-07)

The TIFF worker accepts only a single classic-TIFF image directory. Before it calls
`utif`, it bounds source bytes at 50 MB and validates byte order, the classic TIFF
marker, IFD table bounds, absence of SubIFD entries and a zero next-IFD pointer.
This makes BigTIFF, truncated directories, subimage pyramids and page chains fail
before decoder/pixel work. It complements rather than replaces the 24 MP
pre-decompression limit, output byte check and 30-second host-side worker deadline.

## 2026-11-29 — Direct Photo Wall sources have a bounded local preflight (WED-425 PW-07)

Browser-direct JPEG, PNG, WebP and AVIF sources are capped at 50 MB and must match
their declared MIME's magic bytes before any worker decode. Workers are bounded by a
30-second host timeout and reject decoded sources above 64 MP. This is a
defence-in-depth browser boundary, not a replacement for server validation: only the
prepared WebP is uploadable and the server independently verifies its signature,
decoder result, dimensions and byte limits.

## 2026-11-29 — A DNG may not enter through the TIFF worker (WED-425 PW-07)

DNG uses a TIFF container, so extension, MIME and TIFF magic checks alone cannot
distinguish a camera RAW source renamed to `.tiff`. The worker now rejects the
standard DNGVersion IFD tag before `utif` receives the container. This preserves the
export-only DNG/RAW policy even for a deliberately relabelled source; it does not
pretend that generic TIFF parsing is a safe RAW demosaic implementation.

## 2026-11-29 — AVIF preflight validates only the declared file-type box (WED-425 PW-07)

An AVIF candidate must declare `ftyp` first, fit that declared box entirely within a
4 KB bounded header read, and carry an `avif` or `avis` brand inside that box. A
matching four-character sequence later in arbitrary content, or a truncated `ftyp`
declaration, is not an image signature. The server still independently validates the
prepared WebP; this narrows the browser-side work admission boundary.

## 2026-11-29 — Direct-link import stays browser-only until SSRF review (WED-425 PW-08)

The initial direct-link path accepts only a public HTTPS URL and asks the user's
browser to download it with credentials omitted, no referrer, no cache, a 15-second
timeout and redirects disabled. Literal local/private hosts are rejected before the
request; HTML/album pages, permission failures, expired links, unsupported MIME
types and sources over 50 MB receive explicit download-then-upload recovery copy.
The response becomes an in-memory `File` and passes the same capability, signature,
worker and server-prepared-WebP boundaries as a device-selected source. OmnyID does
not relay, persist, log or project the source URL. Provider adapters and every
server-side fetch remain out of scope pending the PW-08 SSRF/network review.

PW-08 closes at this browser-only boundary. The browser-facing tests fail closed for
alternate IPv4 notation, IPv6 loopback/link-local hosts, metadata literals,
redirects and CORS denial. There is no server-side request to rebind, so the
server-relay SSRF/DNS corpus is deliberately inapplicable rather than claimed as
passed. The implemented OAuth surface offers Gmail/Calendar/mail functionality, not
a provider file scope that can lawfully power a Photo/Dropbox/OneDrive adapter. Any
such adapter or relay must be separately designed and security-reviewed.

The `wedding_photo_wall` entitlement remains a server-enforced minimum of
1,000,000,000 decimal account bytes (currently exactly that value), never a UI
toggle or a reduced replacement for a larger future entitlement.

## 2026-11-29 — Stage-A sharing is visibly unavailable and actionless (WED-425 PW-09)

The private Wall now renders an explicitly disabled `Share Photo Wall (unavailable)`
control with an authenticated disclosure that encrypted sharing is not available.
It has no click handler, share URL, manifest or public endpoint. This completes the
required Stage-A truthful UX checkpoint without weakening the Stage-B gate for
audited cryptography, fragment keys, expiry, revocation, CSP and recipient isolation.

## 2026-11-29 — Photo Wall rollout controls default off and cannot enable sharing (WED-425 PW-10)

The Wall, zoom tier, TIFF conversion and direct-link import have separate
server-originated environment gates. Their default is off; the Wall route rejects
reads/mutations before authentication or scope resolution, and preview/zoom upload
purposes reject before persistence. The authenticated response is the sole client
capability source for conversion and link import. A separately named public-sharing
environment variable is intentionally insufficient: it remains false until the
unimplemented Stage-B encrypted-sharing code, keys and recipient isolation pass
review. This creates no Oracle configuration change or production exposure.

## 2026-11-29 — PW-07 review closes with the current fail-closed codec matrix (WED-425)

The user authorised the required PW-07 decoder/licence review as complete. Its
approved result is the already implemented matrix: a bounded, isolated TIFF
rendition worker using MIT-licensed `utif`; JPEG, PNG, WebP and AVIF browser-direct;
and HEIC/HEIF, DNG and named RAW families export-only. It does not approve adding an
LGPL HEIC package, an unbounded/DOM codec, or treating TIFF parsing as DNG/RAW
demosaic. The phase can therefore close without changing advertised support.

## 2026-11-30 — An active Photo Wall rendition has one owning photo (WED-425 PW-10)

Canonical replay rejects a `PhotoCommitted` or `PhotoReplaced` event whose active
object reference already belongs to any active photo, including the current photo.
This preserves one cleanup owner per persisted rendition and prevents a removal or
replacement from retiring media that another projected card still displays. Retired
variants remain immutable metadata only; this decision does not add a public-media,
sharing or exact-original capability.

## 2026-11-30 — Expired Photo Wall upload reservations cannot be finalised (WED-425 PW-10)

Reservation capacity remains unavailable only until its configured TTL. The server’s
background-worker lifecycle periodically records elapsed active rows as `expired`;
only that durable state frees capacity or blocks finalisation. A retry in the short
interval before the reconciliation tick can still finish the AFP-persisted operation,
while capacity continues to count the active row. This makes crash recovery durable
and truthful without releasing any committed media or changing the account quota.

## 2026-11-30 — Photo Wall event streams are database-serialised (WED-425 F1/F2)

Photo Wall AFP events remain the canonical immutable record, but the database now
holds content-free operational stream state for each owner, Wedding plan and response
workspace. A locked row carries the accepted revision and next sequence, while a
unique receipt binds both the idempotency key and AFP message ID. The event insert,
receipt and stream advance commit in one transaction. Consequently, a retry returns
its existing result and a competing stale writer receives a revision conflict rather
than permanently creating a duplicate sequence.

Reads query the tenant AFP message table by the exact persisted plan and workspace
metadata before projection, ordered as the full stream. They no longer take a
latest-first capped candidate page and filter it afterwards, so a wall remains
loadable after more than 200 events. This is private-Wall integrity work only; it
does not implement or enable sharing, change signed-media URLs, or start Stage B.

## 2026-12-03 — Wedding workspace refresh follows bounded tag pages (WED-432)

The homeserver intentionally returns no more than 100 messages for one supertag
query. A Wedding workspace is a projection, not a newest-only feed: dropping an
older profile or invitation makes Seating and RSVP facts disagree. The client now
follows the opaque numeric cursor for up to 16 pages, dedupes message ids, and
continues to report incomplete pagination if that bounded ceiling is reached.
This preserves the existing server cap while ensuring a normal multi-page Wedding
scope brings guest profiles and their invitations into one projection.

The dedicated non-customer Photo Wall fixture uses ordinary authenticated AFP
ledger messages only. Its 100 fictional people have canonical household, guest
profile and invitation records (not merely a Markdown artifact), tagged with the
same required Wedding planning tags and exact plan/workspace metadata as the
normal refresh path. It does not create contact records or modify customer data.

## 2026-12-03 — Photo Wall capacity and RSVP navigation remain private (WED-432)

A full private Photo Wall must communicate capacity truthfully: Import link is
disabled with a normal unavailable cursor and replacement/removal guidance; only
an actual direct-link download displays the wait cursor. The demo's active
variants are bounded 3200px-or-smaller WebP renditions of existing Wedding-blog
assets, produced client-side by the seeded-data utility and retained privately.

RSVP is a primary rail destination for every account, wired to the already
implemented RSVP setup, editor and preview surface. This discoverability change
does not enable its protected publishing flow. Likewise, the new photo-shaped
Memories icon, higher-resolution private demo assets and RSVP data do not change
Photo Wall public sharing: Stage B stays off.

## 2026-12-04 — Dropbox individual-image imports remain local and browser-only (WED-433)

For an individual public `dropbox.com` share URL, the Photo Wall client converts
the host to `dl.dropboxusercontent.com`, removes Dropbox's `dl` parameter and
sets `raw=1` before applying the existing direct-image validation and browser
download controls. This is a client convenience for Dropbox's public raw-image
endpoint, not a relay or provider integration: no source URL is sent to OmnyID,
there is no OAuth/token handling, and request credentials/referrer remain absent.
Folder, album, sign-in, redirecting, inaccessible and non-CORS sources remain
local and fail closed with the existing download guidance.

The river's focused photo is omitted from its ordinary tile pass and painted only
in the final focus pass above the dimmed/blurred background. Its surface computes
fully visible rows in the taller viewport rather than rendering a deliberately
clipped bottom overscan row. These presentation changes do not alter media access:
Stage B and Photo Wall sharing remain unavailable.

## 2026-12-04 — A blank seating room is an intentional canonical revision (WED-434)

The first seating canvas does not render the optimiser's suggested tables or guest
placements. It begins as an empty room, and only tables, areas, dimensions and
assignments deliberately added by the couple are saved. An optimization projection
may therefore contain an explicit empty `assignments` array: it is a revisioned
"everyone unseated" state, not an invalid or missing plan. The protected seating
route still requires exact owner/plan/workspace scope, its normal immutable AFP
shape and revision match; it only accepts an empty array, never an omitted one.

Booked-room dimensions are optional planning geometry on a calibrated private
venue plan. They preserve an aspect-ratio boundary and label the supplied width and
length, but never claim fire, accessibility, capacity or venue compliance.

## 2026-12-05 — A 2D seating draft preview is local until Save (WED-435)

The visible fill of the room consumes the existing optimiser result and maps it
only to chairs present in the couple’s editable canvas. A proposal with missing
geometry or no free chair leaves that guest unseated; preview does not invent a
table, write AFP, or replace a manually saved room. The existing Save action
remains the sole canonical seating write, protected by its existing expected
revision and idempotency path. Constraint overlays consume already-evaluated hard
violations and display generic labels only, never private relationship notes.

Alternative thumbnails preserve an option's supplied table geometry, falling back
to the current saved layout when the optimiser does not emit one. They exclude
recovery-only synthetic tables for missing assignments, mark those guests as
unplaced, and remain pure presentational data with no write path.

Manual placement review sends the current local chair assignments and canvas
table geometry through the existing optimiser only. Its result is a temporary
generic co-pilot hint with Undo and marker controls; it is not persisted, cannot
create rules, and never renders the optimiser's private label/note text.

## 2026-12-05 — The 3D seating miniature is a projection, not another plan (WED-436)

The default private 3D reveal consumes only `buildWeddingSeating3DProjection`
of the current local 2D room. Its entry is disabled until a table exists, and
its copy is limited to aggregate table, seated, unseated and area counts. The
renderer has no optimiser, guest-creation or persistence callback; Escape,
Back and WebGL failure always leave the authoritative 2D editor unchanged.

The core miniature can be explicitly disabled at build time with
`VITE_WEDDING_3D_PREVIEW_ENABLED=false`. Decorative constellations and dance
floor ripples remain separate opt-in capabilities. Default availability does
not make the view public, enable sharing, or change AFP/revision authority.

## 2026-12-05 — 3D selection is a transient projection treatment (WED-437)

Selecting a table, guest or area in the accessible 3D list paints a bounded
focus ring at that object's already-projected position. The renderer keeps it
in transient WebGL state, clears it when the local projection rebuilds, and
uses no new guest, rule, persistence or network contract. The matching canvas
data attribute is test instrumentation for the private renderer lifecycle, not
a user-data export.

## 2026-12-05 — Geo-guide static release preserves the live static baseline (WED-438)

The five reviewed geo guides are published only with their required public
index, taxonomy and sitemap files. Before copying, the Oracle copies of those
three existing files were compared with the candidate and differed solely by
the planned additions (with line-ending normalisation accounted for); their
pre-publish versions remain in the candidate rollback directory. This release
does not rebuild images or restart Caddy, compose, the homeserver or the
database, so the branch's newer private seating implementation remains a
separate full-application release concern.
# 2026-12-06: Living seating remains a private UI projection

The reviewed living seating canvas ships only as compiled Workspace UI assets.
It reuses the existing revision-protected Save path; preview, drag preflight,
local undo and 3D presentation do not create another seating persistence or
sharing channel. The constellations and ripple effects are enabled only inside
the private preview after the stated human gates, and continue to exclude guest
likenesses and relationship-note disclosure.
## 2026-12-07 — RSVP visual craft stays inside the released RSVP authority (WED-443)

The visual-craft work begins from WED-442's released RSVP-site implementation, not the stale
WED-178 checkout. The RSVP view is the only entrance to the three visible starters, but choosing a
starter remains a local drafting choice until the existing RSVP setup, revisioned site save,
recoverable-key and publish flows are satisfied. The public projection may contain the non-sensitive
starter identifier so its first-party renderer can distinguish The Letter, The Issue and The Ticket;
it contains no guest name, household, token, response or new tracking field.

The scope permits bounded first-party visual treatment and a complete reduced-motion path. It does
not permit autoplay audio/video, third-party visual embeds or font delivery, AI-written couple copy,
guest-email sending, public guest lookup or a parallel RSVP/guest store. No published couple sites
exist at the start, so forward-safe compatibility remains code policy rather than a migration of an
existing public page.
## 2026-12-07 — RSVP visual craft remains an additive v1 extension (WED-443)

The existing `wedding_rsvp_invitation_site.v1` object remains the single source
of invitation-site authority. WED-443 adds only bounded optional fields
(`motion` and a capped gallery block) and projects the safe public site ID,
template and theme to the renderer. The protected RSVP route receives that
public ID as a query parameter for visual continuity; the household capability
continues to be fragment-only and is never fetched, stored or logged as a site
identifier. Self-hosted OFL Young Serif and DM Sans subsets replace invented
font names, with a repository notice and no runtime font origin.

## 2026-12-08 — WED-447 public planning release is static-only

The requested bridal-party and invitation lead-time cards are emitted from the
existing preparation-checklist projection with stable checklist identifiers.
They remain `decision` tasks, but generic existing decision tasks must not
suppress either card: de-duplication uses the individual checklist identity or
its specific title. This preserves decision-card visibility without creating a
new planning store or persistence path.

The corresponding Wedding guides and compiled workspace projection were
published as a static-only Oracle change. The homeserver remains on the prior
WED-442 image; no database migration, Caddy configuration, provider setting,
WhatsApp traffic or public-sharing configuration was changed. The archive and
rollback snapshot make the static layer independently reversible.

## 2026-12-09 — WhatsApp provider readiness is diagnostic-only (WED-445)

The RSVP WhatsApp adapter reads the existing process-secret abstraction only to
report whether required Cloud API configuration is present. Its startup record
contains booleans and allowlist count, never credentials, secret paths, phone
numbers, account identifiers or message data. A live provider implementation,
HTTP webhook, storage and route are intentionally absent. The only defined
send seam requires both false-by-default flags, exact workspace allowlisting,
complete configuration and bounded approved-template inputs before a fake
provider can be invoked in tests. This is not authorisation to enable traffic.

The initial operational schema is similarly non-authoritative. Binding, receipt
and outbox rows are fully account/plan/workspace/invitation/person/event scoped;
the sole delivery-required phone field is encrypted and every provider/message
identifier is one-way hashed. It contains neither a response payload nor a
guest-status field. The expiry and deletion fields deliberately await the
separate privacy/legal retention decision before a writer or cleanup worker is
introduced.

Retention is a separate false-by-default configuration gate. A future writer
may proceed only after the privacy/legal owner supplies a bounded whole-day
`OMNYID_WEDDING_RSVP_WHATSAPP_RETENTION_DAYS` value; it cannot derive a period
from provider credentials or an account default. Startup logs report only
whether that policy is configured.

## 2026-12-09 — WhatsApp uses the existing canonical RSVP writer (WED-445)

The canonical RSVP writer owns concurrency, invitation authority, configured
answer validation, revisions, AFP response append and impact receipt. Its
internal-only `Whatsapp` source carries only a scoped binding reference and a
one-way provider-message fingerprint; WhatsApp source requests are restricted
to attendance, and may not carry answers, contact details or encrypted private
envelopes. The variant has no public command or route: a later repository may
construct it only after it has verified an active, consented, retention-gated
binding. This preserves the single AFP RSVP authority and keeps existing web
and manual payloads byte-shape compatible unless the source is WhatsApp.

## 2026-12-10 — Wedding Day Binder controls use a browser-safe download enhancement (WED-449)

The two reviewed Binder PDFs remain fixed, same-origin static assets. Their
ordinary anchors and `download` filenames remain the non-JavaScript baseline.
On a normal click, `binder.js` fetches the same-origin PDF, creates an
object URL and clicks a temporary named download anchor; an interrupted fetch
falls back to the ordinary link. This avoids depending on the host's Caddy
route composition, where otherwise-valid response-header variants either
disappeared during adaptation or interfered with file serving. The Wedding
page references a cache-busted version of that small script so a CDN-cached
prior script cannot mask the repair. The large PDFs remain server-managed
assets outside Git; any static release must preserve and checksum-verify them
before promotion.

## 2026-12-11 — Public Wedding demo is a static preview, not an account (WED-451)

`/wedding/userdemo/` is deliberately a self-contained static Wedding template
preview, not a new user, shared plan or anonymous workspace. This fulfils the
no-login demonstration use case without introducing a public capability, a
customer-data projection, a session, storage, an API request or a separate
authority. Its illustrative names, dates, counts and figures are fictional;
the only interactive controls switch local, read-only sections. It is
`noindex, nofollow`, uses only same-origin assets, and its only onward link is
the public Wedding home where a visitor can begin their own plan.

The authenticated Photo Wall fixture remains a separate reserved test account.
It is neither referenced nor reachable through this route. This boundary means
the public preview can be deployed as a narrow static-directory addition with
no homeserver, migration, authentication, Caddy-route or sharing change.

## 2026-12-11 — Invitation-site URL and RSVP-response URL are deliberately separate (WED-452)

The RSVP workspace is the couple-owned creation surface: it offers three
invitation-site starters and publishes the public event website. That public
URL never conveys a guest capability. A guest updates their RSVP only through
the separate, revocable household-specific protected link created in the RSVP
publishing panel; its secret remains in the URL fragment. Guest view remains a
manual status-management surface, not a site builder.

The public `/wedding/userdemo/` remains static and fictional, but now uses the
same Wedding logo asset as the public home and demonstrates a clearly labelled
fictional Notice of Intended Marriage decision. It creates no public plan,
guest access or legal advice.

## 2026-12-11 — Isolated Oracle build contexts include compile-time installer sources (WED-452)

`dashboard_routes.rs` embeds the private-install scripts with `include_str!`.
The Oracle runtime staging contract therefore includes both installer files as
required build inputs, alongside the previously added Dockerfile test fixtures.
This prevents a candidate build from silently relying on the live source tree;
it has no runtime behaviour or credential effect.

## 2026-12-12 — Wedding co-ownership is never general-account sharing (WED-453)

An active Wedding co-owner may access only a Wedding-specific projection. The
generic dashboard-message loader and all generic account exports deliberately
exclude partner Wedding messages: sharing a Wedding plan must not make another
person's records appear in the normal dashboard, a generic search context, or
an account-data export. Dedicated, exact-plan routes remain the only acceptable
future place to expose shared vendor, quote, or document records.

Partner invitation capabilities are retained only in the recipient browser
session while it completes sign-in or email verification. The capability is
cleared after acceptance or a reported rejection, and invalid, expired, or
wrong-recipient links surface their server-safe error. The raw private URL is
shown to the inviter after every creation with an explicit copy control; it is
never recoverable from invitation history after that browser session.

## 2026-12-13 — Seating icon catalog remains visual-only until schema expansion (WED-457)

The seating-canvas icon library is packaged as public visual assets, but the
persisted palette is limited to table and floor-feature identifiers that the
existing AFP and server validation already accept. Contextual controls reveal
suggested supported items first and allow users to browse the rest of that
supported set. Catalog-only icons are not persisted or surfaced as addable
items until their data contract, validation, 2D renderer and 3D renderer are
introduced together. This avoids creating plans which a current server cannot
save or reload.

## 2026-12-14 — Seating identity, household allocation and audience outputs (WED-458)

Room objects render by stable id and pointer capture belongs to the persistent
viewport. One gesture records one undo; cancellation and unmount remove listeners.
Households reserve seats as groups when all members fit without violating hard
rules or preserved placements. Failure remains visible; preferences never override
keep-apart, accessibility or capacity. RSVP visibility is distinct from automatic
eligibility: declined and awaiting guests remain visible without being auto-seated.
Pending inclusion is explicit. Seat preservation uses the existing optional AFP
preservePlacement field, so this change requires no migration.

Print packs are explicit saved-revision snapshots, regenerated after changes.
Venue output excludes guest names; caterer output adds names and meal choices;
relationship rules and free-text sensitive notes are excluded throughout. A quote
is not a booking: default room context requires explicit booked status and labelled
venue/room evidence. PDF previews remain ephemeral browser URLs, never ledger data.


# 2026-12-14: Seating publication is a restricted projection of the saved private plan

The couple explicitly publishes an expiring name-query link. Publication settings
hold aliases and optional meal display, while table/chair positions are projected
from the latest canonical saved seating revision. Anonymous requests never expose
the guest directory, relationship reasons or dietary/access notes. Tablemates are
opt-in first names. Publication uses the existing owner/co-owner scope, optimistic
revision checking and server-side revocation/expiry; seating editors/viewers cannot
publish. The additive publication table is operational state, not a second seating
ledger.

Guest document/AI imports prepare editable rows only. The existing guest boundary
writer remains authoritative. Explicit household and plus-one fields are reviewed,
duplicates start unselected, separately listed partners are not recreated as
companions, and imports give distinct people independent identities. The existing
funded inference policy governs optional model extraction, with no send or save tool.

Furniture geometry uses metre dimensions plus a room or uploaded-image scale.
Persisted table locks and individual placement preservation have separate purposes.
Local browser recovery and private backups do not publish an unfinished shared plan.
Downloaded vendor packs are deliberate snapshots with private relationship rules
excluded; guests' public lookup follows saved revisions automatically.

## 2026-12-14: Gift registry extends the invitation

WED-459 stores gift wording and provider links as one existing invitation text block. No second registry database, payment custody or publication path is introduced. Explicit revisioned draft saves preserve other sections; RSVP retains publication authority. Phase 2 gift tracking and analytics remain outside the research's Phase 1 validation gate.

## 2026-12-14: RSVP previews share the public renderer

WED-460 extends The Letter, The Issue and The Ticket instead of introducing new templates or a second RSVP system. The supplied competitor gap analysis is context, not a mandate to replace household capability links or build its entire feature list. The microwedding research informs a read-only phone/desktop preview and an explicit separate starter-selection action. Current draft previews include gift notes and all supported sections.

The public DOM renderer is extracted to wedding/assets/js/invitation-render-core.js and shared with a Shadow DOM preview. The same stylesheet is scoped to the preview host; width units follow its container. No iframe policy relaxation, HTML interpolation, publish request or guest response occurs while previewing. Starter replacement now always confirms that custom sections, including gift notes, will be replaced.

Live inspection found /wedding/invite/renderer.js returned text/html because the existing invitation route rewrites every path to its shell. Scripts/styles now load from the established /wedding/assets/ paths; Caddy remains unchanged. Public rendering was tested under the existing CSP and real deployed assets, with fictional responses intercepted only inside the verification browser.


## 2026-12-14: Partner content is configuration, never couple-data access

WED-462 keeps sponsored creative, UTC click receipts and branded entry profiles in
small additive operational tables. Comparisons keep their existing rankings. Public
projections omit admin notes; explicit external-visit confirmation does not transmit
couple names, dates or research text. Click receipts have no account identifiers.
Portal links carry public branding only. Authenticated explicit binding persists
per account and never creates vendor membership in a couple's plan. Existing
owner/co-owner/contributor checks remain authoritative; dedicated feature endpoints
also respect the portal's enabled sections. Experimental sections require both
section inclusion and the experimental switch. All initial content is absent until
an operator creates and activates it. Both named admins already pass the existing
production allowlist; no new email-based client authority is introduced.

## 2026-12-14: Diary details and wedding coverage reuse existing authorities

WED-464 saves allowlisted diary detail keys and readable equivalents through the
existing private diary AFP path. Custom SVG stickers are presentation, never the
sole persisted meaning. Period notes are opt-in observations without medical or
fertility inference. Local data remains account-scoped.

Wedding-date colours use empirical percentile bands from the supplied 2025 CSV,
not a normal-distribution fit or demand forecast. Future dates match month, weekday
and ordinal occurrence; an absent fifth occurrence uses the last matching source
weekday and is labelled. 22 November 2025 is the fourth Saturday.

Decision coverage reuses the vendor checklist vocabulary and scoped applicability/
custom-decision AFP. Stable category IDs avoid duplicate custom cards, and generated
category cards take precedence. Exclusion matches explicit category/causal metadata,
never fuzzy title guesses; restoration preserves independent exclusions and all
commitments. Onboarding and existing primary card actions remain the interaction
authorities. Advanced inference remains outside this bounded extension.


## 2026-12-15: Package-specific venue ranges use existing evidence attributes

WED-467 stores versioned JSON text in existing seasonal_price_list, preserving authoritative
prices and avoiding a schema/forked pricing system. Public package conditions anchor
low-confidence date/guest ranges; no quote or availability is fabricated. Package models
exclude an assumed hire add-on. Ranking consumes midpoint utility; current context
reprojects only the saved shortlist. Structured scoped quote terms can suggest known
decision topics, but explicit acceptance remains necessary. Research and exact release
evidence: Documents/verification/WED-467-release.json.


## WED-468 — consent, external reviews and bounded decision evidence (2026-12-15)

Decision AI review accepts only explicitly selected, previewed, same-plan searchable excerpts. The existing funded inference budget and authenticated rate limit apply. Model output is restricted to supplied source/topic IDs and fixed check kinds; existing coverage review and explicit Include remain the only write path. No backend document/account lookup or automatic decision creation is introduced. Pricing source URLs remain internal provenance, without a comparison-card source link or brand label.

Vendor booking permissions reuse verified claimed-vendor membership roles and existing account-linked booked assistant sessions. A vendor-generated link may read the private form, but only the linked couple account may grant consent. Independent unchecked permissions, versioned consent receipts, optimistic revisions and revocation protect testimonial exports. Promotional quotes never affect independent OmnyID review aggregates or moderation. Enquiry permission is insufficient to publish/export; Publish permission is required.

Private feedback is optional. Google links are identical across ratings and do not depend on private-survey completion or publicity consent. Fixed invitation/reply templates offer no incentives. Requests require vendor enablement and client opt-in, write one deterministic conversation message, and expose transport failures without automatic duplicate retries. Public Google links appear directly in invitations when configured.

Google Business Profile monitoring/posting requires separate approved API access and OAuth authorisation. No connection exists in this source lineage; vendor-entered notes are labelled manual and never represented as imported reviews. External testimonial publishing is manual and restricted by current client permissions; already published copies require vendor removal after withdrawal.


## WED-469 — publication, entry flows and celebrant profile extensions

Celebrant services and specialisms are plain-text selections in the existing service_details/published_service_details contract, with existing ownership and approval checks. Public vendor pages now use licensed live owner photos and honour the same publication visibility as image delivery. Every newly encoded photo variant is bounded below 1,000,000 bytes by reducing dimensions as needed; source metadata is discarded by re-encoding. Existing photo capacity permits a profile image plus six gallery images without a new storage system.

Guest access closes the existing sign-in gate over the existing guest workspace; it creates no alternate account or persistence contract. The seating canvas is enabled by default with its explicit operational kill switch retained. The Today partner invitation entry is visible independently of the old overview; other helper roles remain private drafts and are labelled accordingly. Pricing-source branding is removed from public presentation while internal source evidence stays intact.

Feature guides use actual demo-account screens, including an isolated staging celebrant account. They distinguish active partner sharing, limited seating sharing, unavailable general helper roles, and externally gated vendor billing/Google/WhatsApp capabilities. WhatsApp copy stays in a non-public drafts directory. No demo credential or private invitation link is included in published assets. Publication reconciles article metadata, catalogue, index and sitemap together.

## WED-471 — on-device private RSVP answers

The couple's existing RSVP operations panel opens encrypted AFP responses in a contextual section. It selects the latest response in the exact plan/workspace/event and verifies the authenticated envelope's capability, invitation, person and event IDs before displaying answers. Retained key versions are searched only within that workspace. Plaintext is never written back, included automatically in a vendor export, or sent to a provider; closing, hiding the tab, changing account or changing scope clears it. Recovery uses the existing encrypted key backup. Browser verification includes tampering, wrong workspace/invitation, missing keys and recovery, plus a real demo guest-to-couple round trip.

One CDN asset URL returned a stale HTML fallback to browser module requests despite the correct origin file. The frontend was rolled back while diagnosing, then rebuilt with explicit no-store private RSVP fetches, producing a new module filename. No Caddy or database rollback was needed. Any future rollback to the pre-WED-471 backend must first unpublish recipient-only projections and disable public RSVP, as documented above.
