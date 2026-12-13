import assert from "node:assert/strict";
import test from "node:test";
import { arrangeSeatingTables, seatingPixelsPerMeter, seatingTablePixels, seatingMetricWarnings } from "../src/lib/weddingSeatingMetricGeometry";
import { buildWeddingSeatingCanvasTables, weddingSeatingTableLayout, type WeddingSeatingCanvasTable } from "../src/lib/weddingSeatingCanvasLayoutState";
import { buildWeddingSeatingChairNodes } from "../src/lib/weddingSeatingSeatAssignmentState";
import { weddingSeatingOptimizationResultFromAfpMessage, weddingSeatingOptimizationResultToAfpMessage, buildWeddingSeatingOptimizationResult } from "../src/lib/weddingSeatingOptimizationState";
const table: WeddingSeatingCanvasTable = { id: "t", tableId: "t", label: "Table", shape: "oval", capacity: 6, x: 30, y: 30, rotation: 0, widthMeters: 2.4, depthMeters: 1.2, layoutLocked: true };

test("metric dimensions and locks round trip through ledger and canvas", () => {
  const result = { ...buildWeddingSeatingOptimizationResult({ people: [] }), tableLayout: weddingSeatingTableLayout([table]) };
  const restored = weddingSeatingOptimizationResultFromAfpMessage(weddingSeatingOptimizationResultToAfpMessage({ result }))!;
  const actual = buildWeddingSeatingCanvasTables([], restored)[0]!;
  assert.equal(actual.shape, "oval"); assert.equal(actual.widthMeters, 2.4); assert.equal(actual.depthMeters, 1.2); assert.equal(actual.layoutLocked, true);
});
test("room scale uses the same physical dimensions on both axes", () => {
  const scale = seatingPixelsPerMeter({ width: 20, length: 10 });
  const body = seatingTablePixels(table, scale);
  assert.equal(body.width / body.height, 2);
  assert.equal(body.width / scale, 2.4);
});
test("arrangement retains locked objects and stable chair identities", () => {
  const moved = { ...table, id: "b", tableId: "b", layoutLocked: false };
  const result = arrangeSeatingTables([table, moved], "grid");
  assert.deepEqual(result[0], table);
  assert.notEqual(result[1]!.x, moved.x);
  assert.deepEqual(buildWeddingSeatingChairNodes(result[1]!).map(c => c.id), buildWeddingSeatingChairNodes(moved).map(c => c.id));
});
test("ceremony chairs form a row that rotates with the saved object", () => {
  const row = { ...table, shape: "ceremony_row" as const, rotation: 90 };
  const chairs = buildWeddingSeatingChairNodes(row, 40);
  assert.ok(chairs.every(c => Math.abs(c.x) < 0.0001));
  assert.equal(new Set(chairs.map(c => c.y)).size, 6);
});
test("room checks flag physical overlap and objects outside walls", () => {
  const warnings = seatingMetricWarnings([table, { ...table, id: "b", label: "Second" }], { width: 20, length: 10 });
  assert.ok(warnings.some(w => /clearance 0.0 m/.test(w)));
  assert.ok(seatingMetricWarnings([{ ...table, x: 82, y: 76 }], { width: 5, length: 5 }).some(w => /beyond the room/.test(w)));
});

test("uploaded image calibration controls metres without distorting the image", () => {
  const plan = { imageAspectRatio: 2, calibration: { confirmed: true, startX: 0, endX: 50, startY: 0, endY: 0, knownDistanceMeters: 10 } } as any;
  assert.equal(seatingPixelsPerMeter(null, plan), 48);
  assert.equal(seatingTablePixels(table, seatingPixelsPerMeter(null, plan)).width, 115.19999999999999);
});
