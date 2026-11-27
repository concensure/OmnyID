OmnyID Wedding — Photo Wall Specification
Status: implementation specification after initial repository discovery; not yet implemented.
Date: 28 November 2026
Scope: all Wedding couples; preview-quality photo wall; optional 1 GB zoom-quality upgrade; bulk local/link imports; arrangement; scoped sharing.
1. Product outcome and binding constraints
Couples can collect up to 100 selected wedding photographs, arrange an attractive wall, browse it smoothly and share only the selected wall without exposing their account or other wedding information. A default account can use a deliberately compressed preview wall; a photo-wall storage upgrade adds zoom-quality renditions without replacing the wall's identity, order, captions or provenance.

The implementation MUST extend the existing wedding planner, media infrastructure, permissions, entitlement checks and unified ledger projections. Initial repository discovery is recorded in section 2. AFP messages remain canonical for wall state and revisions; object storage holds binary media; any relational table is a rebuildable projection/index or an idempotency/quota coordination table. Do not introduce a second wedding, guest or account store.

Binding decisions:
Area	Requirement
Entitlement	Every Wedding couple may create one preview wall. The default photo-wall sub-allocation is 1,000,000 bytes total for persisted wall images and supports at most 100 photos. A photo-wall upgrade raises that sub-allocation to 1,000,000,000 bytes (marketed as 1 GB), subject to the server's account-wide quota and existing non-wall usage. Reuse current downgrade/read/export policy; never silently delete photographs on downgrade.
Allocation	One shared allowance per wedding workspace, not per partner or device. Use decimal units in the Photo Wall UI: 1 MB = 1,000,000 bytes and 1 GB = 1,000,000,000 bytes. The current account-wide production limits in `src/server/billing.rs` are 50 MiB for free-like plans and 100 MiB for paid plans, so the 1 GB product promise requires a reviewed billing/entitlement migration before release; UI copy cannot grant it.
Accounting	All persisted wall variants, manifests and encryption envelopes count against both the photo-wall sub-allocation and the account-wide storage limit. Existing account storage is never evicted or overwritten to make room. Ledger event metadata is not a hidden media store.
Preview quality	The default tier stores only highly compressed, intentionally soft previews within the shared 1 MB wall budget. The compressor targets an average of at most 10,000 bytes for 100 images, adapting dimensions and quality per image and falling back to a tiny blurred preview/colour placeholder when required. It must still preserve useful composition and orientation. The UI labels these as “Preview quality”; opening one does not claim original or zoom quality.
Zoom quality	On the 1 GB photo-wall tier, each selected image may have one zoom rendition using at most 10,000,000 persisted bytes and at most 24 megapixels. Images over 24 MP are downscaled to at most 24 MP; smaller images are never upscaled or described as 24 MP. The exact accepted source file is retained only when the user explicitly chooses an original-retention option and it fits the same quota; otherwise the zoom rendition is the stored quality authority and the UI says so.
Upgrade later	A 1 MB preview cannot be losslessly expanded into a 24 MP image. “Upgrade later” therefore means replacing a preview's media rendition by re-selecting the local file or re-importing the source link, while preserving the photo ID, position, caption, share selection and revision history. A source may be held only in a bounded quarantined processing state and must not be silently retained after preview finalisation.
Wall quality	Normal wall browsing loads preview derivatives only. Zoom renditions load on explicit viewer action and must be bounded in decoded memory.
Imports	Bulk local selection and supported cloud/direct-image links; unsupported links receive an actionable fallback. No promise to import every cloud URL.
Arrangement	Owner-selected order and chapter/row grouping, responsive across devices.
Sharing	Explicitly selected photos and metadata only; read-only capability access; account/root keys never shared.
Architecture	Unified ledger is canonical for wall state and grants. Read models are projections. Binary files extend the existing SeaweedFS-backed attachment/media path. Current general file uploads declare `encryption.scheme: none`; E2EE sharing is blocked until an audited client-encryption/key-envelope path exists. The product must not call current storage encrypted merely because it is private and access-controlled.


