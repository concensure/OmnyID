# WED-414 living seating decision engine Oracle release

Date: 2026-11-25 (Australia/Sydney)
Branch: `agent/codex/WED-414`
Development worktree: `C:/temp/wt/omnyid-wed414`
Frozen implementation SHA: `4fb1437875098886860d3586cafe5cc7cdb92064`
Clean release worktree: `C:/temp/wt/omnyid-wed414-release-4fb14378`

## Released outcome

The existing Wedding seating surface now responds to accepted RSVP revisions without
creating another guest, RSVP or seating authority. It adds a bounded change digest,
explicit private constraints, preserved manual chairs, approval-gated exact move
suggestions, saved-household multi-select, local Undo/Redo, append-only revision
restore and revision-bound couple/venue/caterer/print CSV outputs. Every mutation
continues through the existing account-scoped AFP seating route with expected
revision checks.

The supplied Lovely Seating note was treated as competitor-claim research, not an
interface or authority to copy. The spec records which capabilities were already
present, which gaps were closed and which privacy/accuracy-sensitive ideas remain
deferred. Existing table/chair drag, stable chair IDs, rotation, room objects,
partner scope, revision conflicts and read-only 3D projection remain intact.

## Exact candidate

- Source archive SHA-256:
  `62b8620bf15d758e3c534939aaee159820539b2101e4f7fea98ac374094b27a3`.
- Clean Workspace archive SHA-256:
  `2ac7185c6706d428b3714745fcc4713cbc99a945cd3daac894c87c7b8fc1b18c`.
- Native Oracle ARM64 backend image:
  `sha256:681c6eb3f033677292652779e3e474b2faa622ee29091aa1a040d8a7cf2bcad8`.
- Both OCI revision labels equal the full frozen SHA.
- Caddy remained byte-identical at SHA-256
  `51fd894f5354b57d928694147cd49a052334234cd1f72dd83c1378040909efb0`.
- No database migration was added or required.

The release build enables `VITE_WEDDING_LIVING_SEATING_ENABLED=true` and retains
the existing read-only `VITE_WEDDING_3D_PREVIEW_ENABLED=true`. The additive backend
was promoted first while the previous static Workspace stayed live. The candidate
Workspace was activated only after staging and production backend health passed.

## Verification

Clean exact-SHA checks passed:

- TypeScript and both source line budgets;
- all 2,456 Wedding tests;
- all 95 public/security sitemap pages and associated public smoke suites;
- nine focused Playwright checks at 320, 375, 390 and 1,280 pixels, including 200%
  reflow, reduced motion, keyboard paths, household multi-move and Axe checks;
- the 1,880-module production build;
- `cargo check` and all three focused seating-route Rust tests.

An unrestricted Windows `cargo test` attempt exhausted the host paging file while
compiling unrelated integration tests. The scoped library route suite and exact
clean-candidate check passed afterward; this did not affect the native ARM64 build.

Staging ran the exact image with zero restarts. An authenticated owner-only pilot
used two fictional guests and no external send. It saved and reloaded one private
required constraint and one seating revision. A stale replay returned 409, an
unsupported inferred relationship rule returned 400, and wrong-plan and
wrong-workspace reads returned 403. The evidence summary contains no private note
or guest name.

Production proof passed after backend and static promotion:

- `/`, `/wedding/`, `/workspace/` and `/docs/` return 200;
- the authenticated Wedding monitor passes all eight checks, including password
  login, session, bootstrap, database/daemon health, readiness and Workspace asset;
- Caddy validates;
- backend, staging backend and Caddy have zero restarts;
- all ten expected containers are running. Seven are production dependencies
  (Postgres, Electric, SeaweedFS, ClamAV, backup, homeserver and Caddy); three are
  the isolated staging gate (Postgres, Electric and homeserver). None is an orphan;
- root use is 80% with about 9.2 GiB free after pruning only unreferenced build
  cache;
- hosted `main-BPeSNpBc.js` SHA-256 is
  `542a0d517d88154a2e2deb78d97cb161ad805668125c5f2f1b1b6f37808f06cc`;
- hosted `WeddingResponseWorkspaceView-DMleGmfv.js` SHA-256 is
  `a77afa408d212f0033e6eabd1951eb44b3d021d360d5f05d15c80260b2db46e5`;
- the read-only Oracle production proof passed with the restore drill deliberately
  skipped because a fresh pre-release Workspace archive had already been captured.

## Rollback and known boundaries

Rollback lives at
`/home/ubuntu/omnyid-candidates/wed414-4fb1437875098886860d3586cafe5cc7cdb92064/rollback`.
It contains the prior Caddyfile, environment, Compose file, image ID and Workspace
archive. The Workspace archive SHA-256 is
`c4ce372d683ccae95048042f399073b7faea92e8e03822840610e1f82a64fc80`.
The prior backend remains tagged `omnyid-homeserver:rollback-wed414-fbd6d348`.

Calibrated venue-plan upload, broad Excel/Word/PDF seating parsing, compliance
claims, public fuzzy-name/QR lookup and new seating-specific collaborator roles are
not part of this release. Those require separate retention, accuracy and
least-privilege contracts. No branch, repository or release artifact was uploaded
to GitHub.
