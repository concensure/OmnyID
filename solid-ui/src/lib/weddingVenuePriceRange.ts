import { SYDNEY_WEDDING_MONTHLY_INDICES } from "./weddingVendorSeasonalCostState";

/** Stored in the existing seasonal_price_list text attribute, never in a quote field. */
export type VenuePriceBaseline = {
  model: "sydney-package-2"; currency: "AUD"; low: number; high: number | null;
  anchor: "seasonal_range" | "peak_saturday" | "range_unknown" | "from_unknown" | "from_sunday";
  observedOn: string; sourceUrl: string; conditions: string; region: "greater_sydney";
};
export type VenuePriceRange = {
  low: number; high: number; totalLow: number | null; totalHigh: number | null;
  date: string | null; guests: number | null; confidence: number; label: string; note: string; sourceUrl: string;
};
export function readVenuePriceBaseline(value: unknown): VenuePriceBaseline | null {
  try {
    const data = typeof value === "string" ? JSON.parse(value) : value;
    if (!data || data.model !== "sydney-package-2" || data.currency !== "AUD" || data.region !== "greater_sydney"
      || !Number.isFinite(data.low) || data.low <= 0 || data.low > 5000
      || (data.high !== null && (!Number.isFinite(data.high) || data.high < data.low || data.high > 5000))
      || !["seasonal_range", "peak_saturday", "range_unknown", "from_unknown", "from_sunday"].includes(data.anchor)
      || typeof data.conditions !== "string" || data.conditions.length > 1500
      || !/^https:\/\/www\.wedlockers\.com\.au\//.test(data.sourceUrl)
      || !parseVenuePricingDate(data.observedOn)) return null;
    return data as VenuePriceBaseline;
  } catch { return null; }
}
export function parseVenuePricingDate(value: unknown): Date | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? date : null;
}
const money = (value: number) => new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: 0 }).format(value);

export function estimateVenuePriceRange(baseline: VenuePriceBaseline, dateValue?: string | null, guestCount?: number | null, minimumSpend = 0, now = new Date()): VenuePriceRange | null {
  const observed = parseVenuePricingDate(baseline.observedOn);
  // An old price should become a question, not an evergreen cheap recommendation.
  if (!observed || now.getTime() - observed.getTime() > 548 * 86400000) return null;
  const date = parseVenuePricingDate(dateValue);
  const guests = typeof guestCount === "number" && Number.isInteger(guestCount) && guestCount > 0 && guestCount <= 10000 ? guestCount : null;
  const month = date ? SYDNEY_WEDDING_MONTHLY_INDICES[date.getUTCMonth() + 1] : null;
  // All-inclusive packages have less seasonal variation than bare room hire.
  const season = month ? month.catering / 115 : 1;
  const weekday = date ? date.getUTCDay() === 6 ? 1 : [0, 5].includes(date.getUTCDay()) ? 0.95 : 0.9 : 1;
  let low = baseline.low, high = baseline.high ?? baseline.low * 1.6;
  if (date && ["peak_saturday", "seasonal_range"].includes(baseline.anchor)) {
    const centre = (baseline.high ?? baseline.low) * season * weekday;
    low = Math.max(baseline.low, centre * 0.9);
    high = Math.max(low, centre * 1.1);
  } else if (date) {
    // Unknown package/date mix: retain the advertised floor and widen the estimate;
    // do not pretend the cheapest published rate is a normal Saturday rate.
    const demand = (season - 85 / 115) / (1 - 85 / 115);
    const referenceDay = baseline.anchor === "from_sunday" ? 0.95 : 1;
    low = baseline.low * Math.max(1, weekday / referenceDay);
    high = Math.max(low, high * (1 + Math.max(0, demand) * 0.1) * Math.max(1, weekday / referenceDay));
  }
  // Future-year drift widens only the upper bound; not an asserted inflation forecast.
  const years = date ? Math.max(0, date.getUTCFullYear() - observed.getUTCFullYear()) : 0;
  high *= 1 + Math.min(years * 0.04, 0.3);
  low = Math.floor(low / 5) * 5; high = Math.ceil(high / 5) * 5;
  const minimum = Number.isFinite(minimumSpend) && minimumSpend > 0 ? minimumSpend : 0;
  const totalLow = guests ? Math.max(minimum, low * guests) : null;
  const totalHigh = guests ? Math.max(minimum, high * guests) : null;
  return { low, high, totalLow, totalHigh, date: date ? dateValue! : null, guests, confidence: date && baseline.high !== null ? 0.45 : 0.3,
    label: `${money(low)}–${money(high)} per guest${totalLow !== null ? ` · ${money(totalLow)}–${money(totalHigh!)} for ${guests}` : ""}`,
    sourceUrl: baseline.sourceUrl,
    note: `Planning estimate${date ? ` for ${dateValue}` : "; choose an exact date to refine"}, not a quote. ${baseline.conditions} Package inclusions, minimum spend, ceremony fees and holiday surcharges need confirmation. No extra venue hire has been assumed. Source checked ${baseline.observedOn}; model sydney-package-2.`,
  };
}