The 1 GB maximum is shared with existing account data. Reserve capacity before processing. Let `available = min(photo_wall_remaining, account_quota - existing_non_wall_usage - active_reservations)`. A conservative admission count is `min(100 - current_photo_count, floor(available / 10,000,000))` until actual encoded sizes are known. If 135 MB is already used elsewhere under a 1 GB account policy, the UI must not promise 100 zoom images; it should initially offer at most 86 conservative slots and then refine the number from actual encoded sizes. If no headroom remains, keep existing data and previews readable and accept zero new zoom renditions. Never delete or compress unrelated data automatically.

One hundred 10 MB renditions equal the entire decimal 1 GB wall allocation, so any persisted preview, manifest, encryption overhead or existing wall asset reduces the real maximum. UI capacity messages must use server-returned bytes and say “up to 100”, never promise that all 100 maximum-size files will fit.

External-original streaming is NOT the default escape hatch: external links can expire, permit unwanted access, require login or lack browser access. A future externally hosted mode needs its own availability, privacy, quota and provider contract.
2. Repository discovery and reuse boundary
The initial implementation map is:

Area	Existing authority	Decision
Wedding scope	`src/server/wedding_scope.rs`, `src/server/wedding_partner_sharing_routes.rs`, and `weddingPlanId` / `responseWorkspaceId` metadata	Reuse the existing owner/co-owner scope. Photo-wall commands must resolve this scope on the server; a browser-supplied owner ID is never authority.
Wedding UI	`solid-ui/src/components/ResponseQueueView.tsx` plus the existing Wedding navigation/state modules	Add one Memories/Photo Wall destination and focused components; do not add a second template or route around the Wedding shell.
Canonical state	Private AFP messages via `store_private_app_message`, established Wedding metadata and expected-revision/idempotency patterns	Add photo-wall message kinds and a replay projector. Store media references, dimensions, status, order, captions and grants in events, never image bytes.
Private files	`src/server/file_upload_routes.rs` and SeaweedFS helpers	Extend the purpose-bound upload path or a small photo-wall route that calls the same storage primitives. Do not reuse public vendor-photo storage.
Image preparation	`solid-ui/src/lib/imageCardCompression.ts` and the bounded server image decoder/encoder used by RSVP invitation assets	Extract/reuse safe orientation, dimension and encode primitives. The image-card helper's current 2.2 MB target is not suitable for the 1 MB whole-wall tier.
Quota	`src/server/billing.rs`, `attachment_storage_bytes_for_user`, and server-side upload admission	Extend with a photo-wall sub-allocation plus atomic reservations. Existing checks are per request and do not reserve a batch, so concurrent partner uploads are a known gap.
Public projection	Opaque publication and asset patterns in `src/server/wedding_rsvp_invitation_site_routes.rs` / migration 0177	Reuse only the opaque-ID, published-projection and account-scope patterns. Do not copy its public asset table as canonical wall state or assume its image ciphertext is E2EE.
Sharing	Existing RSVP capabilities and partner invitations can inform expiry/revocation	Implement a distinct photo-wall grant because scope and recipient rights differ. No account/root key may enter a link.
Storage security	Current file ledger records `encryption.scheme: none`; SeaweedFS is private infrastructure but server-readable	Treat access-controlled storage and E2EE as different states. Private preview/zoom storage may ship only with accurate disclosure; fragment-key E2EE sharing stays gated until client encryption and scoped key envelopes pass review.

Before implementation is declared complete, confirm the current browser/device support matrix, Caddy CSP for the recipient route, exact object deletion/reference-count policy, Stripe/product mapping for the 1 GB entitlement, and whether client-side codecs can meet the format matrix below without a plaintext server conversion. Preserve ledger-write-before-projection-display semantics. If a prerequisite is absent, implement and test it explicitly; do not substitute a public bucket, browser-local source of truth or server-readable content while claiming E2EE.
3. User experience
Entry and wall layout
Add “Memories” / “Photo wall” within the existing wedding navigation. Reuse existing styling and responsive patterns. The empty state offers “Add photos” and “Import from link”, states “Up to 100 preview photos in 1 MB”, identifies the preview-quality limitation, and shows both photo-wall and account-wide usage. The upgrade action says “Get 1 GB zoom-quality storage”; it must not imply that every preview can become sharp without the source being re-selected.

