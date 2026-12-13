import priceData from "@/lib/wedding-celebrant-prices.v1.json" with { type: "json" };

export type WeddingCelebrantServiceId =
  | "legals"
  | "short"
  | "full"
  | "mc"
  | "coordPart"
  | "coordFull"
  | "bilingual";

export type WeddingCelebrantService = {
  id: WeddingCelebrantServiceId;
  label: string;
  hint: string;
  group: "ceremony" | "coordination" | "extra";
};

export const WEDDING_CELEBRANT_SERVICES: readonly WeddingCelebrantService[] = [
  { id: "legals", label: "Legals only", hint: "Paperwork and witnesses", group: "ceremony" },
  { id: "short", label: "Short or elopement", hint: "Brief ceremony", group: "ceremony" },
  { id: "full", label: "Full ceremony", hint: "Personalised", group: "ceremony" },
  { id: "mc", label: "Reception MC", hint: "Hosts the reception", group: "extra" },
  { id: "coordPart", label: "Part-time coordinator", hint: "Up to 6 hours", group: "coordination" },
  { id: "coordFull", label: "Full-day coordinator", hint: "7 hours or more", group: "coordination" },
  { id: "bilingual", label: "Bilingual ceremony", hint: "Added to a ceremony", group: "extra" },
];

const CEREMONY_IDS: readonly WeddingCelebrantServiceId[] = ["legals", "short", "full"];

type Provider = { name: string; kind: string; url: string; vendorId?: string };
type Offer = { p: number; s: string[]; price: number; requires?: string[] };

const PROVIDERS = priceData.providers as Provider[];
const OFFERS = priceData.offers as Offer[];
export const WEDDING_CELEBRANT_PRICES_AS_OF: string = priceData.asOf;

// Below this many providers, the direct sample is blended with a component-based estimate.
const FULL_SAMPLE = 12;
const BLEND_PSEUDO_COUNT = 5;
const MIN_LOG_SIGMA = 0.15;
const COMPONENT_CORRELATION = 0.3;

export type WeddingCelebrantQuote = {
  name: string;
  kind: string;
  url: string;
  vendorId: string | null;
  price: number;
};

export type WeddingCelebrantDistribution = {
  mu: number;
  sigma: number;
  providerCount: number;
  celebrantCount: number;
  estimated: boolean;
  confidence: "good" | "small" | "rough";
  quotes: WeddingCelebrantQuote[];
};

export type WeddingCelebrantPriceVerdict = {
  shareAtOrBelow: number;
  tail: number;
  band: "very-rare" | "rare" | "less-common" | "common";
  label: string;
  hue: number;
  color: string;
};

// How many sampled celebrants publish each service, alone or inside a package.
export function weddingCelebrantServiceCounts(): Record<WeddingCelebrantServiceId, number> {
  const entries = WEDDING_CELEBRANT_SERVICES.map((service) => [service.id, PROVIDERS
    .filter((provider, index) => provider.kind === "celebrant"
      && OFFERS.some((offer) => offer.p === index && offer.s.includes(service.id)))
    .length]);
  return Object.fromEntries(entries) as Record<WeddingCelebrantServiceId, number>;
}

export const WEDDING_CELEBRANT_SAMPLE_SIZE: number = PROVIDERS
  .filter((provider) => provider.kind === "celebrant").length;

export function toggleWeddingCelebrantService(
  selected: readonly WeddingCelebrantServiceId[],
  id: WeddingCelebrantServiceId,
): WeddingCelebrantServiceId[] {
  if (selected.includes(id)) {
    const next = selected.filter((item) => item !== id);
    // Bilingual delivery is only ever sold on top of a ceremony.
    return next.some((item) => CEREMONY_IDS.includes(item))
      ? next
      : next.filter((item) => item !== "bilingual");
  }
  const service = WEDDING_CELEBRANT_SERVICES.find((item) => item.id === id)!;
  const exclusive = service.group === "extra"
    ? []
    : WEDDING_CELEBRANT_SERVICES.filter((item) => item.group === service.group).map((item) => item.id);
  const next = selected.filter((item) => !exclusive.includes(item));
  if (id === "bilingual" && !next.some((item) => CEREMONY_IDS.includes(item))) next.push("full");
  next.push(id);
  return WEDDING_CELEBRANT_SERVICES.map((item) => item.id).filter((item) => next.includes(item));
}

