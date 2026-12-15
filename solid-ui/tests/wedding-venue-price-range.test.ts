import test from "node:test";
import assert from "node:assert/strict";
import { estimateVenuePriceRange, readVenuePriceBaseline, parseVenuePricingDate, type VenuePriceBaseline } from "../src/lib/weddingVenuePriceRange";
import { rankWeddingVendorCandidates, type WeddingVendorRankingSource } from "../src/lib/weddingVendorRankingState";
import { repriceVenueComparison } from "../src/lib/weddingVenueComparisonPricing";
const now = new Date("2026-12-15T12:00:00Z");
const baseline: VenuePriceBaseline = { model: "sydney-package-2", currency: "AUD", low: 160, high: 220, anchor: "seasonal_range", observedOn: "2026-12-15", sourceUrl: "https://www.wedlockers.com.au/wedding-venues/sydney/", region: "greater_sydney", conditions: "Evening package; ceremony separate." };
const source = (id = "a", price = baseline): WeddingVendorRankingSource => ({ id, title: id, provider: "directory", url: price.sourceUrl, websiteUrl: null, mapUrl: null, imageUrl: null, address: null, phone: null, email: null, instagramUrl: null, snippet: "", category: "venue", attributes: { seasonal_price_list: { value: JSON.stringify(price), status: "estimated", confidence: .3, authority: "inferred" } } });
test("strict dates, malformed and stale baselines fail safely", () => {
  assert.equal(parseVenuePricingDate("2027-02-30"), null);
  assert.equal(readVenuePriceBaseline("https://example.com"), null);
  assert.equal(readVenuePriceBaseline({ ...baseline, sourceUrl: "javascript:alert(1)" }), null);
  assert.equal(estimateVenuePriceRange(baseline, "2027-10-02", 100, 0, new Date("2029-01-01")), null);
});
test("date changes adjust packages without falling below advertised floors or adding hire", () => {
  const winter = estimateVenuePriceRange(baseline, "2027-07-03", 100, 0, now)!;
  const peak = estimateVenuePriceRange(baseline, "2027-10-02", 100, 0, now)!;
  assert.ok(peak.totalHigh! > winter.totalHigh!);
  assert.ok(winter.low >= baseline.low);
  assert.equal(peak.totalLow, peak.low * 100);
  assert.equal(estimateVenuePriceRange(baseline, "2027-10-02", null, 0, now)!.totalLow, null);
  assert.equal(estimateVenuePriceRange(baseline, "2027-10-02", 10, 10000, now)!.totalLow, 10000);
  assert.match(peak.note, /not a quote/);
});
test("Sunday floor is not advertised as a Saturday offer; unknown dates stay broad", () => {
  const floor = { ...baseline, low: 120, high: null, anchor: "from_sunday" as const };
  assert.ok(estimateVenuePriceRange(floor, "2027-10-02", 100, 0, now)!.low > 120);
  assert.equal(estimateVenuePriceRange(floor, "2027-10-03", 100, 0, now)!.low, 120);
  assert.equal(estimateVenuePriceRange(floor, null, null, 0, now)!.date, null);
});
test("both policies use low-confidence price utility and preserve authoritative prices", () => {
  for (const rankingPolicy of ["1", "2"] as const) {
    const ranked = rankWeddingVendorCandidates({ sources: [source()], requirements: { dateOrSeason: "2027-10-02", guestCount: "100", budgetComfort: "$20,000", vendorCategories: ["venue"] }, rankingPolicy, now });
    const candidate = ranked.verify[0];
    assert.ok(candidate.venuePriceRange);
    assert.equal(candidate.components.find(item => item.id === "cost")?.authority, "inferred");
    const official = source(); official.attributes!.price_per_head_aud = { value: 240, status: "known", confidence: .95, authority: "operator" };
    const result = rankWeddingVendorCandidates({ sources: [official], requirements: {}, rankingPolicy, now });
    assert.equal(result.verify[0].venuePriceRange, null);
  }
});
test("saved shortlist updates its date and guests without mutating evidence or identities", () => {
  const metadata = { weddingPlanId: "plan", venuePricingSnapshot: { sources: [source()], requirements: { dateOrSeason: "2027-07-03", guestCount: "100" }, policy: "2" }, topChoiceCards: [] };
  const original = JSON.stringify(metadata);
  const projected = repriceVenueComparison(metadata, { eventDate: "2027-10-02", guestCount: "120" }, now);
  const cards = projected.topChoiceCards as Record<string, unknown>[];
  assert.match(String(cards[0].venue_price_label), /120/);
  assert.match(String(cards[0].seasonal_note), /2027-10-02/);
  assert.equal(cards[0].choice_id, "a");
  assert.equal(cards[0].availability_state, "unknown");
  assert.equal(JSON.stringify(metadata), original);
});
