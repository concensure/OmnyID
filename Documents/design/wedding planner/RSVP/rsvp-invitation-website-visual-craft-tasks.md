# RSVP invitation website visual craft — implementation tasks

Status: implementation complete; Oracle promotion requested (WED-443)
Created: 2026-12-07
Baseline: `0e3fe0a3de08fd5b966d65cda5e9bee6d75efdd9` on `agent/codex/WED-429` (the WED-442 release record).

This is the executable follow-up to `rsvp-invitation-website-visual-craft-spec.md` and its
`rsvp website competitor gap analysis.md`. Those two documents are currently design evidence in
the primary checkout; this task starts from the released RSVP-site lineage, never from WED-178.

## Confirmed decisions

- The existing three starters remain the three selectable templates, retitled and art-directed as
  **The Letter** (garden stationery / `eucalyptus`), **The Issue** (editorial zine / `editorial`)
  and **The Ticket** (poster and keepsake / `intimate`). Their identifiers stay stable.
- There are no published couple sites at the start of this work. Compatibility code remains
  additive and safe, but no migration screen or visual preservation of a real customer page is
  required for this release.
- First-party motion is allowed only within the stated budget: at most two signature moments per
  template, a complete `prefers-reduced-motion` fallback, and a calm default. No autoplay audio,
  autoplay video, third-party embed, tracking pixel, AI-generated image or AI-written couple copy
  is in scope.
- Invitation delivery remains couple-side (copy, share sheet, mail/SMS/WhatsApp preparation).
  This work does not add server-sent invitations, a batch sender, public name lookup or a new
  guest/RSVP store.
- The Knot findings are low confidence because its pages blocked fetching. Gen-Z evidence is
  direction only because most sources are vendor commentary. Neither is a release claim.

## Release sequence

### VC-01 — Visible entry and starter choice

1. Make RSVP the single obvious entry to invitation-site creation.
2. Render all three template cards before RSVP setup or a saved site exists. The cards explain the
   chosen visual direction and tell the couple that guest-facing facts are needed before saving or
   publishing.
3. Keep the existing setup as the authority for names, date, venue, deadline, questions and
   events. A template selection must never create an invitation, capability, guest record or
   external message.
4. Add a focused UI regression that proves the three cards and RSVP entry remain visible on an
   account with no published site.

### VC-02 — Design contract and licensed typography

1. Extend the existing site object only with optional design tokens: design version, bounded motion
   preference, photo focus/palette metadata and template slots. Keep `wedding_rsvp_invitation_site.v1`
   and the AFP revision path authoritative.
2. Add a gallery block only after server validation and renderer support ship together. Unknown
   blocks still fail closed at publication.
3. Self-host a deliberately limited set of sleek, elegant fonts under SIL OFL or a recorded
   commercial licence. Add the actual licence/NOTICE record, `font-display: swap`, metric-aware
   fallbacks and no third-party font origin.
4. Use real couple-uploaded assets or a typographic no-photo cover. No stock or generated sample
   couple photo is permitted.

### VC-03 — The three guest experiences

1. Build The Issue, The Letter and The Ticket as distinct layouts over the same typed blocks,
   rather than three palette changes to one card stack.
2. Preserve semantic reading order, 44px targets, visible focus, forced-colours support and
   responsive checks at 320, 390 and 768px plus 200% zoom.
3. Add at most two first-party signature motion effects to each template. All effects must be
   static or directly controllable with reduced motion, and every gesture needs a button
   equivalent.
4. Keep public pages no-JS readable. The existing encrypted reply flow may require JavaScript,
   but its unavailable state must explain the alternative without exposing household details.

### VC-04 — RSVP continuity and bounded keepsakes

1. Carry a public-site identifier alongside the existing fragment-only household capability, then
   theme the authoritative RSVP page from the published site tokens. The fragment token must never
   be placed in a query parameter, public JSON, analytics or logs.
2. Use cross-document view transitions only as progressive enhancement. The ordinary navigation
   remains correct everywhere.
3. Add a browser-local `.ics` helper; add The Ticket keepsake only after it can be generated from
   guest-held data without uploading or including another household's data.

### VC-05 — Quality gates and release review

1. Add state, public-renderer, accessibility and visual tests for all three templates and four
   contrast-checked palettes at each viewport.
2. Enforce the motion/font/renderer budgets, CSP and tenant-isolation tests already required by
   WED-413.
3. Run the craft review: swap, squint, cover-the-logo, real-photo and human-copy checks. Two
   reviewers, including one non-author, approve before production promotion.
4. Run an exact-SHA clean candidate build and obtain a separate release request before Oracle
   deployment. The user supplied that release request on 2026-12-07 after this task plan was
   created.

## Parallel public repair: Wedding Day Binder

1. Keep both 40-page Binder controls as ordinary `<a>` downloads with their fixed public paths.
2. Do not make downloading conditional on JavaScript, email delivery or the Binder API flag.
3. Add a smoke assertion for both controls and confirm their production paths return a PDF before
   any later public release.

## Guest-list report re-check

The report in the primary checkout analysed WED-178-era code. Its former P0s are not backlog items
until reproduced on this lineage. On 2026-12-07, the released implementation was checked:

- `uniqueHouseholdKey` keeps missing-household rows distinct; it does not infer a surname household.
- RSVP parsing accepts only complete known values, so prose such as “No dietary issues” is pending.
- guest rows are retained without the former 80-row presentation slice.

The report's broader household, invitation-matrix and import ideas remain separate product work.

## Out of scope for WED-443

- reminder/test-send flag changes or guest-email delivery;
- name lookup, passwords or second factor for household links;
- new RSVP questions, address collection, smart groups or guest-list imports;
- custom domains, custom CSS/HTML, a theme marketplace, Wallet passes or unbounded colour tools;
- publishing to Oracle without a specific production-release instruction.
