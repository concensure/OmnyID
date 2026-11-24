# RSVP invitation website builder specification

Status: implementation specification  
Work item: WED-413  
Baseline: `358da80dad95966bfee0acc6b6806276d5e8d081`  
Extends: WED-303 and WED-386; it does not replace their guest, capability,
response, reminder or projection authorities  
Task plan: `rsvp-invitation-website-builder-tasks.md`

## 1. Outcome

A couple can choose one of three starter invitation websites, edit its words and
images, add or remove supported sections, reorder sections by drag or accessible
buttons, preview it as a guest, publish it and share it in a few taps.

Guests use the published site to respond without an OmnyID account. The browser
encrypts a complete RSVP envelope to the couple's Wedding RSVP key before submission.
The accepted response is appended to the same account- and Wedding-scoped AFP ledger
already used by Guest Operations. Attendance, controlled meal identifiers and other
minimum operational indexes update the existing Home, Guests, seating, catering,
reminder and final-count projections. No invitation-site response table, guest list
or browser-authoritative RSVP store is introduced.

Every rendered site has a first-party OmnyID Wedding logo and attribution footer.
The footer is owned by the renderer, sits outside editable blocks and cannot be
removed, hidden, covered or recoloured below accessible contrast.

## 2. Existing implementation to extend

The baseline already has:

- canonical AFP guest profiles, households, event invitations and RSVP setup;
- household-scoped 256-bit capability tokens stored only as digests;
- bearer tokens in URL fragments rather than server-visible query strings;
- expiry, revocation, regeneration, rate limits and constant-shape safe errors;
- a no-account public RSVP page at `/workspace/rsvp.html`;
- controlled attendance, meal, dietary, accessibility and contact questions;
- browser encryption of sensitive answers to an X25519 Wedding RSVP public key;
- append-only revisions, idempotency, stale-revision checks and edit-later through
  the same valid household link;
- shared projections into Wedding Home, Guest Operations, seating, catering,
  reminders and final-count work;
- couple preview, non-submitting test mode and approval-gated test-to-self delivery.

The missing capability is an editable, published invitation-site document and a
small public renderer around that proven RSVP flow. The current protected-link panel
and RSVP form must be reused rather than copied into a second application.

## 3. Product principles

1. **One ledger, several projections.** Site configuration, publication receipts,
   capability grants and responses are distinct AFP objects in one Wedding scope.
2. **The site is presentation, not guest authority.** A block can display RSVP but
   cannot decide who is invited or what events and questions they may answer.
3. **A complete response is encrypted in the guest browser.** Operational indexes
   needed for deterministic shared projections are disclosed separately and named
   in the collection notice; private text never becomes an index.
4. **Editing is direct and reversible.** Text edits are inline or one click away;
   blocks have Add, Remove, Move up and Move down controls in addition to drag.
5. **Source-bound facts stay connected.** Date, event, venue and deadline default to
   canonical bindings so a fact entered once is reused. Custom overrides are visible.
6. **Sharing is easy but deliberate.** Copy, native share, WhatsApp, SMS and email
   prepare the exact selected link; none sends without the user's action.
7. **Privacy is the default.** No trackers, inferred email opens, guest marketing,
   third-party fonts, public guest names or bearer tokens in telemetry.
8. **The renderer enforces the brand footer and safety contract.** Editable JSON
   cannot inject HTML, scripts, styles, iframes or arbitrary URLs.
9. **Core behaviour is deterministic.** Rendering, validation, encryption,
   projection and sharing require no model call.
10. **Oracle is the deployment target.** Repository publication to GitHub is not a
    release step for this project.

## 4. Architecture

| Layer | Responsibility | Authority |
| --- | --- | --- |
| Solid editor | Edit ordered typed blocks, theme and source bindings | Draft invitation-site AFP object |
| Publication command | Validate and freeze one public revision | Authenticated, revision-checked Rust route |
| Public projection | Return only sanitised published JSON and public asset refs | Published invitation-site revision |
| Vanilla guest renderer | Render theme, blocks, enforced footer and RSVP mount | Read-only public projection |
| RSVP capability | Resolve the named household/event scope | Existing capability grant/digest table |
| Guest response | Encrypt and submit response plus minimum indexes | Existing response command and AFP ledger |
| Wedding planner views | Derive counts, meals, seating and work | Existing shared response projector |

The public page is one small static shell, for example
`/wedding/invite/<public-id>`. It fetches a sanitised published projection from a
bounded public Rust route. OmnyID does not emit or host a separate generated app per
couple.

## 5. Canonical invitation-site object

