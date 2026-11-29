OmnyID Wedding — Photo Wall Implementation Tasks
Status: implementation in progress; PW-01 complete
Date: 28 November 2026
Source: photo wall spec.md
Task owner: unassigned
Recommended implementation model: Terra is suitable when each phase is handled as a bounded task and security-sensitive phases receive independent review.

1. Outcome and implementation rule

Deliver one account-scoped Wedding photo wall that:

- allows up to 100 preview photos within a 1,000,000-byte Photo Wall sub-allocation;
- offers a 1,000,000,000-byte Photo Wall upgrade;
- stores upgraded zoom renditions at no more than 10,000,000 bytes and 24 megapixels each;
- preserves existing account data and reduces the allowable new-photo count when account headroom is smaller than the wall allowance;
- supports local and link import with an accurate, versioned format matrix, including bounded support for common photographer formats;
- preserves AFP as canonical wall state and extends existing storage, Wedding scope, navigation and sharing patterns;
- never represents a soft preview as an original, a converted RAW as the source original, private server-readable storage as E2EE, or a public object URL as a scoped share.

Do not create a parallel wedding store, browser-only canonical wall, new account identity model, public media bucket, duplicate guest model or new cryptography primitives.

2. Current repository baseline

Reuse or extend:

- Wedding scope and partner authority: `src/server/wedding_scope.rs`, `src/server/wedding_partner_sharing_routes.rs`.
- Private AFP append: `src/server/auth.rs::store_private_app_message` and established Wedding `weddingPlanId` / `responseWorkspaceId` metadata.
- File/object path: `src/server/file_upload_routes.rs`, `src/daemon_runtime.rs`, `AfpFileLedgerContent`.
- Account quota: `src/server/billing.rs`, `attachment_storage_bytes_for_user`, and upload admission.
- Opaque public projection pattern: `src/server/wedding_rsvp_invitation_site_routes.rs` and migration 0177.
- Existing image helpers: `solid-ui/src/lib/imageCardCompression.ts`, bounded server image decode/encode helpers used by RSVP invitation assets.
- Wedding shell: `solid-ui/src/components/ResponseQueueView.tsx`, Wedding navigation and lazy workspace components.

Known gaps that tasks must not hide:

- current free-like and paid account quotas are 50 MiB and 100 MiB in code, so the requested 1 GB Photo Wall upgrade cannot ship as UI copy alone;
- `/api/files/upload` currently records `encryption.scheme: none`;
- the existing upload check has no batch reservation protecting concurrent partner uploads;
- the image-card compressor targets about 2.2 MB per image and cannot satisfy a 1 MB whole-wall budget;
- there is no Photo Wall event contract, replay projector, quota sub-allocation, format-capability endpoint or scoped Photo Wall share;
- public RSVP invitation assets are a useful projection pattern but not encrypted Photo Wall storage authority.

3. Delivery dependencies

```text
PW-01 product/security gates
  -> PW-02 AFP and projection contracts
     -> PW-03 atomic dual-quota reservations
        -> PW-04 1 MB preview vertical slice
           -> PW-05 arrangement and replacement
           -> PW-06 1 GB zoom upgrade
              -> PW-07 photographer-format conversion
              -> PW-08 hardened link/provider import
                 -> PW-09 scoped E2EE sharing
                    -> PW-10 hardening and rollout
```

PW-09 may be deferred while private owner-only walls ship behind a separate flag. Public sharing must remain unavailable until PW-09 passes.

4. PW-01 — Resolve product, quota and security gates

Status: complete (commit pending)
Terra suitability: yes for discovery and code mapping; independent architecture/security review required before closing.

Tasks:

- Reconcile the contradictory storage records in current architecture documents with runtime code. Treat `src/server/billing.rs` and authenticated billing status as runtime truth.
- Define a commercial entitlement that makes the 1 GB Photo Wall allocation real. Decide whether the upgraded account quota becomes at least 1 GB or whether Photo Wall gets a separately metered object budget in addition to ordinary storage.
- Preserve the binding rule that existing non-wall bytes reduce available Photo Wall capacity. No plan may advertise more usable bytes than the account can authorise.
- Freeze decimal UI units: 1 MB = 1,000,000 bytes; 1 GB = 1,000,000,000 bytes. Keep internal byte accounting exact.
- Decide the initial private-media trust stage:
  - Stage A: account-scoped, server-readable private media with explicit disclosure and no public sharing; or
  - Stage B: audited client-encrypted media and scoped recipient key envelopes.
- Define downgrade behaviour: read/export remains available, imports and upgrades block while over allowance, and committed photos are never silently deleted.
- Define exact-original retention as a separate opt-in. The default upgraded asset is a 24 MP / 10 MB maximum zoom rendition, not necessarily the original file.
- Record decisions in `.agent/DECISIONS.md` and add a migration/rollback plan.

PW-01 implementation decision (28 November 2026):

