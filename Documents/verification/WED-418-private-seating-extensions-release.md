# WED-418 private seating extensions Oracle release

Date: 2026-11-25 (Australia/Sydney)  
Branch: `agent/codex/WED-418`  
Development worktree: `C:/temp/wt/omnyid-wed418`  
Frozen implementation SHA: `b8b8fd34bbad4e5979b158a74034b7e20efb76db`  
Clean release worktree: `C:/temp/wt/omnyid-wed418-release-b8b8fd34`

## Released outcome

WED-418 closes the seating workflows deliberately deferred by WED-417 while retaining
the existing account-scoped, revision-protected seating authority. Couples can attach
a private PDF or image venue plan, confirm a two-point known-distance calibration and
use explicitly labelled centre-to-centre estimates. The source remains owner-only,
malware-scanned and digest-provenanced; no fire, aisle, accessibility, capacity or
regulatory compliance claim is made.

Selectable-text PDF and DOCX sources now join the existing XLSX/CSV reviewed guest
import path. Scanned PDFs and legacy DOC files fail with actionable warnings, and no
document import directly assigns a chair. Existing protected household RSVP links and
their QR expose only exact authorised household seat assignments. There is no public
name or fuzzy lookup.

The existing Wedding membership/invite/revoke authority now supports seating editor
and seating viewer roles. General Wedding scope and contact sharing reject those roles;
the dedicated surface reads only the canonical seating projection, viewers cannot
write, editors use the existing expected-revision write, and venue-plan files remain
owner-only.

## Exact candidate and staging proof

- Source archive SHA-256:
  `5bb82931001f602cd4045bf0ff47650734c2f154d0d318c9f45ea550a6779271`.
- Workspace archive SHA-256:
  `c8d46155a406e15333ba5fb94e618b7bf94651e6f06b603d8607efb2a40c6139`.
- Native ARM64 image:
  `sha256:0e005d4a9663dd3530e0ff583cedf05f92b7bec2849ad595c723a045edf40e5c`.
- The image is `arm64`; its OCI revision label equals the full frozen SHA.
- Clean exact-SHA gates passed TypeScript, both line budgets, all 2,465 Wedding
  tests, all 95 public/security pages, the production Workspace build and `cargo
  check`. The native Oracle build used Rust 1.94 from the verified Git archive.
- Isolated staging installed `0178_wedding_seating_collaborator_roles`. A synthetic
  helper proved viewer seating read `200`, viewer general-Wedding access `403`, viewer
  seating write `403`, and editor seating read `200`; the synthetic record was removed.
- Staging and candidate Workspace `index.html` hashes matched at
  `62daed34cb87cbc0888daa4ce79e85738814578673c57e144becf677022df199`.

## Production proof and rollback

Production and staging run the exact image above with zero restarts. Migration 0178
is in the production migration ledger. The production Workspace index matches the
candidate, `/`, `/wedding/`, `/workspace/` and `/docs/` return 200, anonymous access
to the API seating projection returns 401, Caddy validates, and all ten expected
production/staging services remain active. The authenticated read-only Wedding
monitor passes all eight login, session, bootstrap, health, readiness, public page
and asset checks. The production proof passes backup-service, homeserver, manifest,
backup-integrity and disk gates with its destructive restore drill intentionally
skipped. Root use is 87% with about 6.0 GiB free after pruning only unreferenced
build cache.

Rollback is retained at
`/home/ubuntu/omnyid-candidates/wed418-b8b8fd34bbad4e5979b158a74034b7e20efb76db/rollback`.
It contains the prior Caddyfile, Compose and environment files, prior image ID and
the preceding Workspace archive (SHA-256
`0cd0b6ac56bfc8d3e7d1f30ec2bc1c7f36eb397350df08631a1db5eaeea191df`). The
preceding backend is tagged `omnyid-homeserver:rollback-wed418-6c4e97a`.

No repository, branch or release artifact was uploaded to GitHub.