function requirementsMet(offer: Offer, selected: ReadonlySet<string>): boolean {
  return (offer.requires ?? []).every((need) => need === "ceremony"
    ? CEREMONY_IDS.some((id) => selected.has(id))
    : selected.has(need));
}

// Every way one provider can sell exactly the selected services.
function providerPrices(offers: readonly Offer[], selected: ReadonlySet<string>): number[] {
  const usable = offers.filter((offer) => offer.s.every((id) => selected.has(id))
    && requirementsMet(offer, selected));
  const bundles = usable.filter((offer) => offer.s.length === selected.size);
  if (selected.size > 1 && bundles.some((offer) => !offer.requires)) {
    return bundles.map((offer) => offer.price);
  }
  const combine = (remaining: ReadonlySet<string>): number[] => {
    const first = [...remaining][0];
    if (first === undefined) return [0];
    const parts = usable.filter((offer) => offer.s.includes(first)
      && offer.s.every((id) => remaining.has(id)));
    const addOns = parts.filter((offer) => offer.requires);
    // A provider with several add-on rates charges the one for the biggest package.
    const best = Math.max(0, ...addOns.map((offer) => offer.requires!.length));
    const choices = addOns.length > 0
      ? addOns.filter((offer) => offer.requires!.length === best)
      : parts;
    return choices.flatMap((offer) => {
      const rest = new Set([...remaining].filter((id) => !offer.s.includes(id)));
      return combine(rest).map((price) => price + offer.price);
    });
  };
  return combine(selected);
}

function quotesFor(selected: ReadonlySet<string>): { provider: Provider; prices: number[] }[] {
  return PROVIDERS.flatMap((provider, index) => {
    const prices = providerPrices(OFFERS.filter((offer) => offer.p === index), selected);
    return prices.length > 0 ? [{ provider, prices }] : [];
  });
}

// One provider, one vote: a celebrant listing five tiers must not count five times.
function logFit(groups: readonly number[][]): { mu: number; variance: number } | null {
  if (groups.length === 0) return null;
  const points = groups.flatMap((prices) =>
    prices.map((price) => ({ x: Math.log(price), weight: 1 / prices.length })));
  const mu = points.reduce((sum, point) => sum + point.x * point.weight, 0) / groups.length;
  const variance = points.reduce((sum, point) => sum + point.weight * (point.x - mu) ** 2, 0)
    / Math.max(1, groups.length - 1);
  return { mu, variance };
}

// How much cheaper a ceremony + MC package is than buying both from the same person.
function bundleDiscount(): number {
  const ratios = PROVIDERS.flatMap((_, index) => {
    const own = OFFERS.filter((offer) => offer.p === index);
    const mean = (ids: string) => {
      const prices = own.filter((offer) => offer.s.join("+") === ids && !offer.requires)
        .map((offer) => offer.price);
      return prices.length ? prices.reduce((a, b) => a + b, 0) / prices.length : null;
    };
    const bundle = mean("full+mc");
    const ceremony = mean("full");
    const mc = mean("mc");
    return bundle && ceremony && mc ? [bundle / (ceremony + mc)] : [];
  }).sort((a, b) => a - b);
  if (ratios.length === 0) return 1;
  return Math.min(1, ratios[Math.floor(ratios.length / 2)]!);
}

const BUNDLE_DISCOUNT = bundleDiscount();

