# WED-450 mobile reading gutters — Oracle static release

- Source commit: `6b24fd249aa9daff584e973ff9d7047800e51120`
- Branch/worktree: `agent/codex/WED-429`, `C:/temp/wt/omnyid-wed450-release-6b24fd24`
- Scope: compiled Workspace UI assets only. No homeserver image, database,
  migration, Caddy configuration, authentication setting, sharing setting or
  WhatsApp setting changed.

## Change

The shared portalled Wedding phone-content shell now supplies at least 16px of
inline reading space, expanding only for device safe-area insets. Budget and
Memories inherit that contract even when their cards intentionally remove
phone-only decorative borders. Full-bleed treatment requires an explicit
`data-wedding-mobile-full-bleed` opt-in.

## Candidate and rollback

- Candidate: `/home/ubuntu/omnyid-candidates/wed450-6b24fd24-r2`
- Workspace archive SHA-256:
  `ec4ddeea1443b294bbd22bbd86d2fbb8b5ae5f78550a397f7a5d864c26866cb6`
- Promoted `index.html` SHA-256:
  `794de31ce544eab679650a0683caf66930f05dab235e4e885106bc95cd0f64ef`
- Previous workspace archive SHA-256:
  `233e90caa00a736c9b74fb3ca1145f27199bd838e2a7ee188fe2c04b10cc599c`
- The first candidate path without the `-r2` suffix is an untouched partial
  snapshot attempt: root-owned volume read access was denied before promotion.

## Verification

- Clean checkout: TypeScript typecheck, focused Budget/Memories Playwright
  suite (four checks, including measured 320px and 390px gutters), Vite
  production build and `git diff --check` passed.
- Oracle preflight: 10 GB free on root (78% used), Caddy validation passed,
  and Caddy/homeserver restart counts were zero.
- After promotion: Caddy remained byte-for-byte unchanged and validated.
  Direct origin checks returned 200 for Workspace, Wedding and Docs and 401
  for protected health. Public checks returned Workspace 200, its candidate
  `main-B1LyzsI3.js` 200, Wedding 200, Docs 200 and health 401.
- Caddy and homeserver restart counts remain zero.

## Known inherited checks

The repository-wide line-budget check remains red before this task because
`src/server/mod.rs`, `weddingResponseWorkspaceViewState.ts` and its large state
test already exceed recorded limits. The broad Wedding suite also has unrelated
stale source-shape expectations around the seating re-export and RSVP wording.
The mobile-shell contract assertion affected by this change was updated and
passes; no unrelated failing contract was waived as release proof.
