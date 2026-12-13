import assert from "node:assert/strict";
import test from "node:test";

import {
  loadWeddingBudgetMarketChoice,
  saveWeddingBudgetMarketChoice,
  toggleWeddingBudgetMarketService,
  weddingBudgetMarketRange,
  weddingBudgetMarketTotals,
  weddingBudgetMarketVerdict,
} from "../src/lib/weddingBudgetMarketPriceState.ts";

class MemoryStorage {
  private values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
}

test("meal styles are exclusive while catering extras remain selected", () => {
  const first = toggleWeddingBudgetMarketService("catering_drinks", [], "alternate_drop");
  const withDrinks = toggleWeddingBudgetMarketService("catering_drinks", first, "drinks");
  const switched = toggleWeddingBudgetMarketService("catering_drinks", withDrinks, "feast_buffet");
  assert.deepEqual(switched, ["feast_buffet", "drinks"]);
});

test("service totals create a conservative slider range", () => {
  const totals = weddingBudgetMarketTotals("photo_video", ["photography", "videography"]);
  assert.equal(totals.typical, 6782);
  const range = weddingBudgetMarketRange("photo_video", ["photography", "videography"]);
  assert.ok(range);
  assert.ok(range!.min < totals.low);
  assert.ok(range!.max > totals.high);
});

test("benchmark verdict flags unlikely prices at either end", () => {
  const range = weddingBudgetMarketRange("flowers_decor", ["ceremony_florals"]);
  assert.ok(range);
  assert.match(weddingBudgetMarketVerdict(range!, 100).label, /Unusually low/);
  assert.equal(weddingBudgetMarketVerdict(range!, 2200).label, "Common planning range");
  assert.match(weddingBudgetMarketVerdict(range!, 10000).label, /Unusually high/);
});

test("a remembered category selection is plan-scoped and filters invalid services", () => {
  const storage = new MemoryStorage();
  saveWeddingBudgetMarketChoice("plan-a", "entertainment_music", { services: ["dj", "photo_booth"], price: 3000 }, storage);
  assert.deepEqual(loadWeddingBudgetMarketChoice("plan-a", "entertainment_music", storage), { services: ["dj", "photo_booth"], price: 3000 });
  assert.equal(loadWeddingBudgetMarketChoice("plan-b", "entertainment_music", storage), null);
});
