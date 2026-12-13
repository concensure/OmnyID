import test from "node:test";
import assert from "node:assert/strict";

import {
  buildWeddingCelebrantDistribution,
  buildWeddingCelebrantPriceVerdict,
  loadWeddingCelebrantPriceChoice,
  saveWeddingCelebrantPriceChoice,
  toggleWeddingCelebrantService,
  weddingCelebrantPriceHue,
  weddingCelebrantPriceRange,
} from "../src/lib/weddingCelebrantPriceState.ts";

test("colour follows the bell curve cut-offs from red to green", () => {
  assert.equal(weddingCelebrantPriceHue(0.001), 0);
  assert.equal(weddingCelebrantPriceHue(0.025), 0);
  assert.equal(weddingCelebrantPriceHue(0.05), 30);
  assert.equal(weddingCelebrantPriceHue(0.2), 55);
  assert.equal(weddingCelebrantPriceHue(0.5), 125);
});

test("the typical price reads as common and both extremes as very rare", () => {
  const full = buildWeddingCelebrantDistribution(["full"])!;
  const { median } = weddingCelebrantPriceRange(full);
  assert.equal(buildWeddingCelebrantPriceVerdict(full, median).band, "common");
  assert.equal(buildWeddingCelebrantPriceVerdict(full, median / 3).band, "very-rare");
  assert.equal(buildWeddingCelebrantPriceVerdict(full, median * 3).band, "very-rare");
  assert.equal(full.estimated, false);
});

test("adding services raises the typical price", () => {
  const median = (...ids: Parameters<typeof buildWeddingCelebrantDistribution>[0]) =>
    weddingCelebrantPriceRange(buildWeddingCelebrantDistribution(ids)!).median;
  assert.ok(median("legals") < median("full"));
  assert.ok(median("full") < median("full", "mc"));
  assert.ok(median("full", "mc") < median("full", "mc", "coordPart"));
  assert.ok(median("full", "mc", "coordPart") < median("full", "mc", "coordFull"));
});

test("a mix nobody publishes is flagged as a rough estimate", () => {
  const distribution = buildWeddingCelebrantDistribution(["full", "mc", "coordFull"])!;
  assert.equal(distribution.providerCount, 0);
  assert.equal(distribution.estimated, true);
  assert.equal(distribution.confidence, "rough");
});

test("independent coordinators only answer coordination-only searches", () => {
  const alone = buildWeddingCelebrantDistribution(["coordPart"])!;
  assert.ok(alone.quotes.some((quote) => quote.kind === "coordinator"));
  const bundled = buildWeddingCelebrantDistribution(["full", "coordPart"])!;
  assert.ok(bundled.quotes.every((quote) => quote.kind === "celebrant"));
});

test("one ceremony type and one coordinator length can be ticked at a time", () => {
  assert.deepEqual(toggleWeddingCelebrantService(["legals"], "full"), ["full"]);
  assert.deepEqual(toggleWeddingCelebrantService(["coordPart", "mc"], "coordFull"), ["mc", "coordFull"]);
  assert.deepEqual(toggleWeddingCelebrantService([], "bilingual"), ["full", "bilingual"]);
  assert.deepEqual(toggleWeddingCelebrantService(["full", "bilingual"], "full"), []);
});

test("the remembered choice round-trips and ignores corrupt storage", () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  };
  saveWeddingCelebrantPriceChoice("plan", { services: ["full", "mc"], price: 2100 }, storage);
  assert.deepEqual(loadWeddingCelebrantPriceChoice("plan", storage), {
    services: ["full", "mc"],
    price: 2100,
  });
  values.set("omnyid.wedding.celebrant-price.plan", "{");
  assert.equal(loadWeddingCelebrantPriceChoice("plan", storage), null);
});
