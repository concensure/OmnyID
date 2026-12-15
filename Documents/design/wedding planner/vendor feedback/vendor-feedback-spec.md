# Vendor booking permissions and feedback

WED-468 extends the claimed vendor portal for every category, including celebrants. It reuses vendor/team permissions, booked assistant enquiries, linked couple accounts and existing conversations. Promotional testimonials and external Google review notes are separate from independent OmnyID reviews: they never alter rating aggregates, moderation or publication eligibility.

## Client journey

A vendor creates an intake for a booked, account-linked enquiry and its wedding date. Consent is optional, unchecked by default and separate from the service agreement. Only the linked signed-in couple account may save permissions; possession of a vendor-generated link is insufficient to grant consent. Separate choices cover one feedback invitation, submitted testimonial, display name, individually approved photos, website and Instagram. Photo permission never replaces the photographer's rights or approval of a particular image. Every saved choice has a versioned dated receipt; edits use optimistic revision checks.

After the ceremony and configured delay (default three days), clients can leave optional private feedback, a testimonial, or an honest Google review. The Google link is identical regardless of rating, private feedback or publicity consent. Do not gate reviews by satisfaction or offer incentives. Requests use a fixed neutral template.

## Vendor journey

Feedback & testimonials is an Experimental portal section with contextual details. Enquiry-authorised members manage intakes and neutral scheduling. Publishing permission is required to approve and export a testimonial. Exports include only the approved quotation, authorised attribution and channels. Changing consent immediately removes approval; withdrawal blocks future exports. Already published external copies require manual removal by the vendor. No automatic Instagram/website publishing or image upload is claimed.

Only opted-in, active, verified bookings with no submitted feedback are eligible for one automatic invitation. Delivery writes a deterministic message into the existing client conversation and attempts transactional email. Failed/sending states are visible; automatic retries are avoided to prevent duplicate requests. Cancellation and consent withdrawal stop pending invitations. A global delivery switch supports isolated testing.

Google Business Profile is not connected: the dashboard explicitly labels vendor-entered review notes, flags unhandled notes and offers editable neutral reply suggestions plus a Google link. Automatic imports and posting require a separately authorised provider integration and API access; do not fabricate connectivity or ranking benefits.

## Privacy and verification

All records are vendor-scoped; couple forms are linked-account scoped, with rotatable read capabilities. Private responses are no-store/no-referrer. No private survey text enters testimonial exports. Tests must cover another vendor/account, revision conflicts, invalid Google links, vendor impersonation, withdrawal, link rotation/cancellation, identical public-review access across ratings, responsive layout, and clearing private state on vendor switch.

Guidance consulted: https://support.google.com/contributionpolicy/answer/7400114 ; https://developers.google.com/my-business/content/prereqs ; https://www.jennifercram.com.au/BLOG/consent_celebrants_client_beliefs.htm ; https://appeareverywhere.com/guides/google-business-profile-for-celebrants/ . These inform product design and do not constitute a legal compliance certification.

Browser identity changes clear loaded feedback and discard the stored intake read capability before refetching. Visibility refresh rechecks access. Unavailable resources render handled errors; they do not retain private content or throw browser exceptions.