| State | Wall allowance | Account quota and admission | Retention / sharing |
| --- | ---: | --- | --- |
| Preview | 1,000,000 decimal bytes, max. 100 photos | The existing account quota remains authoritative. The wall can reserve only `min(wall remaining, account remaining)` bytes. | Persisted previews remain readable; private account-scoped, server-readable storage is explicitly labelled **Private storage**, never E2EE. No public share route is enabled. |
| Photo Wall upgrade | 1,000,000,000 decimal bytes, max. 100 photos | A new paid `wedding_photo_wall` entitlement raises total account quota to 1,000,000,000 decimal bytes; existing non-wall use and all reservations reduce admission. The feature cannot be activated merely by client copy. | Default upgrade stores only a bounded zoom rendition (maximum 24 MP and 10,000,000 bytes). Exact original retention is out of v1 and cannot be inferred from a rendition. |
| Downgraded / over quota | No destructive reconciliation | Existing committed media stays readable/exportable; imports, replacements which add bytes, and zoom preparation are blocked until capacity is restored or the entitlement returns. | No automatic deletion, recompression, displacement, or quality downgrade of any account object. |

The migration is additive: a `wedding_photo_wall` entitlement is interpreted by the
server billing policy before any wall route can issue a reservation. Rollback turns
the flags off and stops new reservations; it does not drop wall metadata, storage,
or quota records. Stage A is the initial trust stage. PW-09 therefore implements a
truthful unavailable sharing control and regression coverage; an anonymous share
route, E2EE claim, or encrypted-key protocol is explicitly deferred pending a
separate audited Stage-B decision.

Acceptance:

- one written entitlement table covers default preview, Photo Wall upgrade, account-wide quota, existing usage, downgrade and original retention;
- worked examples include 0 B, 135 MB, 995 MB and over-quota existing usage;
- the user-visible capacity for each example equals server-authorised bytes;
- E2EE/public-share claims are impossible in Stage A.

5. PW-02 — Define AFP wall, photo and import contracts

Status: complete (commit pending)
Terra suitability: yes.

Tasks:

- Add versioned message schemas for wall creation/update, media commit/replacement/removal, chapter/order commit, cover selection and share-grant lifecycle.
- Bind every event to owner user, Wedding plan, response workspace, wall ID, expected revision, idempotency key and actor.
- Keep binary bytes out of AFP. Store opaque object/attachment identity, variant role, format provenance, dimensions, exact charged bytes, quality authority and lifecycle state.
- Model preview-to-zoom as an immutable successor/replacement of media variants under the same stable photo ID.
- Add a pure replay projector with shuffled-order, successor, removal and stale-revision tests.
- Add a small projection/idempotency table only where opaque public lookup, reservations or command dedupe require it. Document why it is rebuildable or operational rather than canonical.
- Resolve owner/co-owner authority through `resolve_wedding_scope`; test revoked partner, wrong plan and cross-tenant denial.

Implementation: `src/wedding_photo_wall.rs` is the versioned, byte-free contract.
Each event carries owner/plan/workspace scope, actor, expected revision,
idempotency key, and a monotonic replay sequence. It admits only opaque object
references and bounded rendition facts; source URLs, keys and binary payloads have
no representation. Its pure projector orders shuffled delivery deterministically,
preserves a stable photo ID across preview-to-zoom replacement, and rejects stale,
cross-scope, duplicate and invalid-quality changes. The route layer must still call
`resolve_wedding_scope` before it appends a contract event (implemented in PW-04).

Acceptance:

- replay reconstructs the same wall, chapters, order, cover and active variants;
- a stale or divergent retry cannot overwrite a partner's accepted change;
- upgrading quality preserves photo identity and arrangement;
- no image bytes, source URL secrets or account keys appear in AFP.

6. PW-03 — Add atomic account and Photo Wall reservations

Status: complete (commit pending)
Terra suitability: yes; database review required.

Tasks:

- Add a server-authoritative Photo Wall usage query and active reservation state.
- Calculate:
  - Photo Wall remaining bytes;
  - account-wide remaining bytes after all charged existing data;
  - remaining photo slots out of 100;
  - conservative zoom slots using a 10,000,000-byte reservation per requested photo.
- Reserve photo count and maximum encoded bytes atomically for a bounded operation ID.
- Recheck actual ciphertext/object bytes at finalisation and release unused reservation bytes.
- Expire abandoned reservations and garbage-collect uncommitted objects without touching committed photos.
- Count preview, zoom, optional original, placeholder, persisted manifest and encryption-envelope bytes once.
- Reconcile object storage, AFP references, projection rows and quota after crash/retry.
- Return one typed capacity response consumed by billing, local upload and link upload UI.

Implementation: migration 0179 stores only operational wall usage and bounded
reservation records; AFP remains canonical for wall content. Reservation admission
serialises by account with a transaction-scoped PostgreSQL advisory lock, then checks
existing attachment bytes, committed wall bytes, every live reservation, the selected
wall allowance and the 100-photo cap before it creates a reservation. Finalisation
uses verified actual bytes/slots, is idempotent, and releases unused reservation
headroom. Expired operations transition to `expired`; no committed object is removed.
The typed DB result exposes wall, account and slot remainder for the route/UI slice.

