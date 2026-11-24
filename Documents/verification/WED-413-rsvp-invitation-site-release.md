# WED-413 RSVP invitation website Oracle release

Date: 2026-11-25 (Australia/Sydney)  
Branch: `agent/codex/WED-413`  
Development worktree: `C:/temp/wt/omnyid-wed413`  
Frozen implementation SHA: `fbd6d3483a1a0505a76357a39ce18ac612e014c4`  
Clean release worktree: `C:/temp/wt/omnyid-wed413-release-fbd6d348`

## Released outcome

WED-413 extends the existing WED-303/WED-386 RSVP capability and AFP response
ledger. It does not introduce another guest, response, meal or seating authority.
Couples now have three bounded invitation-site starters, a Solid block editor with
drag/button/keyboard reordering, revisioned save/publish/unpublish commands, an
opaque public URL, a fixed OmnyID Wedding footer, generic and household-protected
sharing, browser encryption of the complete private response envelope and
recoverable couple keys. The public renderer is first-party and schema-driven; it
does not execute couple-authored HTML, CSS or JavaScript.

The two handed-off public articles are also in this released lineage:

- `/wedding/blog/ikea-wedding-hacks-decor-on-a-budget.html`
- `/wedding/blog/diy-wedding-decor-projects-couples-can-do-themselves.html`

The supplied seating pain-point research produced the separate WED-414 living
seating decision-engine specification and task plan. That follow-on keeps the
WED-411/412 stable-chair, revision and manual-placement authorities.

## Exact candidate and build evidence

- Backend source archive SHA-256:
  `76ad81e2debe9387127092edd80adaecb05528ffc6eca311f68a85e0d3851144`.
- The isolated native Oracle ARM64 build produced image
  `sha256:c1a7e32976c156d9749e8d74d99e2baa85de0aa6f739310c3ac25b31d7680639`.
- Image architecture is `linux/arm64`; both OCI revision labels equal the full
  frozen implementation SHA.
- Workspace archive SHA-256:
  `7e719a986afabcf8e72b4e64be1548d3f958544ea9efe738ad6e5904b769bddc`.
- The local cross-architecture build was rejected as release evidence after QEMU /
  compiler instability. The successful candidate was built natively from the
  verified source archive in an isolated candidate directory, never from the live
  server source tree.

Clean exact-SHA checks passed:

- TypeScript and both source line budgets;
- 2,433/2,433 Wedding tests;
- all 95 public/security pages;
- production build, 1,874 modules;
- Rust check, migration catalogue and focused route/envelope contracts;
- 12 invitation theme/viewport browser checks;
- 320/375/390/1280 layouts, 200% zoom, keyboard, forced colours and reduced motion;
- offline/retry, stale revision, two-browser key recovery/rotation and decor-post
  image checks.

## Staging proof

Staging ran the exact candidate image with zero restarts. It first retained the
false-default invitation-site flag and passed authenticated platform health. A
bounded staging-only smoke override then exercised the invitation site end to end
with the synthetic seed account:

- authenticated Wedding scope and enabled status;
- draft save and byte-equivalent idempotent replay;
- revision-one reload;
- recovery/setup-key-gated publication;
- anonymous opaque-ID public projection;
- immutable `Made with OmnyID Weddings` footer;
- removal of the private response-workspace identifier from public JSON;
- unpublish followed by a constant 404 public result.

The existing protected-household capability, encrypted response, edit-later and
multi-view convergence authorities remain the WED-303/WED-386 paths and passed the
focused exact-candidate test evidence; WED-413 did not replace them.

The same candidate includes the Gmail send-only correction. Staging reports Gmail
configured with `gmail.send` plus identity only and no read, modify, compose or draft
scope. The interactive Google verification recording remains an operator action and
is tracked separately as WED-415; no credentials or recording belong in Git.

## Production proof

- Production homeserver image is the exact candidate image above, running with zero
  restarts.
- Migration `0177_wedding_rsvp_invitation_sites` is installed in the production
  migration ledger.
- `OMNYID_WEDDING_RSVP_SITE_ENABLED=true`; the owner allowlist is intentionally
  empty after the staging and privacy gates passed.
- Caddy validates. `/wedding/invite/*` is no-store, noindex and uses a restrictive
  first-party CSP.
- Invalid public invitation IDs return 404.
- `/`, `/wedding/`, `/workspace/`, `/docs/`, the invitation shell and both new blog
  posts return 200.
- The authenticated Wedding monitor passes all eight checks: public Wedding,
  Workspace shell, login, authenticated session, Workspace bootstrap, health,
  readiness and the Workspace asset.
- The first deploy wrapper became idle after its restore-drill container had already
  cleaned up and exceeded the documented timeout without writing its post-deploy
  artifact. Stopping that local wrapper did not affect Oracle. A separate read-only
  production proof then passed backup-service, homeserver, runtime-script, manifest,
  backup-integrity and disk gates with the restore drill explicitly skipped rather
  than repeated. Its artifact is `C:/temp/wt/wed413-oracle-deploy-proof/postdeploy`.
- Production and staging homeservers use the same image and both have zero restarts.
- All ten expected containers remain up. Root disk use was 78% with about 11 GiB
  free after removing only unusable or superseded unreferenced candidate images.

## Rollback

Rollback files are retained at
`/home/ubuntu/omnyid-candidates/wed413-fbd6d348-native/rollback`:

- prior live Caddyfile and its checksum;
- pre-release and pre-feature environment files;
- previous Workspace and public-static archives;
- previous image ID.

The previous production backend is preserved as image
`sha256:afc4b540c1c61bff7601ebcf43ce291f66d1d4ecb5b623db2672d660f9031fa6`
and tag `omnyid-homeserver:rollback-wed413-20261124`. Disabling the invitation-site
flag removes builder/public access without deleting drafts, capability records or
canonical RSVP responses.

## Continuation boundary

Do not build WED-414 from the primary checkout or an older seating worktree. Create
`agent/terra/WED-414` in a new worktree from the final WED-413 documentation commit
that contains this file. The frozen deployed application revision remains
`fbd6d3483a1a0505a76357a39ce18ac612e014c4`; the later documentation commit is the
correct source-history base for new work.

No branch, repository or release artifact was uploaded to GitHub.
