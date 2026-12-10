# WED-449 Binder browser-download release evidence

- Final source: `624d655e314a7c2457efcc85a95445db0533bc36`
- Final clean release checkout: `C:/temp/wt/omnyid-wed449-release-624d655e`
- Browser-enhancement asset source: ancestor `77e894d6426acb2d5b4308b97e8b0f9ce25a7049`
- Oracle candidates and rollback data: `/home/ubuntu/omnyid-candidates/wed449-77e894d6` and `/home/ubuntu/omnyid-candidates/wed449-624d655e`

## Delivered behavior

Both public Binder controls keep their direct, same-origin links and `download`
filenames. For a normal browser click, the released `binder.js` fetches the PDF
with same-origin credentials, creates an object URL, and invokes a temporary
named anchor. If that fetch cannot complete, it falls back to the original
ordinary link. `wedding/index.html` references the cache-busted asset
`assets/js/binder.js?rev=77e894d6`.

The PDFs are intentionally server-managed production assets rather than Git
files. Their 200 `application/pdf` responses were retained; no PDF was copied,
renamed or removed during this release.

## Verification

- `node --check wedding/assets/js/binder.js` passed in the clean `77e894d6`
  checkout.
- `node wedding/tests/wedding-website-smoke.mjs` passed in clean `77e894d6`
  and final clean `624d655e` checkouts.
- `git diff --check` passed in both clean checkouts.
- Candidate Caddyfile validation passed in the running Oracle Caddy image.
- Oracle origin served the released browser script and both PDFs. Public
  `https://omnyid.com/wedding/` referenced the cache-busted script and that
  public script contained `bindDirectDownloads`.
- Public `/wedding/`, `/workspace/` and `/docs/` returned 200. Anonymous
  `/healthz` returned the expected 401. Caddy and homeserver restart counts
  were both zero.

## Routing note

Two response-header Caddy variants were validated but proved incompatible with
the active route composition: one was omitted from the adapted graph and the
others returned 404 for the PDFs. Each was rolled back immediately. The final
release deliberately contains no such Caddy PDF-header route.