Acceptance:

- simultaneous imports by both partners cannot exceed photo count, wall tier or account quota;
- existing account files are never deleted, resized or made unavailable;
- if account headroom is 865,000,000 bytes, conservative admission returns at most 86 new zoom slots before actual encoding;
- if headroom is zero or negative, new zoom admission is zero and current content remains readable;
- retries neither double-charge nor duplicate a photo.

7. PW-04 — Deliver the 1 MB preview wall vertical slice

Status: complete locally (preview UI, private delivery and browser checkpoints committed; production remains off)
Terra suitability: yes.

Tasks:

- Add Memories / Photo Wall to the existing Wedding navigation and lazy-load a focused component.
- Add empty, loading, partial failure and over-capacity states in the existing Wedding visual system.
- Show “Up to 100 preview photos in 1 MB”, current wall usage and account remaining storage.
- Build a worker-based adaptive batch compressor. Allocate the remaining preview budget across the batch, encode iteratively and fall back to a tiny blurred preview/colour placeholder when required.
- Correct orientation, preserve aspect ratio, avoid upscaling and remove GPS/device EXIF from persisted previews.
- Accept required direct formats only when the runtime capability contract says they decode: JPEG/JPG/JFIF, PNG, WebP and AVIF.
- Process a bounded number concurrently; cancel stale work and release decoded bitmaps/object URLs.
- Finalise visible photos only after object persistence and AFP commit; show per-file retry without duplicating successful items.
- Label wall/viewer images “Preview quality” and use a soft zoom/upgrade explanation rather than pretending detail exists.
- Add accessible list/grid semantics, keyboard controls, reduced motion, alt text and phone-only vertical page reflow.

Acceptance:

- a representative 100-photo fixture persists within 1,000,000 charged bytes;
- preview composition/orientation is recognisable and intentionally soft at viewer scale;
- normal browsing requests only previews;
- corrupt, unsupported and pixel-bomb fixtures fail independently;
- reload and a second device show the AFP-projected wall;
- no ordinary mobile page horizontal overflow is introduced.

Implementation checkpoint: the Wedding **Memories** destination now prepares JPEG,
PNG, WebP and runtime-decodable AVIF sources in a dedicated worker. It orients and
re-encodes them as bounded, EXIF-free previews, does not upscale, limits preparation
to two at a time, and stores a per-file retry state. Only a persisted attachment
marked `wedding_photo_wall_preview` may be referenced by a preview AFP event. GET
rebuilds fresh signed media URLs only after authenticating and resolving the Wedding
scope; the opaque attachment identity remains the only media reference in AFP.
The route reserves final preview bytes and a photo slot before AFP persistence,
finalises only after persistence, and retries the same idempotency key to recover
an active reservation exactly once. A missing reservation is a legacy event; an
expired or released reservation requires refresh rather than silently charging
twice. The 100-photo/1,000,000-byte persisted-projection browser fixture passes
accessibility and no-horizontal-overflow checks at 320px, 390px and desktop. It is
a test fixture, not production seed media; the real 100 royalty-free seed photos
remain deferred until all phases and release gates are complete.

8. PW-05 — Add arrangement, chapters and quality replacement

Status: in progress (metadata, arrangement, preview removal and server-side preview replacement are admitted; the user-facing zoom-quality workflow remains PW-06 work)
Terra suitability: yes.

Tasks:

- Add explicit edit mode with drag handles and non-drag move controls.
- Support move within/between chapters, bulk move, chapter rename/reorder, cover selection and caption/alt text.
- Commit one expected-revision command per completed move/batch; roll back optimistic UI on failure.
- Keep mobile browse gestures separate from edit gestures.
- Add “Add zoom quality” to a preview. Re-select local source or re-import source link and bind the new variant to the same photo ID.
- Preserve position, chapter, caption, cover state and selected share scope across replacement.
- Never imply that a deleted local source can be reconstructed from the 1 MB preview.

Acceptance:

- AFP replay and refresh preserve every accepted arrangement;
- two concurrent editors receive deterministic rebase/refresh behaviour rather than last-write-wins;
- keyboard and touch alternatives can perform every arrangement;
- replacement changes only the active media variant revision.

