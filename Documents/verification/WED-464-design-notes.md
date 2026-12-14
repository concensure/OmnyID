# WED-464 implementation decisions

Diary adds opt-in custom vector mood stickers (including ecstatic, surprised and sad),
energy and period notes to the existing editor/timeline. Persist both allowlisted
keys and equivalent readable text through the current private `diary_entry` AFP path.
Period notes are personal observations, with no fertility or medical predictions.
Details are collapsed by default and all icons have visible readable names. Existing
account-scoped local mirrors remain; failed sync is explicitly reported rather than
silently claimed successful. No diary content is published or shared with a partner.

Calendar input uses supplied CSV SHA256
`095d2d3e1d98f908843bdbd5cfac2fa2d0085382cb5892b734a7a46bd2b6bc30`.
Ranks use the proportion of source dates with strictly smaller counts, preserving
ties. Bands are 0–2, 2–5, 5–20, 20–80, 80–95, 95–98 and 98–100 percentiles. These
are contiguous historical percentile ranges, not a fitted Gaussian distribution.
Bright rose-red highlights the top 2%; neutral slate covers the middle and cool blue
the quiet tail. Text/accessible labels convey every colour's meaning.

Future dates match month + weekday + ordinal occurrence in 2025. The example
22 November 2025 is the fourth Saturday (the third is 15 November). Missing fifth
occurrences use the last same-month weekday in the source and are marked as a
fallback. Leap days use this same weekday-occurrence rule. Movable holidays are not
predicted; the info disclosure explains limits and source date/count.

Existing onboarding mini calendar is enriched in place. Shared date controls cover
the overview, next-step and decision-card editor, setup checklist and quote scenarios.
Task due dates and RSVP deadlines are not wedding-date popularity decisions.