Add `wedding_rsvp_invitation_site.v1` through the existing AFP writer. Its stable
logical ID is derived from the Wedding plan, not from the public URL.

Required fields:

- `site_id`, `wedding_plan_id`, `response_workspace_id`;
- `status`: `draft`, `published`, `unpublished` or `archived`;
- `revision`, `published_revision`, `updated_at`, `published_at`;
- random `public_id` that contains no couple, guest or Wedding name;
- `theme_id` and theme-safe colour/font tokens;
- ordered, bounded `blocks` with stable block IDs;
- public asset references owned by this Wedding scope;
- canonical source references and explicit override markers;
- publication receipt reference and prior published revision reference.

The first release supports one active site per Wedding plan. Old published revisions
remain auditable but only the active public ID resolves. Unpublish returns a generic
not-available page without deleting the draft or RSVP history.

The site object must not contain guest names, emails, phone numbers, household
membership, capability tokens, RSVP answers, private notes or encryption private
keys.

## 6. Block schema

The document is an ordered list, capped at 30 blocks and 200 KB before referenced
images. Every block has `id`, `type`, `enabled`, `content`, optional `binding` and
bounded presentation tokens. Unknown block types fail closed in publication and are
shown as recoverable editor errors.

| Block | Supported content and rules |
| --- | --- |
| Hero | Heading, short introduction, one published image and meaningful alt text |
| Details | Date, time, venue and address using canonical bindings or labelled overrides |
| Schedule | Ordered public event rows sourced from entitled Wedding events; private events are excluded |
| Map | Venue/address text and a safe external directions link; no third-party embed by default |
| RSVP | Heading, deadline/help copy and the existing capability-scoped RSVP mount |
| Photo | One published image, alt text and optional caption |
| Text | Plain paragraphs and a constrained safe-link list; no raw HTML or Markdown HTML passthrough |

There is exactly one RSVP block while RSVP collection is enabled. It can be moved
and its surrounding copy edited, but cannot be deleted until the couple explicitly
turns RSVP collection off. The editor explains this rather than silently restoring
the block.

Canonical bindings are the default for date, local time, time zone, venue, address,
event labels and RSVP deadline. A bound value resolves from the current canonical
Wedding projection. An override is stored with its source and is visibly labelled
“Custom website wording”. A material canonical change creates a review state for an
override; it never silently overwrites custom copy.

## 7. Three starter templates

Templates are seed block lists plus CSS theme tokens, not separate components or
data models.

1. **Eucalyptus** — soft photographic hero, concise details, schedule, map, RSVP.
2. **Editorial** — typographic hero, split details, text-led schedule, RSVP, photo.
3. **Intimate** — compact small-wedding introduction, one photo, essential details,
   RSVP and a short personal note.

Choosing a template creates a draft. Switching after edits shows a preview of which
layout and theme tokens change and preserves compatible block content. It never
changes guests, invitations, questions, capabilities or responses.

## 8. Editor interaction

The Solid editor uses its block array as the sole UI state. FormKit Drag and Drop's
Solid binding may be added after dependency review and lockfile/NOTICE recording.
Its output must feed the same pure reorder command as the non-drag controls.

The editor provides:

- a three-template chooser with phone and desktop previews;
- Add section, Duplicate, Remove, Move up and Move down;
- drag handles on pointer-capable devices;
- keyboard reorder and screen-reader announcements;
- direct text, alt text and safe-link editing;
- image choice through an approved account-scoped file flow, with metadata removal
  and a deliberate Publish for public access;
- source/override labels for connected Wedding facts;
- undo for the current editing session and revision conflict recovery;
- Save draft, Preview and Publish as distinct actions;
- unsaved, saved, publishing and published states;
- no full Workspace reload after block edits.

Dragging is never required to add, edit, remove or reorder content.

## 9. Public renderer and footer

The public renderer is first-party vanilla JavaScript and CSS served under the
existing Wedding site CSP. It accepts only the validated schema and maps types to a
fixed renderer registry. It performs no dynamic code execution, raw HTML insertion,
remote script loading or theme CSS injection.

The renderer always appends this non-editable footer after the blocks:

- the approved OmnyID Wedding logo asset;
- accessible text equivalent, “Made with OmnyID Weddings”;
- a first-party link to `/wedding/`;
- privacy and contact links where required.

The footer remains legible at 320 CSS pixels, 200% zoom, forced colours and all
three themes. Publication rejects content or styling that overlaps or conceals it.