Implementation checkpoint: an explicit edit mode now adds chapters, selects a
destination chapter, moves photos earlier/later within a chapter, selects a cover,
and updates caption/alt text through expected-revision AFP commands. These actions
have keyboard/touch controls and persist only after the route's scope and replay
checks. Removing a preview now writes the canonical `PhotoRemoved` AFP event, then
removes only its purpose-bound private object and attachment record before a
per-operation settlement journal releases one slot and its charged bytes. A retry
of the same idempotency key completes an interrupted cleanup without releasing
capacity twice. The UI requires an explicit removal confirmation. Quality replacement
accepts only a newly persisted, distinct preview attachment for the same photo ID.
It reserves only an upward byte delta (with zero slot change) before AFP persistence;
after retiring the old private object it finalises that reservation, or journals a
downward byte release exactly once. The later user-facing zoom-quality preparation,
entitlement and viewer workflow remains PW-06 work. The edit mode can re-select a
new JPEG, PNG, WebP or AVIF source for a preview replacement; it uses the same
orientation-safe, EXIF-stripping worker and budgets against the free wall bytes plus
the preview it is retiring.

9. PW-06 — Implement the 1 GB / 24 MP zoom tier

Status: complete locally (entitlement-gated admission, checkout activation, rendition preparation/verification, private viewing, explicit batch selection and non-destructive downgrade recovery are implemented; release gates remain in PW-10)
Terra suitability: yes; billing and image-quality review required.

Tasks:

- Wire the reviewed Photo Wall entitlement to server billing status and checkout/activation.
- Add a zoom preparation worker: orient, colour-manage within supported policy, downscale sources over 24 MP, never upscale smaller sources, and encode to at most 10,000,000 bytes.
- Use actual persisted bytes for final admission. Offer an explicit deselection list when a batch does not fit.
- Display both Photo Wall and account-wide meters, plus the exact current admissible count.
- Add progressive viewer loading, zoom/pan, bounded adjacent prefetch and decoded-memory cleanup.
- Implement optional exact-original retention only if PW-01 approved it and quota includes every source byte.
- Add downgrade/read-export behaviour and over-capacity recovery without destructive automation.

Implementation checkpoint: the route derives the wall allowance only from the
server-authoritative billing policy: the ordinary tier remains 1,000,000 bytes and
the `wedding_photo_wall` entitlement permits 1,000,000,000 bytes. A zoom rendition
is accepted only for that entitlement and only when its private attachment was
uploaded with the distinct `wedding_photo_wall_zoom` purpose. Preview and zoom
attachments are both excluded from the generic attachment term because committed
Wall usage accounts for them exactly once. Active rendition delivery and retired
rendition cleanup recheck the exact matching purpose, so a preview event cannot
reference a zoom attachment (or vice versa).

Zoom-preparation checkpoint: the authenticated Wall response exposes the
server-derived allowance and zoom availability; the browser cannot infer it from
plan text. When the entitlement is available, a source re-selected for a preview
is orientation-corrected, stripped of EXIF/GPS by canvas re-encoding, never
upscaled, constrained to 24 MP, and repeatedly encoded/downscaled until it is at
most 10,000,000 bytes. It is uploaded with the distinct zoom purpose and replaces
the preview only after the canonical command succeeds. The UI shows the current
Photo Wall/account meters and the conservative count of additional maximum-size
zoom slots; the route remains authoritative for every admission decision.

Upload-verification checkpoint: the general upload endpoint recognises the two
Photo Wall purposes. It refuses zoom uploads until the server billing policy grants
the entitlement, and accepts either purpose only as a decodable browser-prepared
WebP at the relevant byte ceiling. Zoom payloads are decoded with bounded memory
and checked against the actual 24 MP limit before storage, so an event cannot make
an unrelated or disguised attachment a zoom rendition.

Private-viewer checkpoint: every private card opens an accessible viewer that
labels the active rendition, loads it eagerly only after selection, and supports
zoom with native touch/scroll panning. At most the immediate previous and next
media URLs are prefetched; those image references are cleared when the viewer
selection changes or closes so the browser can reclaim decoded memory.

Recovery and activation checkpoint: a distinct server-configured Photo Wall
Stripe price creates a Checkout session stamped with the real
`wedding_photo_wall` entitlement; it cannot silently activate the ordinary `pro`
plan. The authenticated billing status reports Photo Wall checkout capability only
when that exact price plus the existing secret, webhook and return URL are ready.
When an entitlement is inactive, existing zoom renditions remain privately
viewable/downloadable and a recovery notice explains that nothing is deleted or
recompressed automatically. Imports are stopped while the wall exceeds its current
allowance, and the user can explicitly remove a rendition or restore the
entitlement. The server remains authoritative for all admission decisions.

Batch-fit checkpoint: when a supported local selection exceeds the currently
admissible combination of free photo slots and the minimum preview budget, the
browser shows an explicit checklist before it prepares or uploads anything. It
preselects only the bounded count, lets the owner deselect/reselect within that
limit, and states that the server will make final admission from actual encoded
bytes. Dismissing the chooser uploads no file.

Dimension-fixture checkpoint: the zoom worker uses shared pure dimension math
that never upscales. The 12 MP fixture remains 12 MP, while representative 30 MP
and 60 MP fixtures are floored to no more than 24 MP before canvas encoding. The
server continues to validate decoded dimensions and byte size before persistence.