Default wall: vertically stacked chapters with horizontally scrollable photo rows. Start with one row; chapter names are optional. Use consistent card height, preserve aspect ratio, and avoid cropping faces by default. Offer “Fit” versus cover crop/focal point controls if existing components support them; cropping affects derivatives only. A compact grid is an optional overview using the same order, not a separate collection.

Desktop: trackpad/horizontal scrolling and previous/next row controls. Mobile: native touch momentum and scroll snapping. This is a browsing interaction inspired by movie-title rails, not an obligation to reproduce Netflix branding or autoplay behaviour.

Tapping opens the full-screen viewer. Editing is a separate mode so swiping never accidentally moves a photograph. Viewer order follows chapter order and then photo order. Both wall and viewer must provide keyboard and button alternatives.
Full-screen viewer
Show the preview immediately. For a zoom-ready photo, fetch/decrypt or fetch through the reviewed private-media path and display the stored zoom rendition, labelled “Zoom quality”. Show “Original file” only when the exact accepted source bytes were explicitly retained. For a preview-only photo, keep the intentionally soft image and present an upgrade/re-select action; never invent detail by enlarging it or call it an original. Support next/previous, swipe, zoom/pan, close and image count. Preserve the caller's wall position on close.

No zoom/original prefetch during ordinary wall browsing. In viewer mode load the current requested rendition first; optionally prefetch one adjacent zoom rendition when memory/network policy permits. Cancel stale requests and avoid repeated fetching within a bounded viewing session. Release decoded images and object URLs as users navigate. A network error leaves the preview visible with “Zoom image unavailable — retry”, never a false quality indicator.

For formats the browser cannot display faithfully, do not claim that a converted image is the original. If explicit original retention is enabled, the retained source can be downloaded with its real type; otherwise only the generated preview/zoom rendition remains. No server conversion of private plaintext is an undocumented fallback.
Arrange photos
Owners can drag to reorder within/between chapters in edit mode, move selected photos in bulk, rename/reorder chapters, and select a cover. Mobile uses an explicit edit action and drag handle; provide “Move before/after”, “Move to chapter” and keyboard alternatives. Use stable photo IDs and existing ordering primitives, not positional identity.

Persist arrangement through one revision-checked ledger command per completed move/batch. Use an optimistic pending visual state with rollback; successful canonical state appears only after ledger commit. Conflicting partner edits must be retried/rebased or present an actionable refresh, never silently overwrite. Replaying the ledger reconstructs the same ordering and cover.
4. Bulk local import and derivatives
Flow: show supported formats and limits → select files → local validation/preview → quality/tier choice → encoded-size estimate → select items → confirm → reserve quota → prepare/upload → commit ready records → project wall.

