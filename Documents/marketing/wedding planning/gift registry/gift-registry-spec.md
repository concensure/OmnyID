# Gift registry — WED-459 specification

More → Gift registry lets couples add gift wording and provider links to their existing invitation. It uses the invitation draft, text blocks and existing publish flow; no parallel registry store or public route.

Offer wishing well, honeymoon, registry, charity, no gifts and undecided/hidden choices, with three editable wording suggestions. Reveal labelled provider links only when relevant, up to eight HTTPS links. Reject credentials, local hosts and unsafe schemes. Do not collect bank or PayID details.

Show a guest-content preview. Save changes the draft only; Review and publish opens RSVP. If no invitation has been saved, direct the couple to RSVP first. Never silently choose a design or create a second invitation. Failed loads cannot become empty saves. Use the loaded revision; conflicts preserve local edits until explicit reload.

Manage one ordinary text block with a reserved gift identifier. Preserve other sections, order, theme, bindings and publication metadata. Hide the block when undecided. The existing RSVP text editor can edit it too. Share link controls with that editor. More and mobile navigation reach the same view; labels, touch targets and wrapping support phones.

The research recommends validating Phase 1 before further work. Private gift/thank-you tracking, payments, bank details, integrations and product catalogues are deferred. Guest analytics require a separate consent/measurement design; this release adds no tracking. Provider choices are neutral.

Acceptance: modes round-trip; unrelated content survives; unsafe links and block limits fail visibly; saves never publish; revision checks prevent lost updates. Focused state/browser checks, typecheck and production build use a clean committed candidate before Oracle release.
