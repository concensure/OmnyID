import assert from "node:assert/strict";
import test from "node:test";

import {
  buildWeddingSeatingRevisionOutput,
  weddingSeatingAlphabeticalFinderCsv,
  weddingSeatingCatererCountCsv,
  weddingSeatingPlaceCardCsv,
  weddingSeatingVenueLayoutCsv,
} from "@/lib/weddingSeatingOutputState";

test("revision-bound seating outputs agree on guest, table and source revision", () => {
  const output = buildWeddingSeatingRevisionOutput({
    assignments: [
      { personId: "b", personLabel: "Billie", tableId: "two", tableLabel: "Table 2", seatId: "two:seat:3", score: 0, reasonLabels: [] },
      { personId: "a", personLabel: "Alex", tableId: "one", tableLabel: "Table 1", seatId: null, score: 0, reasonLabels: [] },
    ],
    guests: [{
      id: "b", personId: "b", displayName: "Billie", householdLabel: "", rsvpStatus: "Attending",
      contactLabel: null, mealPreference: "Vegan", dietaryNote: "private allergy detail",
      accessibilityNote: null, mealRequired: true, eventResponses: [], sourceLabel: "fixture",
    }],
    sourceFingerprint: "revision-nine",
    sourceWorkspaceId: "workspace-one",
    generatedAt: "2026-11-25T04:00:00Z",
    outstandingChangeCount: 2,
    tableLayout: [
      { tableId: "one", label: "Table 1", shape: "round", capacity: 8, x: 10, y: 20, rotation: 0 },
      { tableId: "two", label: "Table 2", shape: "rectangle", capacity: 10, x: 40, y: 50, rotation: 90 },
    ],
  });
  assert.deepEqual(output.rows.map((row) => row.guestLabel), ["Alex", "Billie"]);
  assert.equal(output.unresolvedChairCount, 1);
  const finder = weddingSeatingAlphabeticalFinderCsv(output);
  const placeCards = weddingSeatingPlaceCardCsv(output, true);
  const caterer = weddingSeatingCatererCountCsv(output);
  const venue = weddingSeatingVenueLayoutCsv(output);
  for (const csv of [finder, placeCards, caterer, venue]) {
    assert.match(csv, /revision-nine/);
    assert.match(csv, /workspace-one/);
  }
  assert.match(placeCards, /Billie,Table 2,Chair 3,Vegan/);
  assert.match(caterer, /Table 2,Vegan,1/);
  assert.match(venue, /Table 2,rectangle,10,1,40,50,90/);
  assert.match(venue, /,2$/m);
  assert.equal([finder, placeCards, caterer, venue].some((csv) => csv.includes("private allergy detail")), false);
  assert.equal(venue.includes("Billie"), false);
});

test("CSV quoting keeps names safe and place-card meals are opt-in", () => {
  const output = buildWeddingSeatingRevisionOutput({
    assignments: [{ personId: "a", personLabel: 'Alex, "AJ"', tableId: "one", tableLabel: "Table 1", score: 0, reasonLabels: [] }],
    sourceFingerprint: "revision-one",
    generatedAt: "2026-11-25T04:00:00Z",
  });
  assert.match(weddingSeatingAlphabeticalFinderCsv(output), /"Alex, ""AJ"""/);
  assert.equal(weddingSeatingPlaceCardCsv(output).split("\r\n")[0]?.includes("Meal"), false);
});
