# WED-417 admin growth, Beta and seating-aids Oracle release

Date: 2026-11-25 (Australia/Sydney)  
Branch: `agent/codex/WED-417`  
Development worktree: `C:/temp/wt/omnyid-wed417`  
Frozen implementation SHA: `6c4e97a541e454a5807b8746e65f8f760018b865`  
Clean release worktree: `C:/temp/wt/omnyid-wed417-release-6c4e97a`

## Released outcome

The operator vendor directory now presents category tags and one bounded page at a
time. Page sizes are 10, 20 or 50, Previous and Next remain accessible, and search,
claim status, edit, delete and availability-link actions continue to use the existing
vendor authority. Fuzzy search tolerates common spelling mistakes without keeping
weak same-category matches in the rendered result.

The existing operator-only Growth view has separate weekly user-account and vendor-
record charts. Vendor growth can be filtered by the database category catalogue.
The server uses Sydney week boundaries, zero-fills missing weeks and keeps the
existing feature flag plus authenticated operator allowlist. These are record-growth
counts, not revenue or active-user claims; deleted records may change history.

The sign-in form now names the product as Beta and gives three concrete boundaries:
Google sign-in requires an approved tester account, Gmail/Calendar may remain
unavailable until approval, and external contact actions remain approval-gated or
may fall back to a draft/manual step. Email/password remains the stated fallback.
The dialog scrolls safely on a 320 px viewport.

The released seating canvas extends the existing account-scoped seating revision.
Optional deterministic table-axis/grid snapping, visual alignment guides and an
uncalibrated close-table spacing aid do not create another plan or saved authority.
Manual placement, stable chair IDs, Undo/Redo, accepted revision restore, rotation,
save and read-only 3D projection remain intact. The aid explicitly requires a venue
check and makes no fire, accessibility, aisle, capacity or regulatory claim.

## Exact candidate and rollback

- Source archive SHA-256:
  `0b5b758ce65ac369ba4683935aa0b64ae838bff0e1db0a8dd403eae06c36f71f`.
- Workspace archive SHA-256:
  `d8b694b1c762a6b848ece8dbe46f3dc870169b868dfdb3de7e5db1cb4a82cf58`.
- Native ARM64 image:
  `sha256:6b02687b289b6279345db89c932302e1d0fbb0bb8e20d932187ca6d5c6846235`.
- Both OCI revision labels equal the full frozen implementation SHA.
- Candidate and deployed bundle hashes match:
  - `main-BEs7GzEn.js`: `1beb9625f5d08580d78e8abd79b0f0936d8c0a26d693de3e0d746054f3682ed7`;
  - `CostDashboardView-DBrpSWzR.js`: `e37743c32ef2b765e93db637510efe5400b17cc0eab5298f330d5fccb8ea3c54`;
  - `WeddingResponseWorkspaceView-D9Ubp_XO.js`: `c0bd856b30375710e44986b163671dd9d9bd4ca6fb3659dc71569132e46deff0`.
- Production rollback is retained at
  `/home/ubuntu/omnyid-candidates/wed417-6c4e97a541e454a5807b8746e65f8f760018b865/rollback`.
  Its prior Workspace archive hash is
  `b3cb48b05bc998d64c1143dc387f9895f95de2f988995e8f9f1016f8f64ab348`,
  and the preceding backend is tagged
  `omnyid-homeserver:rollback-wed417-4fb14378`.
- No migration or Caddy change was required.

## Verification

Clean exact-SHA verification passed:

- TypeScript, both line budgets, the 95-page public/security suite and all 2,459
  Wedding tests;
- the 1,881-module production build with living seating and read-only 3D enabled;
- `cargo check`, four focused route unit tests and the disposable-PostgreSQL growth
  route integration test;
- nine responsive/accessibility browser journeys covering admin paging/fuzzy search,
  weekly growth, OAuth handoff, the 320 px Beta form and seating at 320, 375, 390 and
  1,280 px.

The exact ARM64 image was promoted to isolated staging first. An existing fictional
staging operator authenticated without exposing its password or token and received
five zero-filled weekly points for both series with a Celebrant filter and category
catalogue. Anonymous production access to the same API origin returns 401.

After backend-first and then Workspace promotion:

- `/`, `/wedding/`, `/workspace/` and the three exact hashed bundles return 200;
- a fresh hosted Chromium session at 320 px mounts the Workspace, displays the Beta
  notice without horizontal overflow and reports no page errors;
- the authenticated read-only monitor passes all eight login, session, bootstrap,
  health, readiness, public page and asset checks;
- Caddy validates; Caddy and homeserver have zero restarts;
- the backup manifest and archive verify, and the production proof passes with the
  destructive restore drill intentionally skipped;
- all ten expected production/staging containers are running; root use is 83% with
  about 7.6 GiB free after pruning only unreferenced Docker build cache.

Calibrated venue-plan upload, broad document parsing, public guest lookup, new
seating-specific collaborator roles and any compliance claim remain explicitly
deferred. No repository, branch or artifact was uploaded to GitHub.