Requirements:
- Multi-select file picker plus desktop drop zone. Start with a configurable batch limit of 100 selected files, processing only a small number concurrently. The 100-photo product cap is separate from byte quota: the UI must state the currently admissible count before upload and revise it from actual encoded bytes.
- Before either local or link import, show a concise support list, maximum incoming file size, 24 MP zoom cap, 10 MB stored-rendition cap, and the fallback: “If this format cannot be prepared here, export/download a JPEG, PNG, WebP or AVIF copy and upload that.” Never wait until the last file to disclose that its format is unsupported.
- Decode, orient and generate derivatives on the authenticated client using the existing safe image pipeline and workers where available. Bound dimensions, decoded pixel count, memory and operation duration before expensive work. Files over the safe decode ceiling may be accepted only by a reviewed sandboxed conversion worker; the browser must not attempt an unbounded decode.
- Preview tier: encode adaptively into the remaining 1 MB wall budget. Use a modern format when supported with a broadly decodable fallback strategy. Persist only the final preview plus minimal layout metadata; remove processing sources after success.
- Zoom tier: preserve the source aspect ratio, apply orientation, downscale only when needed to at most 24 MP, and encode the persisted rendition to at most 10 MB. Do not upscale smaller sources. Preserve an exact original only when the user explicitly opts in and quota admission includes its bytes.
- Apply EXIF orientation to rendered variants and remove GPS/device identifiers from preview and zoom renditions. Explicitly retained originals may still contain metadata, so disclose that before original-quality sharing or download.
- Store no unnecessary intermediate sizes. A tiny placeholder/BlurHash may be stored only when its bytes are accounted for. No upscaling.
- Derivative dimensions/quality are initial implementation parameters; visually test faces, fine text, portrait/landscape orientation and colour. Actual encoded sizes, not target estimates, drive quota.
- Local keyed/hash duplicate detection within the authorised workspace may offer reuse of existing assets. Never globally deduplicate plaintext hashes or disclose another account's content. Reuse attachment references and quota semantics where supported.
- Per-item states: selected, validating, ready-to-confirm, queued, uploading, committed, failed, cancelled. Retry failed items without duplicating successful records or charges.
- Show actual estimated total, photo-wall remaining bytes, account-wide remaining bytes, file-level errors and an explicit selection when the batch cannot fit. Name the maximum count that can be accepted without displacing existing account data. Do not silently import only an arbitrary subset.
- Navigation interruption leaves no visible broken photo entries. Support bounded retries/resume when infrastructure supports it; otherwise clearly say which items need re-selection. No persistent browser plaintext cache without an explicit existing secure mechanism.

Supported format contract

Support is capability-based, not extension-based. Validate file signatures, decoder output, dimensions and decompressed pixel bounds. The picker `accept` list is guidance only. The same rules apply to local and link imports.

Class	Formats	Initial behaviour
Direct photo formats	JPEG/JPG/JFIF, PNG, WebP and AVIF	Required for launch when the supported browser can decode them safely. Encode a preview and, on the upgraded tier, a zoom rendition. Preserve transparency only where it is useful and fits quota.
Common device formats	HEIC/HEIF	Required where a reviewed client codec is available. Otherwise use the sandboxed conversion path below or show the JPEG-export fallback; never upload successfully and then leave a broken tile.
Photographer delivery formats	TIFF/TIF and DNG	Targeted conversion support through a memory-, pixel-, time- and codec-bounded worker. DNG is treated as a RAW source, not assumed to be an ordinary TIFF.
Camera RAW	Canon CR2/CR3, Nikon NEF/NRW, Sony ARW, Fujifilm RAF, Olympus ORF, Panasonic RW2 and Pentax PEF	Best-effort ingestion only when the installed decoder is explicitly tested for that signature. Convert to an oriented preview/zoom rendition and identify that the stored rendition is not the source original. An unsupported camera variant gets a per-file export-to-JPEG/TIFF instruction.
Other common raster	BMP; static GIF; animated GIF/APNG	May be accepted through the bounded conversion worker. Animation is not part of Photo Wall v1: ask before using a still first frame, or reject with a clear message.
Not accepted initially	SVG, PSD/PSB, AI/EPS, PDF pages and video	Reject rather than execute active content or invoke an unreviewed complex parser. These can be separate, sandboxed import projects later.

The launch support matrix must be generated from automated decoder fixtures and displayed from the same versioned server/client capability contract. Do not advertise HEIC, TIFF or a RAW family merely because its extension appears in an `accept` attribute. Preserve filename and format provenance privately, but do not log private source URLs or EXIF. For RAW/TIFF inputs larger than the ordinary stored-rendition limit, stream into a quarantined conversion job with a configurable incoming-source ceiling; delete plaintext work files immediately after successful or failed conversion. The source ceiling must be stated before selection and must not be confused with the 10 MB persisted zoom limit.

