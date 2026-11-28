# WED-425 PW-07 codec dependency review

Date: 29 November 2026

## Scope

This is a review-preparation record, not an approval to close PW-07. It covers
candidate browser decoders considered after the bounded TIFF worker path landed.
The Photo Wall never uploads a source file: a permitted converter may produce
only the already-bounded, EXIF-stripped WebP rendition.

## Findings

| Candidate | Evidence | Result |
| --- | --- | --- |
| `utif` 3.1.0 | MIT package already used only in Photo Wall workers; one-page TIFF has a 24 MP pre-decompression bound and fixtures. | Accepted for conventional TIFF only. DNG and camera RAW stay excluded. |
| `heic-to` 1.6.7 | Its published package licence is LGPL-3.0 and its documented worker entry point is `heic-to/next`. | Not added. An independent licence and sandbox review must decide whether its distribution obligations and WASM execution model are acceptable. |
| `heic2any` 0.0.4 | The project is MIT, but the published package is an older DOM/browser-oriented bundle. Its own documentation says it needs `window` and does not provide the caller-controlled worker cancellation boundary required here. | Not added. It does not satisfy the isolated-worker contract. |
| DNG / camera RAW through `utif` | `utif` documents TIFF-ish RAW parsing, but a Photo Wall rendition must not claim a demosaiced RAW conversion without representative camera fixtures. | Not enabled. DNG and CR2/CR3, NEF/NRW, ARW, RAF, ORF, RW2 and PEF remain export-only. |

## Required gate before enabling another source family

1. Independent reviewer approves the exact package, version, licence notices and
   transitive/WASM codec licence.
2. The converter runs only inside a dedicated Photo Wall worker, has a host-side
   timeout, bounded source bytes and pixels, and cannot persist the original.
3. A real, redistributable fixture for each advertised extension passes decode,
   orientation, timeout/error and prepared-WebP admission tests.
4. Malformed-header, pixel-bomb and cross-format-spoof fixtures fail locally with
   no Photo Wall event or attachment.

## Sources consulted

- `https://github.com/hoppergee/heic-to` and its `LICENSE` file (LGPL-3.0).
- `https://github.com/alexcorvi/heic2any` and `LICENSE.md` (MIT project; browser
  environment limitation documented by its README).
- `https://github.com/photopea/UTIF.js` as packaged in `utif` 3.1.0.

No package was installed, no feature flag was enabled, and no Oracle action was
performed as part of this review.
