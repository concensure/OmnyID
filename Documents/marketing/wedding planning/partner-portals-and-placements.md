# Partner placements and white-label planning portals

Task: WED-462. Based on beach head roadmap.md, extending the current Wedding planner.

## Admin workflow
Both configured operator accounts use the existing Admin workspace. The Sponsored
listings, Favour banners and White-label planner portals icon buttons open one
management area. Create a draft, add an authorised JPEG/PNG/WebP image, required
heading/subheading and HTTPS destination, then activate it. Description is an
optional admin note. The server strips image metadata and resizes images. Pause
content by clearing Active. Optimistic revisions prevent silent overwrites.

A sponsored placement sits full-width below the matching vendor comparison.
Only the image, destination action, small sponsorship disclosure and dismiss control
appear to the couple. Categories are exact canonical vendor categories. The newest
active creative for that category wins; absent configuration leaves no placeholder.
Dismissal lasts for the current browser session and is scoped by account/content revision.

A favour creative additionally requires two couple names, a valid wedding date and
an explicit decision research/approval action about specific favour items. Background
prefetch and general favour contemplation do not qualify. Qualification stays in the
browser; names, wedding dates and research text are never transmitted to the campaign API.

Clicks first disclose the third-party hostname and request confirmation. Confirmed
visits use a rate-limited, idempotent server command that rechecks active content and
returns its configured HTTPS destination. UTC timestamp receipts contain only an event
ID and creative ID. Admin sees 90-day daily counts and 100 recent timestamps, with
no couple identifiers. These measure confirmed departures, not third-party conversions.

## Venue and celebrant portals
Admin creates a public slug, brand image, name, welcome subtitle, partner website
and included planner sections. The vendor places the generated OmnyID entry link
on its own website. Couples register/sign in through the existing account flow and
explicitly choose Use this planning portal. The branding persists in their account.
The profile is fetched independently for each signed-in account and cannot be set
by a query parameter alone. An account already bound to a portal is not silently moved
by another public link. Pausing a portal preserves saved data and blocks its configured
planner tools. Existing unbranded accounts retain their ordinary planner.

The homepage is always available. RSVP websites, registry and photo wall require
both the individual feature switch and Allow experimental features. Navigation and
inline tools respect configuration; dedicated seating, budget, RSVP-site, photo-wall
and run-sheet API routes enforce the matching portal switches server-side. These
switches configure the partner experience; they do not create new data-sharing grants
or replace existing owner/co-owner/contributor scope checks. Partner entry grants no
access to guests, private answers, budget, contact information, or the couple's ledger.

This pilot supports hosted branding and selected functions. Custom domains, partner
billing, vendor access to couple plans, automated marketing outreach and referral
commissions are not introduced by this change. Those roadmap items require separate
product workflows and explicit sharing/financial controls.

## Verification
Check operator denial for ordinary accounts, hidden admin notes, category isolation,
paused content, stale revisions, confirmation and duplicate click receipts, public
portal entry, account-specific binding and disabled feature routes. Browser checks
cover consent/cancel, dismissal, absent configuration, favour eligibility, portal
feature navigation and slider DOM continuity through pointer/keyboard input.