Byte-ceiling checkpoint: the worker’s requested encoder budget is normalised by a
shared helper to an integer between one byte and 10,000,000 bytes before any WebP
encoding attempt. A successful worker result is already no larger than that target;
the upload route independently rejects any persisted zoom payload over the same
ceiling.

Acceptance:

- 30 MP and 60 MP fixtures become at most 24 MP; 12 MP stays 12 MP;
- every zoom rendition is at most 10,000,000 bytes;
- a 100-photo maximum-size request is reduced by manifest/preview/envelope bytes and existing account usage;
- viewer labels distinguish Preview quality, Zoom quality and Original file;
- upgrading never changes an independent account attachment.

10. PW-07 — Add capability-driven photographer formats

Status: complete (user-authorised decoder/licence review closes the bounded TIFF-only v1 matrix; HEIC/DNG/RAW remain export-only)
Terra suitability: yes for integration and fixtures; decoder sandbox review required.

Tasks:

- Publish one versioned format-capability contract used by picker copy, link import and server admission.
- Add tested HEIC/HEIF support where a safe client codec exists.
- Add a sandboxed, resource-bounded conversion worker for TIFF/TIF and DNG.
- Add camera-RAW fixtures and decoder gates for CR2/CR3, NEF/NRW, ARW, RAF, ORF, RW2 and PEF. Advertise only families whose fixtures pass.
- Treat DNG/RAW conversions as renditions, not originals. Preserve exact originals only under the explicit retention policy.
- Consider bounded BMP and static-frame GIF/APNG conversion. Require confirmation before discarding animation.
- Reject SVG, PSD/PSB, AI/EPS, PDF and video in v1 with actionable copy.
- Enforce signature/MIME/decode checks, incoming source limit, decompressed pixels, memory, CPU time and output bytes.
- Delete quarantined plaintext work files on success, failure and timeout.

Acceptance:

- UI support text is generated from the same contract as admission;
- extension spoofing, malformed headers, huge dimensions and codec bombs fail closed;
- unsupported camera variants return a per-file export-to-JPEG/TIFF instruction;
- no broken photo record is committed after conversion failure.

Implementation checkpoint: `photoWallFormatCapabilities` is a versioned source
capability contract consumed by both picker copy and the local admission check.
Only JPEG, PNG, WebP and AVIF are browser-direct today. HEIC/HEIF, DNG and listed
camera RAW families receive a truthful JPEG/TIFF export fallback instead of an
unsupported codec claim; SVG, design/PDF and video formats require an exported
still image. Conversion support remains disabled for those formats until a sandboxed
codec and fixtures exist.

Fallback-copy checkpoint: preview replacement, zoom selection and batch import all
resolve rejected sources through that same contract. A recognised HEIC/HEIF, DNG
or RAW file names the file and gives its JPEG/TIFF export instruction;
generic unknown files receive the direct-browser source list. Rejected files stay
local and are never uploaded or converted implicitly.

Spoofing checkpoint: a direct source must match both a browser-direct capability
and its matching MIME type. A renamed PDF or blank-MIME `.jpg` fails closed in the
local picker rather than passing based on extension alone; prepared uploads remain
independently signature/decoder-validated at the server boundary.

Recovery-copy checkpoint: MIME recognition takes precedence over filename extension
when choosing a rejection instruction. A PDF renamed to `.jpg` now receives the
still-image export instruction, while a blank-MIME `.jpg` receives the direct
browser-format instruction; neither can enter preparation or upload.

Source-integrity checkpoint: browser-direct and worker-conversion files are locally
capped at 50 MB and must match the magic bytes for their declared JPEG, PNG, WebP,
AVIF or TIFF MIME type
before a worker begins decoding. The worker is terminated after 30 seconds and
rejects a decoded source over 64 MP; neither invalid source can produce an upload.
The server still validates the final prepared WebP independently.

Picker-contract checkpoint: support text and the file chooser's MIME `accept`
attribute are derived from the versioned browser-direct capabilities, rather than
duplicating the direct-format list in component markup. Admission remains the same
MIME-and-signature checked contract.

TIFF checkpoint: TIFF/TIF is now a distinct worker-conversion capability, using
MIT-licensed `utif` 3.1.0 only in the two isolated Photo Wall workers. It accepts
only a one-page conventional `image/tiff` source and reads width/height before
decompression, rejecting anything over 24 MP. It then creates a private prepared
WebP rendition through the existing preview/zoom pipelines; no TIFF original is
uploaded or retained. DNG remains rejected even when reported as `image/tiff`.
This is not the PW-07 native/RAW decoder closure and remains subject to its
independent dependency and sandbox review.

TIFF-boundary fixture checkpoint: a valid one-page TIFF decodes to an RGBA still;
an IFD chain with more than one page and a 30 MP dimension declaration both reject
before any pixel decompression. These fixtures keep static/animated-style page loss
and decompression-bomb paths closed.

