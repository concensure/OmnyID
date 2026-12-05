import assert from "node:assert/strict";
import test from "node:test";

import { buildWeddingSeating3DProjection } from "@/lib/weddingSeating3DProjectionState";
import { buildWeddingSeating3DRevealState } from "@/lib/weddingSeating3DRevealState";
import type { WeddingSeatingCanvasTable } from "@/lib/weddingSeatingCanvasLayoutState";

const table: WeddingSeatingCanvasTable = {
  id: "table-one", tableId: "table-one", label: "Table one", shape: "round", capacity: 2, x: 20, y: 20, rotation: 0,
};

test("3D reveal launch state uses only private projection aggregates", () => {
  const projection = buildWeddingSeating3DProjection({
    fingerprint: "local:1",
    tables: [table],
    people: [
      { id: "alex", label: "Alex", socialGroups: ["private group"] },
      { id: "billie", label: "Billie", socialGroups: ["private group"] },
    ],
    assignments: [{
      personId: "alex", personLabel: "Alex", tableId: "table-one", tableLabel: "Table one", seatId: "table-one:seat:1", score: 0, reasonLabels: [],
    }],
    floorFeatures: [{ id: "floor", label: "Dance floor", kind: "dance_floor", x: 30, y: 30, width: 12, height: 12, rotation: 0 }],
  });
  const state = buildWeddingSeating3DRevealState(projection);

  assert.deepEqual(state, {
    roomReady: true,
    tableCount: 1,
    seatedGuestCount: 1,
    unseatedGuestCount: 1,
    areaCount: 1,
    summary: "1 table · 1 seated guest · 1 unseated guest · 1 planned area",
    launchHint: "Opens a private, read-only miniature of this current room.",
  });
  assert.equal(state.summary.includes("Alex"), false);
  assert.equal(state.summary.includes("private group"), false);
});

test("a blank room cannot open the 3D reveal", () => {
  const state = buildWeddingSeating3DRevealState(buildWeddingSeating3DProjection({
    fingerprint: "local:blank", tables: [], people: [{ id: "alex", label: "Alex" }], assignments: [], floorFeatures: [],
  }));
  assert.equal(state.roomReady, false);
  assert.equal(state.summary, "0 tables · 0 seated guests · 1 unseated guest · 0 planned areas");
  assert.equal(state.launchHint, "Add a table to the room before revealing it in 3D.");
});