// Sum of the market prices of each part, matched back to a log-normal.
function composedFit(selected: readonly WeddingCelebrantServiceId[]) {
  const parts = selected.map((id) => {
    // Bilingual is only priced as an add-on, so its market is read alongside a ceremony.
    if (id === "bilingual") {
      const prices = PROVIDERS.map((_, index) => OFFERS
        .filter((offer) => offer.p === index && offer.s.join() === "bilingual")
        .map((offer) => offer.price)).filter((group) => group.length > 0);
      return logFit(prices);
    }
    return logFit(quotesFor(new Set([id])).map((quote) => quote.prices));
  });
  if (parts.some((part) => part === null)) return null;
  const moments = parts.map((part) => {
    const mean = Math.exp(part!.mu + part!.variance / 2);
    return { mean, sd: mean * Math.sqrt(Math.expm1(part!.variance)) };
  });
  let mean = moments.reduce((sum, item) => sum + item.mean, 0);
  let variance = 0;
  moments.forEach((a, i) => moments.forEach((b, j) => {
    variance += (i === j ? 1 : COMPONENT_CORRELATION) * a.sd * b.sd;
  }));
  if (selected.includes("mc") && selected.some((id) => CEREMONY_IDS.includes(id))) {
    mean *= BUNDLE_DISCOUNT;
    variance *= BUNDLE_DISCOUNT ** 2;
  }
  const logVariance = Math.log1p(variance / mean ** 2);
  return { mu: Math.log(mean) - logVariance / 2, variance: logVariance };
}

export function buildWeddingCelebrantDistribution(
  selected: readonly WeddingCelebrantServiceId[],
): WeddingCelebrantDistribution | null {
  if (selected.length === 0) return null;
  const matches = quotesFor(new Set(selected));
  const count = matches.length;
  const direct = logFit(matches.map((match) => match.prices));
  const needsEstimate = selected.length > 1 && count < FULL_SAMPLE;
  const composed = needsEstimate ? composedFit(selected) : null;
  let fit = direct;
  if (composed) {
    const weight = direct ? count / (count + BLEND_PSEUDO_COUNT) : 0;
    const directFit = direct ?? composed;
    const directVariance = count > 1 ? directFit.variance : composed.variance;
    fit = {
      mu: weight * directFit.mu + (1 - weight) * composed.mu,
      variance: weight * directVariance + (1 - weight) * composed.variance
        + weight * (1 - weight) * (directFit.mu - composed.mu) ** 2,
    };
  }
  if (!fit) return null;
  return {
    mu: fit.mu,
    sigma: Math.max(MIN_LOG_SIGMA, Math.sqrt(fit.variance)),
    providerCount: count,
    celebrantCount: matches.filter((match) => match.provider.kind === "celebrant").length,
    estimated: Boolean(composed),
    confidence: count >= FULL_SAMPLE ? "good" : count >= BLEND_PSEUDO_COUNT ? "small" : "rough",
    quotes: matches.map(({ provider, prices }) => ({
      name: provider.name,
      kind: provider.kind,
      url: provider.url,
      vendorId: provider.vendorId ?? null,
      price: Math.min(...prices),
    })).sort((a, b) => a.price - b.price),
  };
}

// Abramowitz & Stegun 7.1.26; accurate to about 1e-7.
function normalCdf(z: number): number {
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const erf = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t
    + 0.254829592) * t * Math.exp(-x * x);
  return z >= 0 ? (1 + erf) / 2 : (1 - erf) / 2;
}

// Bell-curve cut-offs on the share of the market beyond the price, mapped onto the colour wheel.
const HUE_STOPS: readonly [tail: number, hue: number][] = [
  [0.025, 0],
  [0.05, 30],
  [0.2, 55],
  [0.5, 125],
];

export function weddingCelebrantPriceHue(tail: number): number {
  const upper = HUE_STOPS.findIndex(([stop]) => tail <= stop);
  if (upper === 0) return HUE_STOPS[0]![1];
  if (upper < 0) return HUE_STOPS[HUE_STOPS.length - 1]![1];
  const [fromTail, fromHue] = HUE_STOPS[upper - 1]!;
  const [toTail, toHue] = HUE_STOPS[upper]!;
  return Math.round(fromHue + ((tail - fromTail) / (toTail - fromTail)) * (toHue - fromHue));
}

