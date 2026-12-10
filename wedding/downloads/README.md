# Wedding Day Binder release assets

The cover image is versioned here. The two large PDF build artefacts are deliberately
hot-synced at release time rather than committed to Git.

| Public file | Reviewed source | SHA-256 |
|---|---|---|
| `wedding-day-binder-fillable.pdf` | `Documents/marketing/wedding planning/posts/magnet/day of binder/pdf/fillable/wedding-day-binder-templates-01-40.pdf` | `b520fef9d32968e6499ceb167b06bc61eb4673031d8865dc5bb8ff96af2ce26f` |
| `wedding-day-binder-print.pdf` | `Documents/marketing/wedding planning/posts/magnet/day of binder/pdf/print/wedding-day-binder-templates-01-40.pdf` | `9ed9abbae847f050689e1ecfc2c3ce1dacaaaf46f94a62e29802ecf68191c206` |
| `binder-cover.jpg` | `wedding landing page/binder-email/binder-cover.jpg` | `0b086fcfc737dcc4c7a5c36f9974194c3fb52ad3a269c049954f71856eccab63` |

Before enabling `OMNYID_WEDDING_BINDER_ENABLED`, copy the exact PDFs to this public
directory, verify these hashes on the server, and complete one Gmail and one Outlook
receipt check. A provider acceptance alone is not receipt evidence.

The PDFs are server-managed release assets and deliberately remain outside Git. The
two exact public paths are served by dedicated Caddy attachment handlers before the
general Wedding static route. A static release must preserve both files and verify
their hashes; do not replace them with an email-only flow or a browser-preview-only
response.
