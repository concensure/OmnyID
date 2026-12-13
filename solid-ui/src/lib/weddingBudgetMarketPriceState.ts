import type { WeddingBudgetCategoryId } from "@/lib/weddingBudgetAllocationState";
import { weddingAccountScopedStorageKey } from "@/lib/weddingLocalAccountScope";

export type WeddingBudgetMarketService = {
  id: string;
  label: string;
  hint: string;
  group?: string;
  low: number;
  typical: number;
  high: number;
};

export type WeddingBudgetMarketGuide = {
  asOf: string;
  sourceLabel: string;
  sourceUrl: string;
  services: readonly WeddingBudgetMarketService[];
};

/**
 * Australian public-price planning benchmarks, reviewed 2026-12-13. The
 * national medians come from Easy Weddings' 2026 annual survey; the broad
 * low/high bands are deliberately conservative published market ranges. They
 * are orientation only, never a quote or vendor ranking.
 */
export const WEDDING_BUDGET_MARKET_GUIDES: Partial<Record<WeddingBudgetCategoryId, WeddingBudgetMarketGuide>> = {
  venue_ceremony: {
    asOf: "13 December 2026", sourceLabel: "Easy Weddings annual survey and Australian market ranges", sourceUrl: "https://www.easyweddings.com.au/articles/wedding-cost/",
    services: [
      { id: "venue", label: "Reception venue", hint: "Room hire or minimum spend", low: 8000, typical: 17518, high: 30000 },
      { id: "ceremony_setup", label: "Ceremony setup / hire", hint: "Chairs, arbour or basic equipment", low: 500, typical: 2203, high: 6000 },
      { id: "coordination", label: "Coordinator or planner", hint: "On-the-day to full planning", low: 1200, typical: 4654, high: 9000 },
    ],
  },
  catering_drinks: {
    asOf: "13 December 2026", sourceLabel: "Easy Weddings annual survey and Australian market ranges", sourceUrl: "https://assets.easyweddings.com/files/2026/02/12092848/EW-Annual-Survey-2026-LowRes.pdf#page=20",
    services: [
      { id: "alternate_drop", label: "Alternate-drop meal", hint: "Seated reception catering", group: "meal", low: 6000, typical: 9500, high: 20000 },
      { id: "feast_buffet", label: "Feast or buffet", hint: "Shared or self-serve meal", group: "meal", low: 5000, typical: 8000, high: 16000 },
      { id: "cocktail", label: "Cocktail / canapés", hint: "Standing food service", group: "meal", low: 4500, typical: 7500, high: 15000 },
      { id: "drinks", label: "Drinks package or bar tab", hint: "Only if not in the venue package", low: 2500, typical: 5500, high: 12000 },
      { id: "late_night", label: "Late-night food", hint: "Optional snack or food truck", low: 800, typical: 1800, high: 4500 },
    ],
  },
  photo_video: {
    asOf: "13 December 2026", sourceLabel: "Easy Weddings annual survey and Australian market ranges", sourceUrl: "https://www.easyweddings.com.au/articles/wedding-cost/",
    services: [
      { id: "photography", label: "Photography", hint: "Edited gallery and coverage", low: 2500, typical: 3657, high: 7000 },
      { id: "videography", label: "Videography", hint: "Highlight film and ceremony edit", low: 2000, typical: 3125, high: 6000 },
      { id: "album", label: "Album or print package", hint: "Optional physical keepsake", low: 500, typical: 1200, high: 3000 },
    ],
  },
  attire_beauty: {
    asOf: "13 December 2026", sourceLabel: "Easy Weddings annual survey and Australian market ranges", sourceUrl: "https://www.easyweddings.com.au/articles/wedding-cost/",
    services: [
      { id: "dress", label: "Wedding dress and alterations", hint: "Dress, fitting and essentials", low: 1500, typical: 2737, high: 6000 },
      { id: "formalwear", label: "Suits / formalwear", hint: "Hire or buy for the couple", low: 800, typical: 2102, high: 5000 },
      { id: "hair_makeup", label: "Hair and makeup", hint: "Trial and wedding-day services", low: 500, typical: 1024, high: 2500 },
    ],
  },
  flowers_decor: {
    asOf: "13 December 2026", sourceLabel: "Easy Weddings annual survey and Australian market ranges", sourceUrl: "https://assets.easyweddings.com/files/2026/02/12092848/EW-Annual-Survey-2026-LowRes.pdf#page=24",
    services: [
      { id: "personal_flowers", label: "Personal flowers", hint: "Bouquets and buttonholes", low: 500, typical: 1100, high: 2500 },
      { id: "ceremony_florals", label: "Ceremony florals", hint: "Arbour, aisle or plinths", low: 800, typical: 2200, high: 5500 },
      { id: "reception_florals", label: "Reception flowers", hint: "Centrepieces and styling", low: 900, typical: 2639, high: 6500 },
      { id: "decor_hire", label: "Decor / furniture hire", hint: "Styling items and delivery", low: 1200, typical: 2203, high: 6000 },
    ],
  },
  entertainment_music: {
    asOf: "13 December 2026", sourceLabel: "Easy Weddings annual survey and Australian market ranges", sourceUrl: "https://www.easyweddings.com.au/articles/wedding-cost/",
    services: [
      { id: "dj", label: "DJ", hint: "Reception music", group: "music", low: 1000, typical: 2142, high: 4000 },
      { id: "live_band", label: "Live band", hint: "Reception performance", group: "music", low: 2500, typical: 4500, high: 9000 },
      { id: "ceremony_music", label: "Ceremony musician", hint: "Acoustic or instrumental set", low: 600, typical: 1400, high: 3000 },
      { id: "photo_booth", label: "Photo booth", hint: "Optional guest activity", low: 700, typical: 1038, high: 2200 },
    ],
  },
};

