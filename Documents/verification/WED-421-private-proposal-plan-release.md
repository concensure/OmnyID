# WED-421 private Proposal Plan Oracle release

Date: 2026-11-25
Branch: `agent/codex/WED-421`
Development worktree: `C:/temp/wt/omnyid-wed421`
Clean release worktree: `C:/temp/wt/omnyid-wed421-release-3862c186`
Frozen implementation SHA: `3862c186c8daff55aaa4eca581b9c37361dc0b8c`

## Released scope

- `/wedding/engagement/` is a separate, free landing and planning surface for the
  person preparing a proposal.
- Its browser-local plan holds a ring and moment budget, timing window, location
  shortlist, photographer notes, backup plan and who-to-tell list. Typing does not
  send a request, make a booking, publish an announcement or contact the partner.
- **They said yes** stores only a redacted local handoff (window, location count,
  planning flags and checklist state) before linking to the existing free Wedding
  registration route. Ring amounts, names, notes and contact-list data are excluded.
- The supporting proposal checklist article is in the blog catalogue, taxonomy,
  sitemap and generated canonical/social/structured metadata.

This is intentionally an acquisition surface, not a server-side proposal workspace:
there is no seeded authenticated plan or partner invitation until a separately
authorised product contract exists.

## Clean candidate verification

Before release the detached worktree was clean, rooted at the named release path and
at the exact frozen SHA above.

- `node --check wedding/assets/js/proposal-plan.js`: pass.
- `node wedding/tests/proposal-plan-smoke.mjs`: pass.
- `node wedding/tests/blog-catalogue-smoke.mjs`: pass (76 articles).
- `node wedding/tests/public-metadata-smoke.mjs`: pass (97 sitemap pages).
- `git diff --check`: pass.
- Headless Chromium desktop visual review: pass.

## Oracle evidence

Preflight proof passed at `2026-11-25T10:56:13Z`; the independent manual post-release
proof passed at `2026-11-25T11:00:09Z`. Both record backup verification and runtime
script integrity as pass. The restore drill was deliberately skipped for this
static-only sync. Evidence is at `C:/temp/wt/wed421-oracle-deploy-proof/`.

The Oracle source marker is the full frozen SHA. The running Caddy container sees the
same static files and Caddy validates. The following SHA-256 values were matched
between the clean release worktree and Oracle:

- `wedding/engagement/index.html`:
  `8c7d193137a00ac074495862c4d45e6ec150e8fc28e12062799fae836ab33f01`
- `wedding/blog/proposal-plan-checklist-australia.html`:
  `44a15c97c2d826997a779cbb8a99f8bd83aaf5fc770523418276c209d4b845d4`

`https://omnyid.com/wedding/`, `/wedding/engagement/` and the new proposal article
returned HTTP 200. `https://omnyid.com/workspace/?auth=register&source=proposal_yes`
returned HTTP 200. A fresh read-only authenticated Wedding monitor passed all eight
checks at `2026-11-25T11:02:35Z`, including login, session, workspace bootstrap,
`/healthz` and `/readyz`.

No migration, database change, Caddy route, environment or image digest changed.
The homeserver remains image
`sha256:c1a7e32976c156d9749e8d74d99e2baa85de0aa6f739310c3ac25b31d7680639`
with restart count zero; Caddy restart count is zero. Caddy emitted its existing
formatting warning during validation only.

## Deployment note and rollback

The deploy wrapper's first transfer made the exact static candidate available, but a
subsequent extraction invocation reported that `omnyid.tar` was absent. The final
Oracle source marker, the two direct source hashes, Caddy-mounted file check and
public responses independently prove the exact candidate is live. No rollback was
needed. The prior runtime source marker was
`fbd6d3483a1a0505a76357a39ce18ac612e014c4`; the Caddy configuration and running
application image were unchanged, so a rollback would re-sync the prior frozen static
source without an image or Caddy restore.