export function buildWeddingCelebrantPriceVerdict(
  distribution: WeddingCelebrantDistribution,
  price: number,
): WeddingCelebrantPriceVerdict {
  const shareAtOrBelow = price > 0
    ? normalCdf((Math.log(price) - distribution.mu) / distribution.sigma)
    : 0;
  const tail = Math.min(shareAtOrBelow, 1 - shareAtOrBelow);
  const band = tail < 0.025 ? "very-rare"
    : tail < 0.05 ? "rare"
      : tail < 0.2 ? "less-common"
        : "common";
  const side = shareAtOrBelow < 0.5 ? "low" : "high";
  const label = band === "common" ? "Common price"
    : band === "less-common" ? `Less common: on the ${side} side`
      : band === "rare" ? `Rare: unusually ${side}`
        : `Very rare: far ${side === "low" ? "below" : "above"} the usual price`;
  const hue = weddingCelebrantPriceHue(tail);
  return { shareAtOrBelow, tail, band, label, hue, color: band === "common" ? "#347C76" : band === "less-common" ? "#AD823E" : band === "rare" ? "#B06F58" : "#A65365" };
}

// `include` widens the scale so a price the couple already chose never moves under them.
export function weddingCelebrantPriceRange(
  distribution: WeddingCelebrantDistribution,
  include?: number | null,
) {
  const roundTo50 = (value: number) => Math.round(value / 50) * 50;
  const prices = distribution.quotes.map((quote) => quote.price);
  if (include) prices.push(include);
  const low = Math.min(Math.exp(distribution.mu - 2.8 * distribution.sigma), ...prices);
  const high = Math.max(Math.exp(distribution.mu + 2.8 * distribution.sigma), ...prices);
  return {
    min: Math.max(50, Math.floor(low / 50) * 50),
    max: Math.ceil(high / 50) * 50,
    median: roundTo50(Math.exp(distribution.mu)),
    commonLow: roundTo50(Math.exp(distribution.mu - 0.8416 * distribution.sigma)),
    commonHigh: roundTo50(Math.exp(distribution.mu + 0.8416 * distribution.sigma)),
  };
}

// The same colours as the slider, laid out across its whole range.
export function weddingCelebrantPriceGradient(
  distribution: WeddingCelebrantDistribution,
  include?: number | null,
): string {
  const { min, max } = weddingCelebrantPriceRange(distribution, include);
  const stops = Array.from({ length: 25 }, (_, index) => {
    const price = min + ((max - min) * index) / 24;
    const verdict = buildWeddingCelebrantPriceVerdict(distribution, price);
    return `${verdict.color} ${((index / 24) * 100).toFixed(1)}%`;
  });
  return `linear-gradient(to right, ${stops.join(", ")})`;
}

export type WeddingCelebrantPriceChoice = {
  services: WeddingCelebrantServiceId[];
  price: number | null;
};

const CHOICE_KEY_PREFIX = "omnyid.wedding.celebrant-price.";

export function loadWeddingCelebrantPriceChoice(
  weddingPlanId: string,
  storage: Pick<Storage, "getItem"> = localStorage,
): WeddingCelebrantPriceChoice | null {
  try {
    const parsed = JSON.parse(storage.getItem(`${CHOICE_KEY_PREFIX}${weddingPlanId}`) ?? "null");
    if (!parsed || !Array.isArray(parsed.services)) return null;
    const services = WEDDING_CELEBRANT_SERVICES.map((item) => item.id)
      .filter((id) => parsed.services.includes(id));
    const price = typeof parsed.price === "number" && parsed.price > 0 ? parsed.price : null;
    return { services, price };
  } catch {
    // A blocked or corrupted store only loses the remembered selection.
    return null;
  }
}

export function saveWeddingCelebrantPriceChoice(
  weddingPlanId: string,
  choice: WeddingCelebrantPriceChoice,
  storage: Pick<Storage, "setItem"> = localStorage,
): void {
  try {
    storage.setItem(`${CHOICE_KEY_PREFIX}${weddingPlanId}`, JSON.stringify(choice));
  } catch {
    // Private browsing can refuse writes; the on-screen choice still works.
  }
}