export type WeddingBudgetMarketChoice = { services: string[]; price: number | null };
export type WeddingBudgetMarketVerdict = { label: string; color: string };

export function toggleWeddingBudgetMarketService(categoryId: WeddingBudgetCategoryId, selected: readonly string[], id: string): string[] {
  const guide = WEDDING_BUDGET_MARKET_GUIDES[categoryId];
  const service = guide?.services.find((item) => item.id === id);
  if (!guide || !service) return [...selected];
  if (selected.includes(id)) return selected.filter((item) => item !== id);
  const excluded = service.group ? guide.services.filter((item) => item.group === service.group).map((item) => item.id) : [];
  return guide.services.map((item) => item.id).filter((candidate) => (candidate === id || selected.includes(candidate)) && !excluded.includes(candidate) || candidate === id);
}

export function weddingBudgetMarketTotals(categoryId: WeddingBudgetCategoryId, selected: readonly string[]) {
  const services = WEDDING_BUDGET_MARKET_GUIDES[categoryId]?.services.filter((item) => selected.includes(item.id)) ?? [];
  return services.reduce((totals, service) => ({
    low: totals.low + service.low,
    typical: totals.typical + service.typical,
    high: totals.high + service.high,
  }), { low: 0, typical: 0, high: 0 });
}

export function weddingBudgetMarketRange(categoryId: WeddingBudgetCategoryId, selected: readonly string[], include?: number | null) {
  const totals = weddingBudgetMarketTotals(categoryId, selected);
  if (!totals.typical) return null;
  return { min: Math.max(100, Math.floor(Math.min(totals.low * 0.6, include ?? Infinity) / 50) * 50), max: Math.ceil(Math.max(totals.high * 1.4, include ?? 0) / 50) * 50, ...totals };
}

export function weddingBudgetMarketVerdict(range: NonNullable<ReturnType<typeof weddingBudgetMarketRange>>, price: number): WeddingBudgetMarketVerdict {
  if (price < range.low * 0.7) return { label: "Unusually low — check inclusions", color: "hsl(0 78% 42%)" };
  if (price < range.low) return { label: "Less common: lower than the usual range", color: "hsl(34 85% 40%)" };
  if (price <= range.high) return { label: "Common planning range", color: "hsl(125 55% 34%)" };
  if (price <= range.high * 1.25) return { label: "Less common: higher than the usual range", color: "hsl(34 85% 40%)" };
  return { label: "Unusually high — check scope and extras", color: "hsl(0 78% 42%)" };
}

function choiceKey(planId: string, categoryId: WeddingBudgetCategoryId): string {
  return weddingAccountScopedStorageKey(`omnyid.wedding.budget-market.${planId}.${categoryId}`);
}

export function loadWeddingBudgetMarketChoice(planId: string, categoryId: WeddingBudgetCategoryId, storage: Pick<Storage, "getItem"> = localStorage): WeddingBudgetMarketChoice | null {
  try {
    const value = JSON.parse(storage.getItem(choiceKey(planId, categoryId)) ?? "null") as Partial<WeddingBudgetMarketChoice> | null;
    const valid = new Set(WEDDING_BUDGET_MARKET_GUIDES[categoryId]?.services.map((service) => service.id) ?? []);
    if (!value || !Array.isArray(value.services)) return null;
    return { services: value.services.filter((id): id is string => typeof id === "string" && valid.has(id)), price: typeof value.price === "number" && value.price > 0 ? value.price : null };
  } catch { return null; }
}

export function saveWeddingBudgetMarketChoice(planId: string, categoryId: WeddingBudgetCategoryId, choice: WeddingBudgetMarketChoice, storage: Pick<Storage, "setItem"> = localStorage): void {
  try { storage.setItem(choiceKey(planId, categoryId), JSON.stringify(choice)); } catch { /* browser storage is optional */ }
}