5. Link and cloud-share imports
Import from a link means fetch a source into the same bounded preparation and account-scoped storage pipeline. It is not an embed, a shortcut around quota or a guarantee that a public URL is private. Before submission, the form shows the same format/size support text as local upload and states that HTML album pages, sign-in pages and expiring preview links may not be importable.
Supported adapters
The coding agent must publish a tested support matrix using actual existing integrations. Required initial contract: one or more direct HTTPS image links, plus at least one deliberately selected cloud folder/file adapter where feasible. Google Drive, Dropbox and OneDrive are candidates, not claimed existing capabilities. A provider folder import must enumerate supported files, paginate within limits, show thumbnails where authorised, allow selection, and then fetch only selected originals. Never scrape arbitrary logged-in HTML or bypass provider permissions. Unsupported provider links show “Download these photos from your provider, then upload them here.”

Authenticated provider access must use existing scoped consent/OAuth and tokens, never request passwords or cookies. Retain tokens only through the existing secure integration service. Do not store private source URLs, share secrets or provider tokens in public projections, analytics or logs. Encrypted provenance is optional and not required for rendering after import.
E2EE and fetch boundaries
Preferred mode: browser/provider-authorised direct download, then client processing and encryption. Browser access is subject to provider APIs and CORS; a readable share page is not proof that direct import works.

An OmnyID server relay sees source plaintext and therefore changes the import trust boundary. Do not silently introduce one or describe it as server-blind E2EE. If an existing vetted relay is proposed, document the exception, obtain an explicit product/security decision, disclose it in the import UI and keep transit processing bounded with no persisted plaintext. The default fallback is local upload.

For every backend connector/fetch service, require HTTPS, provider/host allowlists where possible, DNS/IP validation for IPv4/IPv6, block loopback/private/link-local/metadata endpoints, and revalidate every redirect and DNS resolution at the network boundary. Impose byte, time, pagination, concurrency and decompression/pixel limits. Validate magic bytes and actual decode, not extension or Content-Type alone. Never expose an unrestricted URL-fetch proxy. Expired links, permission failures, provider limits and connection loss receive distinct retry/fallback messages. Quota is rechecked after download because remote size headers are not authoritative.
6. Storage and quota correctness
Use the existing server-authoritative account quota system and add a photo-wall sub-allocation; never create client-only entitlement truth. Extend it with atomic reservations. A concurrent upload by the other partner/device cannot bypass either cap.

Photo-wall usage = charged persisted object bytes for previews, zoom renditions, explicitly retained originals, placeholders and media manifests/envelopes, plus active photo-wall reservations. Account usage remains the existing total of charged attachment/media bytes plus active reservations. Avoid double charging an asset referenced in several places. Public sharing must not create a second copy of every image by default.
1. Client prepares exact encrypted sizes when possible and requests a bounded reservation.
2. Server resolves Wedding membership, checks the applicable preview/upgrade entitlement, the 100-photo cap, photo-wall bytes and account-wide available bytes atomically; storage authorisation is bound to reserved objects, variants and sizes.
3. Uploaded ciphertext length is verified server-side. Quota is not based on a trusted client declaration.
4. Finalisation commits media references and ledger events idempotently. Handle object-store/ledger separation through a durable state machine or outbox; do not assume a distributed transaction exists.
5. Failed/expired reservations release capacity; partial objects are garbage-collected. Uncommitted objects are inaccessible.
6. Removing a photo appends a removal event and invalidates projections/grants as appropriate. Storage accounting frees bytes only when underlying deletion/reference policy permits, never solely because a UI card disappeared.
7. Compact ledger tombstones/history cannot retain uncharged duplicate media payloads. Reconcile storage and quota after crashes and retries.
Show “Photo Wall: used / 1 MB” or “Photo Wall: used / 1 GB” beside “Account storage remaining” throughout import. Before file selection, show a conservative number of additional preview and zoom-ready photos; after encoding, replace it with the exact admissible set. If a file cannot fit, offer deselection, removal of existing wall photos, a smaller exported copy, or upgrade where applicable. The app must never change quality, discard an explicitly retained original or remove unrelated account data invisibly.

