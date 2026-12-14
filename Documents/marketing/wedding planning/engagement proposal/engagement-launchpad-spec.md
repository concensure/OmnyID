# Engagement Launchpad specification

WED-463. Extend OmnyID Wedding rather than create a second planner.

## Four connected stages
1. Proposal Studio: no sign-in. A guided moment board with atmosphere, privacy, budget, location, timing, meaningful words, helpers and weather backup. Curated idea cards respond to choices; checklist and timeline remain editable. Save only in this browser until explicit account import. Include clear-device and export actions because proposals may be a surprise.
2. Engagement Announcement Hub: sign-in required to create/save/publish. Use the existing RSVP website authority, templates, preview and revocable publication. Announcement content is never published by account import alone. Reuse existing RSVP/guest/photo/registry capabilities through contextual actions.
3. Intimate Celebration Planner: optional no-party/dinner/picnic/backyard/party choice, headcount and budget guardrails. Reuse the existing invitation/RSVP and photo sharing flows after sign-in; no automatic guest communications.
4. Microwedding Starter Kit: no sign-in. Headcount and budget scenarios, priorities, vendor shortlist links and next steps saved locally. Explicit import into the signed-in account must preserve existing wedding data and be idempotent.

## Experience and privacy
Mobile-first semantic forms, 44px targets, keyboard focus, reduced motion, no horizontal overflow, text labels in addition to colour. Contextual steps avoid a blank chatbot. Indexed public guide content has canonical URLs and structured metadata; private drafts and announcements are not indexed. No external AI call or account storage for local draft text. Account import previews exactly what moves and never overwrites established values silently. Local storage failures show a useful export/recovery option. No claim that local storage is encrypted or safe on a shared device.

## Release gates
Browser persistence and import tests, unauthenticated announcement denial, cross-account access denial, responsive keyboard checks, existing invitation regressions. Clean frozen SHA, isolated Oracle staging and rollback-backed promotion.