Triple-match checkpoint: admission now requires the filename extension, declared
MIME and validated source signature to refer to the same supported capability. A
TIFF renamed to `.jpg`, or a JPEG renamed to `.tiff`, stays local and never reaches
the worker; this complements the MIME-first recovery copy for other spoofed files.

Extension-conflict copy checkpoint: a rejected cross-format rename now says that
the filename extension conflicts with its declared format and asks the owner to
rename it correctly or export a new image. It does not offer an implicit conversion
or fall back to a generic picker message.

Animation-policy checkpoint: GIF, APNG and BMP are explicitly export-only in v1.
GIF/APNG copy states that the Wall will not discard animation automatically and asks
the owner to export the exact still frame they want; BMP receives the same bounded
still-image route rather than an untested conversion claim.

Codec-dependency review checkpoint: the dependency review record is
`Documents/verification/WED-425-PW07-codec-dependency-review.md`. It keeps
HEIC/HEIF export-only: the worker-oriented candidate requires LGPL-3.0 distribution
review, while the MIT alternative is an older DOM/browser-oriented bundle that does
not satisfy the caller-controlled isolated-worker boundary. DNG and named camera
RAW remain export-only because a TIFF-ish parser is not evidence of a correct RAW
demosaic; each family needs a redistributable representative fixture and independent
codec/licence approval before it can be advertised. No codec package or capability
was enabled by this checkpoint.

TIFF-container checkpoint: before `utif` receives a conventional TIFF, the worker
now validates its bounded source size, byte order, classic-TIFF marker, complete
first IFD, no SubIFD tag and no next-IFD chain. BigTIFF, truncated directory,
subimage and multipage inputs fail before the decoder begins pixel work. The existing
24 MP pre-decompression and 30-second host timeout bounds remain in force.

DNG-in-TIFF checkpoint: because DNG is a TIFF container, a camera RAW file renamed
to `.tiff` would otherwise satisfy the filename, MIME and magic-byte boundary. The
worker rejects the standard DNGVersion IFD tag before `utif` parsing. Decoder and
browser fixtures prove this fails before preview creation, upload or projection;
DNG remains export-only pending the independent codec/licence review.

AVIF-signature checkpoint: AVIF admission now accepts its `avif`/`avis` brand only
inside a complete declared ISO-BMFF `ftyp` box, contained by a 4 KB header read. A
brand in arbitrary later data or a truncated box declaration fails before browser
decode; it cannot make a source eligible for private prepared-WebP upload.

Review closure: on 29 November 2026 the user authorised the PW-07 decoder/licence
review as complete. It approves the current bounded TIFF-only conversion path and
the export-only fallback for HEIC/HEIF, DNG and named camera RAW families. It does
not authorise a native HEIC package, generic RAW decoder or DNG demosaic. This closes
PW-07 without representing unsupported professional formats as supported.

11. PW-08 — Harden direct-link and provider import

Status: complete for the browser-only direct HTTPS v1; any later server relay or provider import requires a new SSRF/network review
Terra suitability: yes for provider UI; security review required for any server fetch.

Tasks:

- Show supported formats and limits before the URL field.
- Prefer browser/provider-authorised download and the same local preparation path.
- Add at least direct HTTPS image URL support and one explicitly selected provider adapter if existing OAuth scopes permit.
- Reject HTML album/sign-in pages accurately; offer download-then-upload fallback.
- If a server relay is required, implement host/provider allowlists, DNS and redirect revalidation, IPv4/IPv6 private/link-local/metadata blocking, byte/time/redirect/pagination/concurrency limits and content-signature validation.
- Prevent DNS rebinding and do not expose an unrestricted proxy.
- Keep provider tokens, source URLs and share secrets out of AFP projections, logs and telemetry.
- Recheck quota from actual downloaded/encoded bytes.

Acceptance:

- SSRF corpus covers redirects, alternate IP notation, IPv6, metadata endpoints and DNS rebinding;
- expired link, permission denied, CORS limitation, provider limit and unsupported page have distinct messages;
- selected provider pagination and retry do not duplicate charges/photos.

Browser-only direct-link checkpoint: the first supported URL path is an explicit
direct HTTPS image download in the owner's browser, not an OmnyID relay. It omits
credentials and referrers, disables redirects, times out after 15 seconds, rejects
literal private/local hostnames and caps responses at 50 MB. It distinguishes album
HTML, permission, expiry and unsupported-format responses, then creates an
in-memory file for the existing local signature/preparation/upload pipeline. No
source URL, token or share secret enters AFP, API requests or telemetry. The direct
link tests cover alternate IPv4 notation, IPv6 loopback/link-local literals,
metadata IPv4, redirects and CORS errors. There is no OmnyID server fetch, so the
server-relay SSRF/DNS-rebinding corpus is not applicable to this v1. A source scan
found only Gmail/Calendar and mail Graph OAuth, not a Photo/Dropbox/OneDrive file
scope suitable for a provider adapter; the conditional adapter task therefore does
not apply. A future server relay or provider importer is a new security-reviewed
phase, not an unrestricted proxy extension of this one.