Downgrade does not delete media. It makes the wall read/export-only when persisted wall usage exceeds the active sub-allocation, blocks new imports and explains how to regain headroom. A separate reviewed retention policy may later remove uncommitted processing objects; it cannot delete committed photos merely because an entitlement changed.
7. E2EE and read-only link sharing
Security model
Private account/diary/chat/contact and wedding planning keys stay inside the existing authorised user/workspace key hierarchy. Anonymous viewers receive only explicitly granted photo-wall capabilities. Paid status is not authorisation; verify workspace membership separately.

Reuse existing audited crypto primitives/key envelopes. Each media asset should have an independently scoped content key or equivalent mechanism; originals and derivatives need safely separated encryption operations. Use authenticated encryption with nonce uniqueness and context binding for workspace, asset, variant and version. Never wrap a root/account key into a share link. Do not implement custom cryptography.
Create and open a share
1. Owner chooses chapters/photos, cover/title, quality variant and optionally captions; preview exactly what recipients will see. Default grant is read-only and preview-quality. Zoom or exact-original access requires an explicit per-share choice and is unavailable when that variant was not retained. State that recipients can retain copies of anything displayed.
2. On the client, create a random share key independent of user/root keys. Rewrap only selected media keys and a minimal encrypted share manifest under it. Include encrypted variant locators and version references; no guest contacts, supplier records, budgets, source URLs or account IDs in that manifest.
3. Persist a scoped grant with an unguessable access capability, expiry policy, revocation state and allowed object/variant set. Keep recipient envelopes and manifest encrypted. Reuse media ciphertext where the existing key model supports scoped key grants; if it cannot, document migration/overhead before implementing.
4. Share URL pattern is illustrative: /wedding/memories/s/<opaque-capability>#k=<share-secret>. Capability IDs must not be enumerable. The key lives in the URL fragment, never query/path/server logs. The client must never transmit it to APIs or telemetry.
5. Dedicated recipient route fetches only authorised ciphertext and decrypts locally. No owner session or recipient account is required. Enforce the grant allowlist server-side for every object request; an object ID alone grants no access. Avoid long-lived storage URLs that bypass revocation.
6. Use Web Share where supported and copy-link fallback. Recipient page opens cleanly on mobile and supports wall/viewer interactions without editing controls.
URL fragments are not sent as part of the HTTP request, but scripts on the page can read them. Therefore isolate the recipient route from analytics, session replay, ad pixels and third-party scripts; apply restrictive CSP and Referrer-Policy: no-referrer; redact exception reports. Generic link previews must reveal no photographs, names or captions. Private and guest plaintext/decrypted images are not stored in shared caches or service-worker offline caches.

Bearer-link privacy must be explicit: anyone receiving the complete link can view and forward it. This protects account isolation, not recipient identity. An optional stronger invited-user mode may reuse existing recipient authentication later. Do not claim that disabling a download button prevents copying originals.
Updates, expiry and revocation
Default shares are selected snapshots, including order and captions. Adding a private photo never publishes it. Explicit “Update shared wall” appends a grant revision and regenerates its encrypted manifest. Snapshot semantics must be stated in the editor.

Revoke/expire disables manifest/object access immediately through authorisation checks; short-lived signed URLs have a documented maximum residual lifetime if used. Rotate by revoking the old grant and generating a fresh capability/key. Removing one photo from an existing share can block future retrieval, but cannot erase cached ciphertext/keys or copies already obtained. Explain this limitation. Photo deletion must synchronise every affected grant; no orphaned publicly accessible objects. Keep revoke capability available according to the existing account/downgrade policy.
8. Unified ledger and projection contract
Logical concepts below must map to existing entity/event conventions; they are not mandates for new tables.
Concept	Minimal canonical state
Wall	Stable ID, workspace reference, title/cover, chapter order, active photo-wall tier, charged bytes, revision
Photo	Stable ID, asset/variant references, source format/dimensions/bytes provenance, persisted rendition dimensions/bytes/quality authority, caption, chapter/order, lifecycle state
Chapter	Stable ID, wall reference, title, stable order
Share grant	Opaque reference, selected asset/version scope, encrypted manifest/key envelopes, revision, expiry/revocation
Import operation	Idempotency/operation ID, batch/item states, quota reservation references and failure codes