Public pages use `X-Robots-Tag: noindex, nofollow` and equivalent metadata by
default. They contain no third-party analytics, ad pixels or social widgets. A map
action is an ordinary safe link opened by the guest, not an embedded tracker.

## 10. URL and sharing contract

Two link forms share one published website:

- generic: `https://omnyid.com/wedding/invite/<public-id>`;
- personalised: the generic URL plus optional non-secret `?g=<opaque-selector>` and
  the existing capability bearer in the fragment.

`g` may select presentation such as a greeting but grants no access and cannot
identify a guest without a valid fragment capability. The bearer remains in the URL
fragment so it is not sent in HTTP requests, referrers, access logs or analytics.
The guest renderer exchanges it only with the existing capability-open route and
then removes or masks it where the current RSVP flow permits.

The couple-facing sharing sheet offers:

- Copy website link;
- Copy protected household link;
- native `navigator.share` where available;
- WhatsApp through an encoded `https://wa.me/?text=...` URL;
- SMS through a platform-safe `sms:` URL;
- email through `mailto:`;
- recipient and link preview before leaving OmnyID.

These actions prepare content only. OmnyID records “link copied/prepared” separately
from provider acceptance, delivery, open and response. A generic link never exposes
named recipients or allows RSVP submission.

## 11. Client-side encryption and key lifecycle

The guest browser constructs a complete versioned response envelope containing the
attendance choice, controlled answers, contact details when requested, private
answers, invitation/event references and consent-notice version. It encrypts the
envelope to the capability's Wedding RSVP public key before the network command.

The command also carries a deliberately minimal operational index:

- invitation, person and event opaque IDs already authorised by the capability;
- attendance enum;
- controlled meal option ID, when selected;
- completion/private-answer-present flags;
- expected revision and idempotency key.

These indexes are not described as end-to-end encrypted. The collection notice says
they are used to update attendance, meals, seating and follow-up work. Free text,
contact plaintext, dietary/allergy detail and accessibility detail never enter the
operational index.

The ciphertext and indexes are fields of the same append-only RSVP response object.
There is no encrypted-response side table. The impact receipt references that one
response revision.

Before broad rollout, the current browser-local RSVP key must gain an account-scoped
recovery path through OmnyID's existing encrypted account-key architecture. The
server never receives an unwrapped private key. An authorised partner can decrypt
only if the Wedding's existing sharing policy grants it. Rotation assigns a new key
ID without making old ciphertext undecryptable. Publication is blocked when the
couple cannot prove recovery of the active key.

## 12. Shared projection and convergence

An accepted website response invokes the existing authoritative response command.
The same projector updates:

- Guest Operations row and summary;
- Wedding Home guest tile;
- per-event attendance and final count;
- meal counts and missing-meal exceptions;
- seating eligibility and unseated-attendee count;
- household follow-up and reminder candidates;
- late-change/lock exceptions;
- approved minimum-necessary vendor briefs.

The invitation-site editor reads these projections but cannot write them directly.
Changing a block never changes an RSVP. A guest response must become visible after
the normal account-scoped ledger refresh without page-local count overrides or a
manual reconciliation button.

Unknown remains unknown. A missing meal or encrypted detail is not inferred. A
decline releases projected seating eligibility but does not change a vendor contract.

## 13. Public route and server controls

Add authenticated draft/publish/unpublish routes and one public read route. Every
authenticated command resolves the existing owner/partner Wedding scope and checks
the expected site revision. The public route accepts only a valid random public ID
and returns the sanitised active published revision.

Controls include:

- false-default `OMNYID_WEDDING_RSVP_SITE_ENABLED` and allowlisted pilot IDs;
- public read and capability-open/submit rate limits;
- strict body, block, text, URL and asset size limits;
- allowlisted first-party asset origins and safe `https`, `mailto`, `tel` link rules;
- CSP without inline arbitrary script, external script, framing or object content;
- generic not-available response for invalid/unpublished IDs;
- no bearer, guest identity, private answer or draft content in logs/metrics;
- publication and unpublication receipts in AFP;
- idempotent publish and response commands;
- expiry, revocation and response-lock enforcement unchanged from WED-303.

## 14. Accessibility, mobile and performance

- no horizontal scrolling at 320 CSS pixels or 200% text zoom;
- semantic landmarks and one visible `h1`;
- 44 CSS pixel minimum interactive targets;
- template colour tokens meet WCAG AA contrast;
- meaningful photo alt text required or an explicit decorative choice;
- drag has button and keyboard equivalents with live announcements;
- RSVP retains fieldsets, legends, error summary/focus and receipt announcement;
- reduced motion and no-animation operation are complete, not degraded;
- first public render works with JavaScript needed only for RSVP and enhancements;
- public projection and critical CSS are small, cacheable and versioned;
- photos use bounded dimensions and responsive derivatives;
- target: useful content under 2 seconds on a tested mid-tier mobile connection,
  excluding user-provided oversized media that publication must reject.

