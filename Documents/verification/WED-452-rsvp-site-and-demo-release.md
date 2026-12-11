# WED-452 RSVP site and public demo release evidence

Date: 2026-12-11

## Delivered behaviour

- `/wedding/userdemo/` uses the public Wedding logo asset and includes an
  explicitly fictional NOIM legal-decision example.
- RSVP is the couple creation surface for the three invitation-site starters,
  site creation/publishing and public event URL.
- The editor distinguishes that public URL from the separate protected,
  household-scoped RSVP-response link. Guest view remains manual status work.

## Source and tests

- UI/demo source: `77d8e46ec66ecad5ba1efd9bc1f266106ab44dc4`, clean detached
  release checkout.
- Passed: TypeScript check; public Wedding static suite; 19 focused RSVP UI,
  state and surface-contract tests; Vite production build; Playwright public
  demo checks at 1280px and 390px.
- The later staging-contract source repair is
  `cfa065dcb0b3967f012298231826e400cbd3437d`; a clean stage contained both
  `install-omnyid-private` scripts and `tests/fixtures`.

## Oracle release

- Candidate: `/home/ubuntu/omnyid-candidates/wed452-77d8e46e`.
- Backend source/image: exact WED-443 source
  `dacb26b25681d15f966fc22ce2579f8fa00683ce`, image
  `omnyid-homeserver:wed443-dacb26b2`,
  `sha256:276571eb55f69fe7d4c82684a4f15da60a896ef9ba4a66e37085d429779dfb80`.
- Previous homeserver image remains available as
  `omnyid-homeserver:wed442-5f8f57fa`; candidate rollback snapshots cover
  Caddy, workspace assets, userdemo and invite static assets.
- Pre/post: Caddy validates; Caddy restart count is zero. Wedding, workspace,
  docs and public userdemo are 200; anonymous health is the expected 401.
- No migration ran. WhatsApp remains disabled; migration 0184 is not on the
  live server tree.
