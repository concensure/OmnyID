import assert from "node:assert/strict";
import test from "node:test";
import type { WeddingSeatingCanvasTable } from "../src/lib/weddingSeatingCanvasLayoutState.ts";
import {
  buildWeddingSeatingWalkwayPlanningAids,
  snapWeddingSeatingCanvasTablePosition,
} from "../src/lib/weddingSeatingPlanningAidState.ts";

const table = (id: string, label: string, x: number, y: number): WeddingSeatingCanvasTable => ({
  id,
  tableId: id,
  label,
  capacity: 8,
  shape: "round",
  x,
  y,
  rotation: 0,
});

test("seating snap prefers a nearby explicit table alignment then uses the grid", () => {
  const tables = [table("a", "Table A", 10, 12), table("b", "Table B", 30, 40)];
  assert.deepEqual(snapWeddingSeatingCanvasTablePosition({
    tableId: "b", x: 10.8, y: 21.1, tables,
  }), {
    x: 10,
    y: 22,
    alignedXWith: "Table A",
    alignedYWith: null,
  });
});

test("seating snap clamps objects to the existing canvas bounds", () => {
  const result = snapWeddingSeatingCanvasTablePosition({ tableId: "a", x: 99, y: -4, tables: [] });
  assert.equal(result.x, 82);
  assert.equal(result.y, 0);
});

test("walkway planning aids flag only visibly close footprints and make no compliance claim", () => {
  const close = buildWeddingSeatingWalkwayPlanningAids([
    table("a", "Table A", 10, 10),
    table("b", "Table B", 18, 12),
    table("c", "Table C", 70, 70),
  ]);
  assert.equal(close.length, 1);
  assert.equal(close[0]?.label, "Table A and Table B are close on this uncalibrated plan.");
  assert.doesNotMatch(close[0]?.label ?? "", /safe|compliant|accessible|fire/i);
});
