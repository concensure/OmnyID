# WED-423 guest zero-state and mobile reflow release evidence

## Provenance

- Development worktree: `C:/temp/wt/omnyid-wed423`
- Branch: `agent/codex/WED-423`
- Base release record: `dcca5e8410d319130d8d91a97a9f09a7ca5095b6`
- Frozen implementation and deployed static SHA: `efb3eb79a11eb04e129e1c17432c07c97499856e`
- Clean release worktree: `C:/temp/wt/omnyid-wed423-release-efb3eb79`

## Corrected contracts

- Zero guests is presented as an empty planning state, not successful completion.
  Replies, seats, rules and family requests use neutral information rows until a guest
  exists; genuine completed counts after that point retain positive treatment.
- Guest-list empty copy is human and action-oriented. The existing account-scoped add-
  guest panel is available from the main action and the empty RSVP quick-action card,
  receives focus when opened, and remains the only guest write path.
- RSVP summary counts are vertically separated from their one-line labels and the
  detailed guest surface uses the same Wedding palette and card language as the People
  overview. The primary action is the single-line `+ Add guest` label.
- The Wedding phone shell cannot move laterally. Tabs and filters wrap, planning and
  run-sheet rails stack, and dense evidence tables become labelled vertical records on
  phones. Desktop comparisons remain tables. The spatial seating canvas stays inside
  its existing bounded drag/pan container.

## Development proof

- `npm run typecheck`: pass.
- Both source and focused Wedding line budgets: pass.
- Public metadata/security suite: pass for 97 sitemap pages.
- `npm run test:wedding`: pass, 2,489 tests.
- `npm run build`: pass, 1,894 modules transformed.
- Responsive Playwright/Axe matrix: 16/16 pass across 320, 375, 390, 640-at-200%-
  text, and 1,280 px for empty/populated Guests, budget tabs, run sheet, Wedding home,
  decision focus and inline calendar; no serious or critical Axe finding.
- Static regression scans all `Wedding*.tsx` phone components and fails on an
  unprefixed horizontal auto/scroll container.

The detached release worktree was clean at the frozen SHA before proof. It repeated
the full 2,489-test Wedding gate, 97-page public/security suite, both line budgets,
1,894-module production build and all 16 responsive browser/Axe cases.

## Oracle release proof

- Workspace archive SHA-256:
  `2779c84e3b95a8e85eaaef1eaecbb379f4652b3ebc59aae87e3cfb1d30d8a5b6`.
- Workspace `index.html` SHA-256:
  `18b28be63c664cdb1e91d4ff2f1535a01f70d683bdfa3cc1c744667735c01c1c`.
- `WeddingResponseWorkspaceView-Dyg1S8e1.js` SHA-256:
  `2c65a258309bb03ffbb77345c7cc8c58474e30703bf6d5c3966ca5b9ca23b469`.

The archive was hash-checked before extraction. Its index and Wedding chunk match the
isolated staging volume, production volume, both Caddy mounts and the public hosted
files. `/`, `/wedding/`, `/workspace/` and `/docs/` return 200. Caddy validates with
only the pre-existing formatting warning.

The fresh authenticated read-only Wedding monitor passed all eight public Wedding,
Workspace shell, password login, auth session, bootstrap, health, readiness and asset-
cache checks at `2026-11-25T22:39:31Z`. Independent Oracle production proof passed
with backup integrity verified and the deliberately skipped restore drill recorded.
All ten containers remain up; production homeserver, staging homeserver and Caddy
restart counts are zero. Root disk remains at 89% with approximately 5.2 GiB free.

This was a static-only release. No backend image, migration, database, cache,
environment, Caddy route or service lifecycle changed. Nothing was uploaded to GitHub.

## Rollback

Rollback is retained at
`/home/ubuntu/omnyid-candidates/wed423-efb3eb79/rollback`:

- production Workspace archive SHA-256:
  `b088ed58f112c269805c709100983c937455c5d62715de753acad253474e1ed4`;
- staging Workspace archive SHA-256:
  `35366c173c20887543db1d00295fe9ed7a2fc24a127a21c71ae260348966e84f`.

Both archives passed gzip integrity checks before promotion.