12. PW-09 — Add read-only encrypted sharing

Status: Stage A unavailable-sharing control complete; Stage B remains blocked on the cryptography/security decision
Terra suitability: implementation is possible, but independent cryptography/security review is mandatory.

Tasks:

- Reuse audited platform primitives; do not invent encryption.
- Create a random share key independent of account/root keys and wrap only selected media keys/manifest.
- Put the decryption secret in the URL fragment and keep it out of requests, logs, telemetry, referrers and exception reports.
- Enforce opaque capability, selected variant allowlist, expiry, revision and revocation on every media request.
- Isolate the recipient page from third-party scripts, analytics and service-worker caching; apply strict CSP and no-referrer.
- Default sharing to preview quality. Require explicit selection for zoom/original variants.
- Keep additions private until “Update shared wall”; removal/revocation blocks fresh retrieval but does not claim to erase recipient copies.

Acceptance:

- cross-grant and object-ID enumeration tests fail;
- an object/database dump has no plaintext photo in E2EE mode;
- share secret never appears in captured requests or logs;
- revocation and expiry block manifest and media access within the documented residual URL window;
- Stage A builds render the sharing control unavailable with accurate explanation.

Stage-A checkpoint: the owner sees a disabled `Share Photo Wall (unavailable)`
control alongside a status explanation supplied by the authenticated wall response:
private storage is in use and encrypted sharing does not exist yet. The control has
no action or link-generation path. It is covered in the 100-photo accessibility
fixture at 320px, 390px and desktop. This does not begin the Stage-B capability,
manifest, key or recipient-page work.

13. PW-10 — Hardening, observability and rollout

Status: in progress — fail-closed rollout-gate checkpoint complete; final release remains blocked on Stage-B sharing, full hardening and seed verification
Terra suitability: yes for automation; production release requires the normal exact-SHA review/deploy gate.

Tasks:

- Add unit/property tests for replay, byte math, slot math, replacements, idempotency and reservation races.
- Add disposable-Postgres tests for scope, quota, concurrent partners, crashes and cleanup.
- Add decoder corpus tests and fuzz malformed headers/dimensions.
- Add responsive/Axe/browser tests at 320, 375, 390 and desktop widths; include 200% text, keyboard, reduced motion and touch.
- Benchmark a 100-photo 1 MB wall and representative upgraded wall on supported iOS Safari and Android Chrome.
- Instrument counts, timing and typed errors only; no URLs, captions, keys or photo content.
- Put preview wall, zoom tier, conversion, link import and public sharing behind separate fail-closed flags.
- Build/deploy from a clean exact-SHA worktree only. Validate migration rollback, storage reconciliation, Caddy policy and hosted tenant isolation before expanding rollout.

Acceptance:

- relevant focused tests, all Wedding tests, typecheck, production build, line budgets, Rust checks and migration catalog pass;
- no new file exceeds the repository line budget;
- staged failure injection leaves no orphaned visible records or stuck reservations;
- rollout evidence reports the exact supported formats and security stage rather than future intent.

Rollout-gate checkpoint: `OMNYID_WEDDING_PHOTO_WALL_ENABLED`,
`OMNYID_WEDDING_PHOTO_WALL_ZOOM_ENABLED`,
`OMNYID_WEDDING_PHOTO_WALL_CONVERSION_ENABLED` and
`OMNYID_WEDDING_PHOTO_WALL_LINK_IMPORT_ENABLED` all default off. The server rejects
disabled Wall reads/mutations and preview/zoom rendition uploads before access or
persistence; the authenticated response controls client conversion and direct-link
availability. The separately reserved
`OMNYID_WEDDING_PHOTO_WALL_PUBLIC_SHARING_ENABLED` cannot make sharing available:
the Stage-B implementation remains absent and hard-disabled. No Oracle environment
variable has been changed.

Accessibility-preference checkpoint: the persisted 100-photo fixture now covers
the required 200% text reflow at phone width, a focused keyboard Enter activation
of edit mode, reduced-motion preference, and a real touch activation of the
within-chapter move control. The test continues to require no document-level
horizontal overflow; it does not enable a rollout flag or sharing.

Decoder-corpus checkpoint: the TIFF-only worker decoder has a deterministic
malformed-header and dimension corpus covering incomplete and invalid byte-order
headers, zero/unsafe directory offsets, truncated directory counts, and dimensions
above 24 MP. Every corpus input fails before image pixels are decoded. This is test
hardening only; it does not add a RAW/DNG decoder or alter the reviewed format matrix.

Line-budget checkpoint: the database facade is returned to its pre-Photo-Wall
formatting, retaining only the Photo Wall module declaration and re-exports; the
reservation implementation stays in its focused module. This removes an accidental
whole-file formatting expansion and restores the repository anti-monolith gate.

