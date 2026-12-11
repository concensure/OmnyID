# WED-451 — public Wedding template demo release

Release date: 2026-12-11
Source SHA: `792d1521cb36a74c7f12649eeefce73c69a2ea19`
Release worktree: `C:/temp/wt/omnyid-wed451-release-792d1521`

## Scope and boundary

`https://omnyid.com/wedding/userdemo/` is a public, static, read-only Wedding
template preview. It is not a user account and cannot open, create, alter or
project a Wedding plan. All visible names, dates, counts and currency values
are fictional. Its section buttons only change local rendered panels.

The page contains no form controls, auth/session bridge, workspace or API
reference, browser persistence, remote image/script/font request, Photo Wall
fixture identifier or customer content. It is `noindex, nofollow`; its only
outbound product path is the public Wedding home.

## Exact release input

The source was verified from a clean detached checkout. The archive contained
only the new static directory:

```text
userdemo/index.html
userdemo/demo.css
userdemo/demo.js
```

Archive: `C:/temp/wed451-792d1521-wedding-userdemo.tgz`
SHA-256: `8746f09cc9276050d5db7b8a939b2c81d8be61ca6b5b26ee9a2c5efb3c98cb3c`

No workspace bundle, homeserver image, database migration, Caddy route,
authentication setting, sharing setting or provider configuration was changed.

## Verification

- `npm ci`, `npm run typecheck`, `node ../wedding/tests/userdemo-smoke.mjs`
  and `npm run test:wedding-site` passed in the clean release worktree.
- Playwright executed the public static page at 1280px and 390px. Both checks
  passed: navigation switches sections, read-only copy is visible, no
  horizontal page overflow occurs, no HTTP request is attempted and Axe reports
  no serious or critical findings.
- Oracle preflight found 9.9 GB free, a valid Caddy configuration, static
  `/srv/wedding` mounted from `/home/ubuntu/omnyid/wedding`, no pre-existing
  target directory and zero restarts for Caddy and homeserver.
- Candidate `/home/ubuntu/omnyid-candidates/wed451-792d1521` stores the source
  SHA, archive checksum, Caddyfile snapshot and the `absent-before-promotion`
  target record. Caddy was unchanged after promotion and revalidated.
- Oracle origin: `/wedding/userdemo` 308; `/wedding/userdemo/`, CSS and JS 200;
  `/wedding/`, `/workspace/` and `/docs/` 200; `/healthz` 401.
- Public edge returned the identical demo document SHA-256
  `c6f02560605f3555bbd434d0d1d5fd15262cd7deb554a12d19d6059792c5499b` and the
  same 200 page/assets, while Wedding/workspace/docs remained 200 and health
  remained 401.

## Rollback

No existing public directory was overwritten. The rollback scope is therefore
only the newly-created `wedding/userdemo` directory, after verifying the
candidate's absent-target record. The Caddyfile snapshot is retained for
comparison; it was not changed and neither container was restarted.
