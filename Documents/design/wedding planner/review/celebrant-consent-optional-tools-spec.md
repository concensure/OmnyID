# Optional consent and feedback tools — WED-471

Extends WED-468's verified vendor authority and existing booking/client records. Independent switches control publicity consent collection, private feedback, testimonial collection/export, manual Google review tracking, and the existing delayed invitation worker. Defaults preserve existing businesses; automatic sending remains off by default. No checkbox grants client consent on their behalf.

Disabled tools reject new content/permissions server-side. Existing records remain, and clients can reduce or withdraw permission. Export and approval require the testimonial tool to be enabled and current client consent. All client-form reads and writes require the account linked to the exact vendor booking; a forwarded intake link does not disclose feedback. Only eligible booked enquiries can create forms.

Private feedback never controls access to public reviews. Google prohibits selective positive-review solicitation and incentives: https://support.google.com/contributionpolicy/answer/7400114 . Manual review notes/reply suggestions are available; automatic Google imports/replies still need provider API/OAuth. No new external messaging is triggered during verification.

# Verification tasks
- [x] Check each switch on/off, account isolation, existing-consent withdrawal and export rejection.
- [x] Check neutral public-review access and automatic invitation opt-in/delay guards.
- [x] Check mobile and desktop contextual sections and build clean frozen candidate.
- [ ] Record staging evidence and Oracle rollout with rollback.
