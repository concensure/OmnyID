# Gift registry for OmnyID Weddings: research and recommendation

Date: 13 December 2026. Target: Australian Gen Z engaged couples.

## 1. Bottom line

- **OmnyID has no gift registry.** It has a few stubs and one unused piece of plumbing (section 2).
- **Build a gift *page*, not a registry.** In Australia the demand is for cash. Product registries are
  now a small niche.
- **It is table stakes, not a differentiator.** Couples expect to be able to tell guests what to give,
  and free or cheap tools already do it.
- **Its viral value is indirect.** The invitation and RSVP page is what reaches guests. A gift section
  gives guests one more reason to open it.
- **Do not hold or process guest money.** Link out to a provider or show the couple's own details.

## 2. What OmnyID has today

Checked in the main checkout and the latest worktrees (WED-429, WED-457). RSVP and invitation code is
not in the current `agent/claude/WED-178` checkout.

| Item | Where | What it does |
|---|---|---|
| "Registry draft" artifact | `solid-ui/src/lib/weddingArtifactGenerationState.ts` | Internal planning file. States that it does not publish to an external registry. |
| "Registry" planning decision | `solid-ui/src/lib/weddingDecisionDefinitionState.ts` | Records create a registry, use an alternative, and similar. |
| `registry_stance` profile field | `wedding/assets/js/magnet-profile-fields.js` | Captures `registry`, `cash`, `nothing` or `undecided`. No registry is created. |
| Editorial content | `wedding/blog/wedding-gifts-registry-cash-etiquette.html` and others | Gift etiquette and amounts. |
| Invitation text-section links | `weddingRsvpInvitationSiteState.ts`, `wedding/invite/renderer.js` | Data model, server and guest page accept up to 8 link buttons. |

The last row matters. The guest page can already show a "Wishing well" button, but I found no control
in `WeddingRsvpInvitationSiteEditor.tsx` for a couple to add one. The guest page also already carries a
"Made with OmnyID Weddings" footer.

Public RSVP is gated by an environment flag in the code. I did not check whether it is on in
production.

## 3. The audience

- Average age at marriage is about 32 for brides and 33 for grooms
  ([Easy Weddings 2026][ew26]). ABS 2025 medians are 31.2 and 32.7 ([ABS][abs]).
- Gen Z (born from about 1997) is therefore the **younger, leading edge** of today's couples. Its share
  will grow over the next few years.
- **I found no Australian data on Gen Z wedding gifting.** Anything Gen Z-specific below comes from US
  surveys or is a hypothesis.

## 4. What Australians actually do with gifts

Easy Weddings 2026 annual report, more than 4,200 engaged and recently married couples
([report][ew26]):

| Couples' preferred gift option | Share |
|---|---|
| Wishing well | 61% |
| No gifts | 11% |
| No preference | 9% |
| Gift registry | 8% |
| Honeymoon registry | 7% |
| Other | 4% |

Related figures from the same report:

- Gift spend: A$380 from close friends and family, A$203 from others.
- Guests: 85 on average, against 108 originally planned.
- 59% are setting up a wedding website, 14% are unsure and 27% are not.
- Invitations: 66% physical, 23% email, 11% e-vite website.
- Top stressors: budget (24%) and the guest list (15%).

The sample is drawn from a vendor platform's audience, so treat it as indicative.

**US comparison.** The Knot's 2026 registry study (1,759 couples) reports that 82% created a registry,
89% of Gen Z couples did, 56% mix physical gifts with cash funds and 75% include a cash fund. Nearly
nine in ten said ease of use for guests matters most for cash funds ([The Knot][knot]). The US
registry habit is much stronger than Australia's, so do not copy US feature sets.

**Follow-up for our own content:** `wedding-gift-how-much-to-spend-australia.html` says 90% of couples
had a wishing well. That matches secondary reporting of the 2025 report, not the 2026 one. Label the
year or update it.

## 5. Viral marketing importance

**Verdict: moderate, and only as part of the guest page.**

Why it can help:

- One couple reaches roughly 85 guests, many of them peers of the couple.
- Zola's co-founder has described guest exposure (about 100 guests per couple) as a source of growth
  ([secondary source][dittofi]).
- A gift link gives guests a second reason to return after they have sent their RSVP. This is a
  hypothesis to test.

Why it is limited:

- RSVP already produces the visit. A gift section adds repeat visits, not new people.
- If the button leaves for another provider, that provider gets the guest's attention at the moment of
  payment.
- I found **no published data** on how many wedding guests later sign up to the couple's platform.

Illustrative arithmetic only. All rates below are **assumptions**, not measurements:

| Step | Assumption |
|---|---|
| Guests who see the page | 85 |
| Share who will plan a wedding within two years | 5% |
| Share of those who start with OmnyID because they saw it | 10% |
| New couples per couple | about 0.4 |

Under these assumptions the guest page is a useful acquisition channel but does not grow on its own
(that needs more than 1.0). The other loops in `virality strategy.md` (partner invite, vendor links)
are still needed.

**Rule to keep:** do not email or market to a couple's guest list. Zola has been criticised for using
guest emails to push registry purchases, and it would contradict OmnyID's privacy position.

## 6. Perceived value to couples

| What the couple wants | Perceived value | Basis |
|---|---|---|
| A polite, easy way to ask for money | High | 61% wishing well plus 7% honeymoon registry |
| Gifts, RSVP and details in one link | Medium to high | Ease of use ranks first in the US study; AU inference |
| Knowing who gave what, for thank-you notes | Medium | Praised in some reviews; hypothesis for AU |
| A product registry with retailer integrations | Low | 8% prefer a registry |
| Paying a fee for it | Low | Free substitutes: bank transfer, PayID, a card box |

The absence of the feature probably costs more than its presence earns: a couple comparing tools may
see a wedding site without gift support as incomplete. That is a judgement, not a measured result.

## 7. What competitors offer

Checked from public pages and search results in December 2026. Verify fees before quoting them.

| Service | Gift features | Cost and payout | Note |
|---|---|---|---|
| Easy Weddings (AU directory and planner) | Wishing well, honeymoon, deposit and custom funds; product registry of 20,000+ items; website link | Free setup; 3.95% of total deducted when the account closes; withdraw **after the wedding date** | The one AU directory I confirmed with this ([page][ewreg]) |
| PocketWell (AU) | Online wishing well, QR code, event page | Free to host; guest pays a fee (about 3.5% plus processing per its blog); weekly payouts, first one 5–7 business days | Vendor claims ([site][pw]) |
| EasyRegistry (AU) | Registry and wishing well | Free to create; A$39 once-off for card and PayPal; card fees come out of the gift | Vendor's own blog ([fees][er]) |
| Hitchd | Honeymoon registry and website | n/a | **Closing 31 December 2026** ([notice][hitchd]) |
| Joy | Registry and cash funds on the couple's website | Card fee shown at checkout | AU payout support not confirmed ([help][joy]) |
| Zola (US) | Registry, cash funds, website, group gifting | US-oriented | The Knot agreed in October 2026 to buy it ([report][knotzola]) |
| The Knot (US) | Registry and cash funds | US retailers | Weak fit for AU |
| Myer (AU retailer) | Traditional registry | Created in store ([FAQ][myer]) | High friction for a digital-first couple |
| Say I Do, WedBuild, Ivory Lane | None seen on the pages read | n/a | Planning and website tools |
| Bridebook | Could not read the page | n/a | Unverified |

I did not check other AU directories such as WedShed or Hello May.

## 8. Praise and pain points

Evidence here is thin. It comes from review sites, vendor pages and commentary. I found no independent
Australian guest research and no usable Reddit threads.

**What people praise**

- Quick setup and easy changes (Zola reviews, [Trustpilot][zolatp]).
- Physical gifts and a honeymoon fund in one place (same source).
- Tracking guests and gifts together (same source).
- Discounts on unpurchased registry items (US model).
- Avoiding wrapped-gift logistics on the day (PocketWell testimonials, which are vendor-selected).

**What people complain about**

- **Money stuck behind verification or payout steps.** Several 2026 Zola reviews report withheld or
  hard-to-withdraw cash funds. Zola replies that identity checks protect the account owner. Zola's
  Trustpilot score was 1.5 from 175 reviews, a self-selected sample ([Trustpilot][zolatp]).
- **Gifts late or never arriving**, and linked external registries not syncing, causing duplicates.
- **Fees** that are stacked or only visible late.
- **Etiquette discomfort.** Some guests dislike being asked for cash or being told what to fund,
  especially requests to pay for the wedding itself ([commentary][patch]).
- **Fraud risk.** Bank details printed on invitations or sent in messages can be copied or swapped in a
  payment-redirection scam ([vendor guidance][pwbank]).

## 9. Gaps OmnyID could address

"Partly served" means at least one competitor addresses it.