Potential event meanings: wall created, media committed, photo added/updated/moved/removed, chapter updated, arrangement committed, share created/updated/revoked. Adapt names and batching to the actual append API. Photos become displayable only after valid media finalisation and ledger commit; upload progress is transient operation state, never a second canonical wall.

Projections: owner wall; scoped recipient wall; import progress; photo-wall/account quota usage via the existing storage system. Public APIs return minimal opaque routing state and only the media form authorised by the grant, not private owner projections. If the E2EE sharing gate is enabled, encrypted personal fields are decrypted/projected only in the authorised client; the non-E2EE private-storage stage must be labelled accurately and cannot expose a public share route.

Commands validate actor, entitlement where applicable, workspace/grant scope, expected revision and idempotency. Server authorisation uses existing access-control references or minimal security metadata; it must not depend on decrypting private captions. Rebuild/replay must not resurrect deleted photos or revoked grants. Binary payloads never enter the append-only ledger.
9. Performance, accessibility and reliability
Proposed engineering targets, to be measured against the actual supported device matrix:
- On a mid-range mobile device, a cached representative wall should sustain approximately 60 fps browsing, with p95 animation frame time no more than 20 ms in the agreed benchmark. Report device/browser and test conditions, not an unsupported universal promise.
- Use native overflow scrolling, scroll snap, passive gesture handling and layout-stable image dimensions before introducing custom carousels. Separate vertical page gestures from horizontal rails; do not hijack browser back gestures.
- Virtualise long rows/chapters; lazy-load visible derivatives plus a small neighbouring window. Bound network concurrency and decoded preview/zoom memory. Avoid decoding the complete album.
- Target p75 first meaningful wall content within 2.5 seconds on the documented representative network/test album. Separate shell, manifest, derivative and decryption timings to diagnose misses.
- Zoom/original loading depends on file/network size; display progress and a cancellable state rather than claiming a fixed full-resolution latency.
- Respect reduced motion, screen readers and visible focus. Provide descriptive labels, manual alt text/caption editing, keyboard navigation and non-drag arrangement controls. Pinch-to-zoom takes precedence over viewer swiping while zoomed.
- No automatic slideshow, video, face recognition or AI photo processing in initial scope.
- Instrument timings, counts and error codes only; never original URLs, photograph bytes, captions, names, keys or full share links.
- Sharing bandwidth is separate from storage. Apply existing abuse limits and rate controls so a repeatedly forwarded link cannot create unlimited egress costs; return understandable retry states.
10. Acceptance criteria and meaningful tests
ID	Testable result
A1	An active Wedding workspace can create a preview wall; only an authorised owner/co-owner can edit it, and a different account cannot read or mutate its wall, media or reservations.
A2	A 100-photo preview fixture persists within 1,000,000 charged bytes. Preview-only items are visibly soft and labelled; zoom/original claims are absent.
A3	On the upgraded tier, every zoom rendition is at most 10,000,000 bytes and 24 MP, images larger than 24 MP are downscaled, smaller images are not upscaled, and 100-photo/account-wide admission respects existing non-wall usage.
A4	Concurrent partner imports cannot exceed the 100-photo cap, 1 MB/1 GB wall cap or account-wide quota. A reservation race test proves no oversubscription and no eviction of existing attachments.
A5	Normal wall scrolling makes zero zoom/original requests. Preview-only viewer access presents re-select/upgrade; zoom-ready access displays exactly the persisted zoom rendition; explicitly retained originals alone pass a byte-identical export hash.
A6	Local batches preserve order/selected items; corrupt and unsupported files fail individually; retry produces no duplicate photo/charge. Upgrading a preview preserves its photo ID, arrangement, caption and grant scope.
A7	The versioned support panel accurately reflects tested JPEG, PNG, WebP, AVIF, HEIC/HEIF, TIFF/DNG and camera-RAW fixtures. Unsupported codec variants fail per file with a useful export fallback and no broken wall record.
A8	A tested provider folder paginates, lets users select and imports in bulk; expired/unsupported/HTML links show accurate fallback. CORS restrictions never trigger a silent insecure relay.
A9	Orientation is correct and GPS/device metadata is absent from preview/zoom variants. Any explicitly retained original carries a visible metadata disclosure.
A10	Reorder, chapter move and cover survive reload and AFP replay; concurrent stale edits are handled without silent data loss.
A11	Once the E2EE share gate is satisfied, a recipient link opens without an owner session, displays only selected scope and cannot request ungranted asset IDs or variants. Before that gate, the public share action is unavailable rather than falsely described as encrypted.
A12	Captured requests, logs and telemetry contain no account keys, share secret, private source URL or photo bytes. In E2EE mode an object/database dump contains no photo plaintext; in private server-readable mode disclosure and operator boundary tests pass.
A13	Revocation/expiry block fresh manifest and media retrieval; signed-URL residual window, if any, is measured and documented. Existing downloads are not claimed retractable.
A14	New private additions remain private until explicit shared-wall update; deleting a shared asset removes all future share access according to policy.
A15	Horizontal swiping, vertical scrolling, full-screen swiping, zoom and close pass real iOS Safari/Android Chrome checks plus desktop keyboard/accessibility checks.
A16	Network loss, cancelled upload, quota races and crash between blob upload/ledger append recover without leaked allocations or visible broken assets.
A17	SSRF tests cover redirects, IPv4/IPv6 private and metadata addresses, DNS rebinding, oversized/mislabelled files, redirect host changes and decompression/pixel bombs for every server fetch path.
A18	The performance benchmark passes with the agreed 100-photo preview album and an upgraded representative album; no whole-album zoom decoding or persistent memory growth occurs.


