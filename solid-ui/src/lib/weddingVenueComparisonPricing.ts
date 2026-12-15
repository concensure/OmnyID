import { rankWeddingVendorCandidates, type WeddingVendorRankingSource } from "./weddingVendorRankingState";
import { vendorChoiceCards } from "./weddingVendorComparisonPresentationState";

/** Reproject only the saved shortlist; never select vendors, send enquiries or rewrite history. */
export function repriceVenueComparison(metadata: Record<string, unknown>, context?: { eventDate: unknown; guestCount: unknown }, now = new Date()): Record<string, unknown> {
  const snapshot = metadata.venuePricingSnapshot as { sources?: WeddingVendorRankingSource[]; requirements?: Record<string, unknown>; policy?: string } | undefined;
  if (!context || !snapshot || !Array.isArray(snapshot.sources) || snapshot.sources.length > 12 || !snapshot.requirements) return metadata;
  const date = typeof context.eventDate === "string" ? context.eventDate : null;
  const guests = typeof context.guestCount === "string" || typeof context.guestCount === "number" ? String(context.guestCount) : null;
  try {
    const requirements = { ...snapshot.requirements, dateOrSeason: date, guestCount: guests };
    const result = rankWeddingVendorCandidates({ sources: snapshot.sources, requirements, rankingPolicy: snapshot.policy === "2" ? "2" : "1", now });
    const choices = [...result.booked, ...result.bookable, ...result.verify, ...result.excluded];
    if (!snapshot.sources.some(source => source.attributes?.seasonal_price_list)) return metadata;
    const cards = vendorChoiceCards(choices.map((choice, index) => ({ ...choice, rank: index + 1 })), typeof metadata.weddingPlanId === "string" ? metadata.weddingPlanId : null, requirements);
    if (date !== snapshot.requirements.dateOrSeason) for (const card of cards) {
      card.availability_label = "Confirm availability for your updated date";
      card.availability_state = "unknown";
    }
    return { ...metadata, topChoiceCards: cards };
  } catch { return metadata; } // Legacy or malformed snapshots retain their original evidence.
}
