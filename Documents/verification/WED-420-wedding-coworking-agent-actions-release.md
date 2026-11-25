# WED-420 Wedding coworking and agent actions release

Date: 2026-11-25  
Branch: `agent/codex/WED-420`  
Development worktree: `C:/temp/wt/omnyid-wed420`  
Clean release worktree: `C:/temp/wt/omnyid-wed420-release-c53902bc`  
Frozen implementation SHA: `c53902bc4dbcea586974fd70baeb3d3f078fdcac`

## Released scope

- Sprout and Master Agent now share deterministic, typed current-account Wedding commands.
- They can open Wedding views and source cards, move an existing Today card first,
  last, before or after another card, and open the existing account-scoped photo picker.
- A seating request resolves only a uniquely matching guest and table/chair from the
  already-authorised in-memory projection. It prepares an unsaved canvas change; the
  existing revision-protected **Save visual seating plan** action remains the durable
  confirmation.
- The new shared activity/catch-up card projects content-light allowlisted metadata only
  after exact plan, workspace, owner and actor checks. Its read cursor is account-local
  presentation state and cannot change the canonical AFP event ledger.
- Unsupported, ambiguous, cross-account, administrative, secret-bearing and revoked-
  member requests remain unavailable. External enquiries and commitments retain their
  existing approval boundary.

This closes COW-09 for already-authorised refresh events and adds bounded COW-10B.
It does not claim generic database write access or a parallel collaboration store.

## Clean candidate proof

The detached release worktree was clean and exactly at the frozen SHA before proof.

- TypeScript: pass.
- Both source line budgets: pass.
- Public/security metadata suite: 95 pages pass.
- Wedding suite: 2,479 tests pass.
- Rust assistant route tests: 3 pass in the development worktree; the server source and
  production homeserver image were unchanged by this task.
- Production Workspace build: pass, 1,893 modules.
- Responsive browser checks: 8/8 pass at the relevant 320, 375, 390 and 1,280 px
  fixtures; no horizontal overflow and no serious/critical Axe finding.

Candidate hashes:

- Workspace archive SHA-256:
  `0926f75c0b53ff4b4f23e6c436f90487d7e3a3e0f77d77b934bb318aa0d07116`
- `index.html` SHA-256:
  `7a6017b40630d3f437bf0cb8ad59e5075e412da0da28a26468843509242e723f`
- `WeddingResponseWorkspaceView-DOwlR98C.js` SHA-256:
  `f824dedeb44d64b32094310dd980ebcd9133f5eb8c311415cf81ed27a1608e6e`

## Oracle release proof

The same archive was hash-checked before extraction into the isolated staging volume
and then the production Workspace volume. Both volumes report the candidate index and
Wedding chunk hashes. The hosted chunk at
`/workspace/assets/WeddingResponseWorkspaceView-DOwlR98C.js` reports HTTP 200 and the
same SHA-256.

Post-release checks:

- `/`, `/wedding/`, `/workspace/` and `/docs/`: HTTP 200.
- Caddy configuration: valid (the pre-existing formatting warning remains).
- Fresh read-only authenticated Wedding monitor at `2026-11-25T08:52:37Z`: pass, 8/8
  for public Wedding, Workspace shell, password login, auth session, bootstrap, health,
  readiness and Workspace asset cache.
- Runtime: all ten pre-existing containers remain up; no homeserver or Caddy restart.
- Disk: 87% used with approximately 6.0 GiB free after release.
- No backend image, migration, database, cache/projection, Caddy route or environment
  change was made.

Rollback archives are retained at:

`/home/ubuntu/omnyid-candidates/wed420-c53902bc/rollback`

- Production pre-release archive SHA-256:
  `79df703253033dfb6a836f3f6857ec69db4b59a9f031df38e0cd6874c837cfc6`
- Staging pre-release archive SHA-256:
  `79df703253033dfb6a836f3f6857ec69db4b59a9f031df38e0cd6874c837cfc6`

Nothing was uploaded to GitHub.

## Remaining coworking phases

The task document intentionally keeps the broader contracts open:

- COW-03/COW-06: remaining Vendors/Quotes, Documents and broader guest projection
  enforcement/convergence.
- COW-07: remaining revision-conflict recovery across confirmed decisions, guests,
  Vendors/Quotes and Documents.
- COW-08: comments and joint-decision workflows beyond the membership-backed first task.
- COW-10: scoped search, documents, embeddings, agent memory and cache invalidation.
- COW-11: private-to-shared proposal flow.
- COW-12: permission-filtered live push/replay.
- COW-13: narrow external collaborator roles.

Those phases require their own server authority and privacy contracts; WED-420 does not
simulate them in browser-local state.
