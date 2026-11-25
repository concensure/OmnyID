# WED-419 connected Wedding plan Oracle release

Date: 2026-11-25 (Australia/Sydney)  
Branch: `agent/codex/WED-419`  
Development worktree: `C:/temp/wt/omnyid-wed419`  
Frozen implementation SHA: `b126d18ed2d65be7d648c696b29e0d1641607963`  
Clean release worktree: `C:/temp/wt/omnyid-wed419-release-b126d18e`

## Released outcome

The Wedding home now explains consequences across RSVP, seating, budget, timeline
and partner access from the existing account-scoped projections. It distinguishes
an empty guest list, pending replies, missing meal choices, confirmed guests without
chairs, missing/unknown/over-budget costs, timeline dependency risks and expired
partner invitations. Each recovery action opens the existing authoritative view.

No second checklist, RSVP status, seating plan, budget total, timeline deadline or
collaboration store was added. Unknown fees remain unknown; catering exposure is
labelled as an estimate; protected writes retain their existing approval,
expected-revision and conflict-recovery paths.

A responsive fixture found that older partial projections may omit newer arrays and
counts. The projector now normalises those omissions to safe empty values instead of
letting the Wedding home fail to render.

## Exact candidate proof

- Workspace archive SHA-256:
  `238e7e081c2f59c8f5e228e67b6b59ca430eb7ccdb7d5688e62a7ecc9d70c963`.
- Workspace `index.html` SHA-256:
  `33bfba6ff74804a44c28a32190db2c78d22888fc631fc8f9162b743bf485febc`.
- Connected Wedding bundle `WeddingResponseWorkspaceView-DIb2cYQO.js` SHA-256:
  `7289f63a764c97fa33497e5044559624b0fd334e49278b70364302a865c01775`.
- The clean detached SHA passed TypeScript, both line budgets, all 2,472 Wedding
  tests, all 95 public/security pages, the 1,888-module production build and the
  focused connected-plan tests.
- The 320, 390 and 1,280 px browser fixture passed horizontal-overflow checks,
  serious/critical Axe checks and recovery-action routing. Its deliberately absent
  local backend produced only the expected invite-opportunity proxy diagnostic.

## Oracle release and rollback

The exact static bundle was hash-verified in the auth-protected staging Workspace
volume before final production promotion. Both staging and production
`index.html` match the candidate. `/`, `/wedding/`, `/workspace/`, `/docs/`, the
main Workspace bundle and the connected Wedding bundle return 200.

Caddy validates, all ten production/staging services are running, and Caddy plus the
production homeserver remain at zero restarts. The authenticated read-only Wedding
monitor passes all eight public page, sign-in, session, bootstrap, health, readiness
and asset checks. Root use is 87% with about 5.9 GiB free. No migration, backend
image, environment, Caddy route or database row changed.

The retained release directory is
`/home/ubuntu/omnyid-candidates/wed419-b126d18ed2d65be7d648c696b29e0d1641607963`.
Its recommended pre-WED-419 Workspace rollback archive is
`rollback/workspace-pre-wed419.tar.gz` with SHA-256
`eaf072a62166c5fee7d75c1b0a2a9a58042bfe7d529b6e26b08a694ff418939d`.
The immediate preceding-candidate archive is also retained as
`rollback/workspace-before.tar.gz` with SHA-256
`2d259a1a69b7d972a0d7ef5025175ba1f25fdab140fe5ed1d2e1a544b5edf519`.

No repository, branch or release artifact was uploaded to GitHub.