Security-sensitive and state-consistency requirements need meaningful automated tests. Use real-device verification for gestures and memory; unit tests cannot establish smoothness.
11. Delivery order and completion gate
1. Resolve product/architecture gates: migrate the account quota so the 1 GB sub-allocation is real, define downgrade/original-retention policy, choose private server-readable versus audited E2EE media stages, and freeze the tested format matrix.
2. Vertical preview slice: local direct-format upload, 1 MB adaptive compression, exact byte accounting, AFP wall projection, soft viewer and cleanup.
3. Atomic reservations, account-headroom calculation, 1 GB entitlement, 24 MP / 10 MB zoom replacement and concurrent partner tests.
4. Arrangement and concurrent editing through the existing ledger infrastructure.
5. Sandboxed HEIC/HEIF, TIFF/DNG and selected camera-RAW conversion with capability-driven UI.
6. Hardened direct-link/provider import and its access/error/security matrix.
7. Isolated encrypted share route with scoped access, expiry/revocation and leakage tests; keep public sharing disabled until this gate passes.
8. Real-device performance, accessibility, quota reconciliation and end-to-end acceptance.
The companion task document maps these slices to current files and gates. A generic object-store public URL, shared owner key, server-readable media described as E2EE, or alternate wall database is not an acceptable shortcut. Do not call this feature implemented until the storage entitlement, supported-format matrix and applicable sharing-security stage are demonstrable.
12. Technical reference points
These sources support individual technical boundaries, not a claim that this proposed architecture has been security-audited:
- MDN, URI fragment: https://developer.mozilla.org/en-US/docs/Web/URI/Reference/Fragment — fragments are processed by the browser and not sent in the HTTP request.
- MDN, Web Crypto API: https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API — primitives for browser encryption and key handling; application protocol design still needs review.
- MDN, AesGcmParams: https://developer.mozilla.org/en-US/docs/Web/API/AesGcmParams — nonce/context requirements when existing crypto uses AES-GCM.
- OWASP, SSRF Prevention: https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html — URL import/fetch boundary controls.
All dimensions, batch sizes and performance thresholds above are proposed product/engineering defaults to validate, not measured facts about current OmnyID infrastructure.
