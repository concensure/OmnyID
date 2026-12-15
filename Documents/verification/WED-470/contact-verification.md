# Celebrant contact verification

The workbook lacked phone numbers for four rows requesting calls. Public business contact details were checked on 15 December 2026 before import:

- Jaimee Powditch — The Country Road Celebrant, official home page, 0429 467 807.
- Nadiana Albistur — Celebrate Me Nadi, official home page, 0449 160 404.
- Kristy Lovell-Meizer — Do It With Love, official home page, 0405 388 146. The workbook's funeral-business link was not treated as the celebrant's contact source.
- Adam Seeney — Married By Adam, matched identity and the Wedding Diaries Newcastle celebrant listing, 0431 821 954. The official site did not expose a phone number in the retrieved page.

Exact source URLs and per-record provenance are retained in celebrant-import.json. The existing shared vendor crawler was used; its raw cache is retained locally at C:/temp/wed470-celebrant-contact-checks, outside the release package. An unrelated funeral-site about-us URL returned 404 and was not used to invent a contact.

No ownership, publication opt-out or existing nonempty contact value was replaced. Newly imported records are unclaimed; spreadsheet inclusion is not a claim that current registration was independently verified.