## 15. Research and licence boundary

No third-party project is adopted wholesale and no code was imported while writing
this specification.

| Reference | Permitted use in this plan |
| --- | --- |
| FormKit Drag and Drop | Candidate MIT dependency for the Solid reorder adapter; pin and record licence/NOTICE before use |
| `retros-id/simple-wedding-invitation` | Layout inspiration only; reverify exact licence/version before any asset or code reuse |
| `Pepryan/wedding-invitation` | MIT reference for config-driven theme structure; do not import its React/Next implementation |
| `jdleesmiller/wedding` | BSD reference for edit-later behaviour and data modelling; do not import Rails code |
| `undangan`, `hazir`, `sakeenah-wedding/template` | Behavioural inspiration only unless an exact compatible licence is independently verified |
| `rampatra/wedding-website` | Design observation only; no GPL code, CSS or assets |
| Puck | Not selected because it would add a React island and a second UI framework |

The implementation must retain third-party notices for any dependency actually
added and must not copy templates, images, wording or culturally specific content.

## 16. Acceptance scenarios

### A. Build and publish

The couple selects Eucalyptus, changes the introduction, adds a photo and text block,
moves RSVP above the map by drag, moves it back by keyboard, previews mobile and
publishes. The public site matches the saved revision and always shows the OmnyID
Wedding footer.

### B. One response updates every view

A household link opens the site for Alex. Alex attends, chooses `meal_vegetarian` and
adds an allergy detail. The complete envelope is encrypted in the browser. The
ledger appends one response revision; Guest Operations shows attending, meal counts
increase once, Alex becomes seating-eligible, reminders stop, and allergy plaintext
is available only through authorised client decryption.

### C. Safe edit later

Alex reopens the same unexpired link, sees the guest-safe confirmation and changes
the meal. One new revision is appended. Counts move from the old meal to the new meal
without incrementing attendance, and the prior ciphertext remains auditable.

### D. Bound fact changes

The couple changes the canonical venue address. A bound Details/Map block uses the
new address. A custom website override remains unchanged but is flagged for review.
No RSVP or capability is changed.

### E. Generic and personalised links

The generic site shows public details and asks for a protected invitation link to
respond. A household URL shows only that household after fragment capability
exchange. Removing `g` does not weaken scope; changing it cannot access another
household. Revocation makes the RSVP unavailable without removing the public site.

### F. Key loss protection

Publication is refused when the active couple key exists only in one unrecoverable
browser. After the couple completes the existing encrypted account recovery flow,
another authorised device can decrypt a test envelope and publication can proceed.

## 17. Rollout

1. Land schema, projectors and key recovery with public site flag off.
2. Add editor and local authenticated preview; no public route.
3. Add public renderer and read route in Oracle staging with generic links only.
4. Exercise synthetic capabilities and encrypted responses against disposable
   Postgres and staging.
5. Allowlist test couples; preserve all existing RSVP and Wedding routes.
6. Enable personalised sharing only after expiry, revocation, cross-household,
   ciphertext, edit-later and projection-convergence evidence passes.
7. Promote an exact clean SHA to Oracle with rollback and hosted mobile/accessibility
   proof. Do not publish the project repository to GitHub.

## 18. Explicitly out of scope for the first release

- arbitrary HTML/CSS/JavaScript, plugins or a theme marketplace;
- custom domains or downloadable source-code export;
- guest accounts, public guestbooks, comments or social profiles;
- background music, 3D envelopes, autoplay or cinematic animation;
- gift payments, registries, livestream embeds or public seating assignments;
- automatic WhatsApp/SMS/email sending without the existing exact approval flow;
- tracking pixels, inferred email opens or cross-site analytics;
- AI-written couple stories or autonomous publication;
- a second RSVP API, response table, guest store or projection family.

## 19. Success measures

- median time from template choice to a valid preview and publish;
- percentage of edits completed without leaving the editor;
- share action completion by copy/native/WhatsApp/SMS/email;
- response completion and edit-later success;
- exact agreement across RSVP, Home, Guests, meal, seating and reminder projections;
- publication failures caused by missing/recoverable keys;
- cross-tenant or cross-household disclosure incidents: zero;
- private plaintext in server logs, public JSON or operational indexes: zero;
- published pages with the enforced accessible footer: 100%.
