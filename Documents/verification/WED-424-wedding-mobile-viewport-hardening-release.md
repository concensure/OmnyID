# WED-424 Wedding mobile viewport hardening release evidence

## Provenance

- Development worktree: `C:/temp/wt/omnyid-wed424`
- Branch: `agent/codex/WED-424`
- Base release record: `4a8dd858e1b51e71f9247fcaa803d7d9fb593291`
- Frozen implementation and deployed static SHA:
  `62d62fece6212d4b0f99078b8b0aa8257178f56b`
- Clean release worktree: `C:/temp/wt/omnyid-wed424-release-62d62fec`

## Corrected contracts

- The fixed phone navigation publishes its rendered height with `ResizeObserver`.
  The Wedding page, focus deck and opened-card surfaces reserve that measured value,
  including device safe area and enlarged-text growth, instead of assuming 3.5rem.
- Existing Wedding dialogs and sheets share a phone-only visual-viewport contract:
  bounded width and `100dvh` height, vertical scrolling, contained overscroll and a
  safe-area-aware final edge. Desktop component widths and density remain unchanged.
- Ordinary Wedding phone controls have a 44px touch-target floor and a visible
  keyboard focus ring. The seating canvas is marked as the deliberate bounded
  spatial exception so calibrated chair and table geometry is not enlarged.
- The phone planner root and body clip lateral page movement. The real Budget, Plan,
  People, Tasks, Documents and Seating destinations render without an ordinary
  horizontal scroller; the seating canvas retains its internal pan/drag behaviour.

## Clean-candidate proof

The detached exact-SHA worktree was clean before the release build.

- TypeScript, both source line budgets, the public metadata/security suite and 97
  sitemap pages: pass.
- `npm run test:wedding`: 2,490/2,490 pass.
- Production build: pass, 1,894 modules transformed.
- Mobile-focused Playwright matrix: 27/27 pass. It covers 320, 375 and 390px phones,
  1,280px desktop preservation, 200% text, fixed-action clearance, the More sheet,
  zero-guest People, decision focus/date controls, family boundaries, planning
  constraint capture, budget/tasks, run-sheet dialogs, the living seating canvas and
  OAuth-style Workspace startup.
- The authenticated synthetic Workspace additionally traverses Budget, Plan, People,
  Tasks, Documents and Seating and fails if the document, phone root or any ordinary
  auto/scroll container moves horizontally.

The broader inherited browser inventory was also run: 84/90 passed. Its six failures
are stale checks outside WED-424: two landing-context checks do not first dismiss the
current privacy dialog, one expects the pre-alignment hero headline, and three expect
the retired immediate personalised-outreach composer. The relevant 27-case release
matrix is fully green; none of those six failures exercises the changed mobile shell,
dialogs or navigation.

## Oracle release proof

- Candidate archive SHA-256:
  `8a52b81100a479525599957f01ca26ef2b1368f3dba6097d3d73d2de83cd862a`
- Workspace `index.html` SHA-256:
  `220bb5ea0d322f53f9477335ef05b599a30571bb21b75d481ae18cedfbee09ca`
- `WeddingResponseWorkspaceView-DJSNcZeG.js` SHA-256:
  `5fb409de8d6cdbfc23e3a520339e824adeb6724d633d7c14464ee03ea5ae6dd2`

The archive hash was checked before extraction. The index and Wedding chunk match the
isolated staging volume, production volume, both Caddy mounts and the public hosted
files. Staging remains protected by its expected HTTP 401 boundary. `/`, `/wedding/`,
`/workspace/` and `/docs/` return 200.

Caddy validates with only its pre-existing formatting warning. The authenticated
read-only Wedding monitor passed all eight public Wedding, Workspace shell, password
login, auth session, bootstrap, health, readiness and asset-cache checks at
`2026-11-26T20:29:55Z`. Independent Oracle production proof passed, including backup
manifest verification; its restore drill was deliberately skipped for this static-
only release. All ten containers remain up and the production homeserver, staging
homeserver and Caddy restart counts remain zero. Root disk is 90% used with about
4.5 GiB free.

No backend image, migration, database, cache, environment, Caddy route or service
lifecycle changed. Nothing was uploaded to GitHub.

## Rollback

Rollback and the exact candidate are retained at
`/home/ubuntu/omnyid-candidates/wed424-62d62fece6212d4b0f99078b8b0aa8257178f56b`.

- Production Workspace backup SHA-256:
  `28cc76dd998359acbc34f11c7c444d0b598d3023a8f17b859bd95a6dd363d8ce`
- Staging Workspace backup SHA-256:
  `6d8031eb90218f35437d14a401c1ac2c62331d7bb82569f580b7da792ea15db6`

Both backup archives passed gzip integrity checks before promotion.