| Gap | Evidence | How served today | OmnyID opportunity |
|---|---|---|---|
| Gifts live apart from RSVP and details | AU research in this repo | Partly (Easy Weddings, Joy) | One private guest link for reply, details and gift |
| Guests cannot tell that payment details are genuine | Vendor guidance, general scam advice | Weakly | Show details only behind the guest's protected link, with a "we will never change these by message" note |
| Money locked until after the wedding, or percentage fees | Easy Weddings terms | Partly (PocketWell, direct PayID) | Money goes straight to the couple |
| Asking for money feels awkward | Commentary | Partly (wording guides) | Wording templates, a stated purpose, a clear "your presence is enough", no visible amounts or leaderboard |
| Thank-you follow-up is manual | Inference | Partly | Private per-household "gift received / thanked" list tied to the RSVP guest list |
| Guest and gift data held by ad or lead businesses | Zola criticism | Weakly | End-to-end encrypted gift notes |
| Hitchd users need a new home | Closure notice | Others are recruiting | Short content window before 31 December |
| Cash customs across cultures (for example red envelopes) | Hypothesis only | Unknown | Ask in interviews before building |

## 10. Recommendation

### Phase 1: gift section on the invitation (small)

1. Add link editing to the invitation text section, or a dedicated gift section with presets:
   wishing well link, registry link, charity, "no gifts".
2. Offer two or three wording templates.
3. Let the couple paste any provider's link. Do not favour one.
4. Show PayID or bank details only on the protected household view, never on the public page. PayID
   shows the recipient's name before the guest sends, which helps them check it.
5. Count gift-section opens and link clicks, without identifying individual guests.

A link control should need little or no server change, since `links` is already accepted. A new section
type would need server validation in `src/server/wedding_rsvp_invitation_site_routes.rs`.

### Phase 2: private gift and thank-you tracker

Couple marks gifts against households and ticks off thank-you notes. Encrypted, and never visible to
guests.

### Do not build

- Your own payment holding or cash fund. It may make OmnyID a non-cash payment facility needing an AFS
  licence or an exemption ([overview][ncp]). Get legal advice before any money flow.
- A product catalogue or retailer integrations. Demand does not justify the effort.

### Possible later

Referral or affiliate arrangement with an AU wishing-well provider. Disclose it to couples, as the
current disclosures page would require review.

## 11. Validate before building past Phase 1

| Question | How | Signal to continue |
|---|---|---|
| Do our couples want cash, registry or nothing? | Read existing `registry_stance` values, if collected with consent | Mostly `cash` or `registry` |
| Do couples add a gift section? | Ship Phase 1 | Over 50% of published invitations |
| Do guests use it? | Click counts | Over 25% of households open it |
| Do guests come back to OmnyID? | Footer clicks and sign-ups from guest pages | Any measurable sign-ups |
| What annoys Gen Z couples? | 8–10 interviews with couples aged under 30 | Repeated, specific complaints |

The thresholds are proposed starting points, not benchmarks.

## 12. Confidence

| Claim | Confidence |
|---|---|
| OmnyID has no registry feature | High for code searched |
| AU couples prefer cash to product registries | High |
| Competitor features and fees | Medium; some are vendor self-descriptions |
| Pain points | Low to medium; small, self-selected samples |
| Gen Z-specific preferences | Low; no AU data found |
| Viral impact | Low; arithmetic rests on assumptions |

[ew26]: https://assets.easyweddings.com/files/2026/02/12092848/EW-Annual-Survey-2026-LowRes.pdf
[abs]: https://www.abs.gov.au/statistics/people/people-and-communities/marriages-and-divorces-australia/latest-release
[knot]: https://www.theknotww.com/press-releases/the-knot-worldwide-releases-2026-annual-registry-study
[dittofi]: https://www.dittofi.com/learn/how-to-build-a-website-like-zola
[ewreg]: https://www.easyweddings.com.au/registry/
[pw]: https://www.pocketwell.com.au/
[er]: https://blog.easyregistry.com.au/wishing-well-and-honeymoon-fund-fees
[hitchd]: https://www.hitchd.com/pricing
[joy]: https://withjoy.com/help/en/articles/8328016-how-do-i-contribute-to-a-honeymoon-or-cash-fund
[knotzola]: https://thedailyrecord.com/2026/10/15/knot-worldwide-to-acquire-zola-wedding-industry/
[myer]: https://www.myer.com.au/content/faq
[zolatp]: https://www.trustpilot.com/review/zola.com
[patch]: https://patch.com/us/across-america/wedding-cash-registries-spark-etiquette-debate-among-guests
[pwbank]: https://www.pocketwell.com.au/blog/bank-details-on-wedding-invitation-australia
[ncp]: https://clicklegal.com.au/blog/ncp-facilities-fintech-payment-platforms-afsl/
