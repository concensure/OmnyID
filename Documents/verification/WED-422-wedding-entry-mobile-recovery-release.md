# WED-422 Wedding entry and mobile recovery release evidence

## Provenance

- Development worktree: `C:/temp/wt/omnyid-wed422`
- Branch: `agent/codex/WED-422`
- Base release record: `e3949f99e961287bd1ceb7a56a0fafcf19b0581b`
- Base feature parent: `3862c186c8daff55aaa4eca581b9c37361dc0b8c`
- Clean release worktree: `C:/temp/wt/omnyid-wed422-release-0a040e58`
- Frozen implementation and deployed static SHA: `0a040e58cb7bcccfab20cf754c779aa18fad7ff0`

## Corrected contracts

- Wedding-origin and recovered active-Wedding accounts open the existing Wedding planner instead of a generic saved view.
- First projection refresh uses bounded automatic recovery. A persistent failure opens the safe starter planner with a refresh warning and never treats failure as proof that onboarding is required.
- Optional invite-proposal loading cannot collapse Vendors or the shared planner navigation.
- Mobile planner content is attached to the viewport, deck actions stay above the fixed tab bar, and a card revealed by a decision action receives focus.
- Proposal Yes offers sign-in and registration. Its bounded redacted handoff is saved to the selected account's private AFP Wedding ledger before consumption; proposal budget, names, notes and contacts remain excluded.

## Local proof

- `npm run typecheck`: pass.
- 27 focused account boundary, entry, refresh, proposal handoff and mobile-state tests: pass.
- `wedding/tests/proposal-plan-smoke.mjs`: pass.
- Playwright 390x844 OAuth-style regression: pass, including forced unavailable backend/optional provider requests, Vendors/Today navigation, viewport geometry, bottom action clearance and revealed-card focus.
- `npm run test:wedding:ci`: pass (TypeScript, both line budgets, 97-page public/security suite and 2,486 Wedding tests).
- `npm run build`: pass (1,894 modules transformed).
- Five Playwright desktop/mobile Wedding cases: pass at 320, 390 and 1,280 CSS pixels, including the OAuth recovery and Beta sign-in cases.

The detached release worktree was clean at the exact frozen SHA before build. It
repeated `npm run test:wedding:ci` successfully and produced the same 1,894-module
production build.

## Oracle release proof

- Workspace archive SHA-256:
  `9b55aeee8c55476da93ff76a7a00268fa4651f470c43b39000a4f32d902cf511`.
- Public proposal-page archive SHA-256:
  `4a6ebe38a10cb08128f96d0bfe5084892bfb72145a9be5c7c4d3f81c841b5835`.
- Workspace `index.html` SHA-256:
  `68dbb0dbd95fa156cee8b0a7eaa2f83e33ecbc81387409e22187df32c8955e9c`.
- `WeddingResponseWorkspaceView-NewLMK-7.js` SHA-256:
  `cf3f2620a213156b491ed8624dc0c9f984284fb0dc6f3788d6517da7f05cfe52`.
- Engagement page SHA-256:
  `def39086941703a0ba53f92a14ce88a9e3c6d01347f1a7ae97a4e197995e8ce7`.
- Proposal article SHA-256:
  `3d495bbf9f22d5511e66fddacfcfc55bdada1394fc80a29a6a3d213abbbb4fc0`.

The Workspace index and Wedding chunk match in the isolated staging volume, the
production volume and the running Caddy mount. The proposal files match the clean
candidate in the live bind mount. `/`, `/wedding/`, `/wedding/engagement/`, the
proposal article and the proposal sign-in destination return 200; hosted markers
confirm the new Workspace bundle and both account handoff paths.

The fresh authenticated read-only Wedding monitor passed all eight public Wedding,
Workspace shell, login, session, bootstrap, health, readiness and current-asset checks
at `2026-11-25T20:17:46Z`. The independent post-release production proof passed with
backup and runtime-script integrity verified. All ten existing containers remain up;
production homeserver, staging homeserver and Caddy restart counts are zero. Root use
is 89% with approximately 5.3 GiB free.

This was a static-only promotion. No backend image, migration, database, cache,
environment, Caddy route or service lifecycle changed. Nothing was uploaded to GitHub.

## Rollback

Rollback is retained at
`/home/ubuntu/omnyid-candidates/wed422-0a040e58/rollback`:

- production Workspace archive SHA-256:
  `a5862daec16b81c281eb08235207e16bcf5ed3cecf1b8e4a82fda30a898fb10d`;
- staging Workspace archive SHA-256:
  `9db75d7dd06d4a8d110101c7adcb07f27000bafbbfe5aa5353a1a42eea7920f6`;
- the two prior public proposal HTML files.

Both Workspace rollback archives passed gzip integrity checks before promotion.