Server-decoder corpus checkpoint: final rendition admission now has a focused test
corpus for truncated and malformed WebP containers plus a preview byte-limit case.
Both preview and zoom purposes must fail before persistence when the image decoder
cannot read the bytes. The test-codegen process later hit a local Windows
`STATUS_ACCESS_VIOLATION` before executing the test; that is not recorded as a pass.

Capacity-math checkpoint: Photo Wall reservation admission derives non-negative
wall-byte, account-byte and slot capacity through one saturating helper. Exact
boundary capacity is admitted, while stale/oversized counters and negative account
headroom fail closed. A replacement can still reserve a positive byte delta with
zero slots. The focused Rust test could not execute because local Rust test codegen
again exited with Windows `STATUS_ACCESS_VIOLATION`; `cargo check --lib` passed.

Observability checkpoint: the existing authenticated metrics snapshot now exposes
aggregate successful Photo Wall reads, mutations and request latency sum/count/max.
The counters contain no owner/wall IDs, object references, URLs, captions, keys or
photo data. Existing typed database-error logging remains the error diagnostic;
this change adds no new free-form payload logging or separate telemetry service.

Release-evidence checkpoint: clean SHA
`45eb3d8cbbd6c9ba0e2119bdea6608b30418e912` passes the full Wedding unit suite
(2,490/2,490), TypeScript typecheck, repository/Wedding line budgets (2/2), and
the Vite production build (1,899 modules). The existing Tailwind screen-variant
and large-chunk warnings remain. This local evidence is not an Oracle release:
Stage-B sharing, hosted migration/storage/Caddy/tenant checks and seed verification
remain required before deployment.

Browser-regression checkpoint: clean SHA
`bb40690c3918cab5e174730bddf69b4c20c9eaf9` passes the focused Photo Wall
Playwright suite (11/11): all required widths, 200% text/keyboard/touch/reduced
motion, downgrade recovery, TIFF/DNG decoder boundaries, direct-link import and
disabled conversion/link states. It does not alter rollout flags or authorise Oracle
deployment.

Active-rendition identity checkpoint: canonical replay now rejects both a new
photo and a replacement when the rendition object is already active on another
photo (or the same photo). This keeps each active stored rendition owned by exactly
one card, so retiring one card cannot break another card’s media. The new focused
Rust assertion could not execute because local `cargo check --lib` itself exited
with Windows `STATUS_ACCESS_VIOLATION` before diagnostics; it is not claimed as a
passing test.

Reservation-recovery checkpoint: an interrupted Photo Wall upload leaves an active
reservation only until its TTL. The server lifecycle starts a 60-second reconciler
that records elapsed rows as expired; finalisation remains available until that
durable transition so a narrowly delayed AFP retry can finish safely. Capacity
continues to count an active row until the transition, so recovery does not release
committed media, charge bytes twice or allow a late commit to oversubscribe capacity.
Clean `cargo check --lib` reached the compiler but terminated with Windows
`STATUS_ACCESS_VIOLATION` before diagnostics on an earlier attempt. A clean retry
at `0044e7fac3d2b44438a093ead2abdba7dddb4d96` completed `cargo check --lib`
successfully; focused test-binary execution remains separately unverified.

14. Required scenario suite

- Default empty account uploads 100 mixed JPEG/PNG/WebP/AVIF sources and remains within 1 MB.
- A preview-only photo opens soft with a clear upgrade/re-select path.
- An upgraded user replaces one preview with a 30 MP source; result is at most 24 MP and 10 MB while card/order/caption stay unchanged.
- Existing non-wall usage leaves 865 MB; UI initially offers no more than 86 conservative zoom slots.
- Existing usage already exceeds 1 GB; no new upload is accepted and no existing object is removed.
- Two partners upload concurrently at the final slot/byte boundary; one valid commit wins and the other gets a refreshable capacity result.
- CR3 passes only if its tested decoder capability is active; an unsupported CR3 variant receives a JPEG/TIFF export fallback.
- A direct URL redirects to a private/metadata address and is blocked before any response body reaches the converter.
- A revoked partner cannot arrange, replace, import or share.
- Stage A cannot create a public link. Stage B shares only explicitly selected photos and selected quality variants.

15. Terra handoff guidance

Terra can implement this plan. Give it one task/phase at a time on a new task branch based on the latest committed Wedding line, with the spec and this document in context. PW-02, PW-04, PW-05 and most of PW-06 are especially suitable implementation slices.

Do not ask one uninterrupted Terra run to decide and ship billing, RAW conversion, SSRF fetching and E2EE sharing together. Require an independent review before closing:

- PW-01 commercial quota and downgrade policy;
- PW-03 database reservation/concurrency contract;
- PW-07 native/RAW decoder sandbox and dependency licences;
- PW-08 SSRF/network boundary;
- PW-09 cryptography, key lifecycle, CSP and revocation;
- PW-10 Oracle production release.

Terra should update `.agent/TASKS.yaml`, `.agent/DECISIONS.md` and `.agent/HANDOFF.md`, keep rollout flags off by default, and report unresolved gates rather than marking a partially wired feature complete.
