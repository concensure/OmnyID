import assert from "node:assert/strict";
import test from "node:test";

import {
  applyWeddingSeatingSeatDrop,
  buildWeddingSeatingChairNodes,
  reconcileWeddingSeatingCanvasAssignments,
  weddingSeatingHighestOccupiedSeatOrdinal,
  weddingSeatingSeatId,
  weddingSeatingSeatOrdinal,
} from "@/lib/weddingSeatingSeatAssignmentState";
import type { WeddingSeatingCanvasTable } from "@/lib/weddingSeatingCanvasLayoutState";
import type {
  WeddingSeatingOptimizationAssignment,
  WeddingSeatingPersonNode,
} from "@/lib/weddingSeatingOptimizationState";

const people: WeddingSeatingPersonNode[] = [
  { id: "alex", label: "Alex" },
  { id: "billie", label: "Billie" },
  { id: "casey", label: "Casey" },
];
const tables: WeddingSeatingCanvasTable[] = [
  { id: "one", tableId: "one", label: "Table one", capacity: 3, shape: "round", x: 1, y: 2, rotation: 0 },
  { id: "two", tableId: "two", label: "Table two", capacity: 2, shape: "rectangle", x: 3, y: 4, rotation: 90 },
];
const assignment = (personId: string, tableId: string, seatId?: string | null): WeddingSeatingOptimizationAssignment => ({
  personId,
  personLabel: people.find((person) => person.id === personId)?.label ?? personId,
  tableId,
  tableLabel: tables.find((table) => table.id === tableId)?.label ?? tableId,
  seatId,
  score: 0,
  reasonLabels: [],
});

test("stable chair ids and positions follow capacity rather than current occupancy", () => {
  const originalIds = buildWeddingSeatingChairNodes(tables[0]!).map((chair) => chair.id);
  assert.deepEqual(originalIds, [
    "one:seat:1",
    "one:seat:2",
    "one:seat:3",
  ]);
  assert.deepEqual(buildWeddingSeatingChairNodes({
    ...tables[0]!, label: "Renamed", x: 80, y: 70, rotation: 180,
  }).map((chair) => chair.id), originalIds);
  assert.equal(weddingSeatingSeatOrdinal("one:seat:2", "one"), 2);
  assert.equal(weddingSeatingSeatOrdinal("two:seat:2", "one"), null);
});

test("a multi-guest table drop gives every accepted guest a different free chair", () => {
  const result = applyWeddingSeatingSeatDrop({
    assignments: [],
    people,
    tables,
    personIds: ["alex", "billie", "alex"],
    targetTableId: "one",
    random: () => 0,
  });
  assert.deepEqual(result.acceptedPersonIds, ["alex", "billie"]);
  assert.deepEqual(result.assignments.map((item) => item.seatId), ["one:seat:1", "one:seat:2"]);
});

test("dropping onto a table chooses an available chair and persists that choice", () => {
  const result = applyWeddingSeatingSeatDrop({
    assignments: [assignment("alex", "one", weddingSeatingSeatId("one", 0))],
    people,
    tables,
    personIds: ["billie"],
    targetTableId: "one",
    random: () => 0.99,
  });
  assert.equal(result.status, "assigned");
  assert.equal(result.assignments.find((item) => item.personId === "billie")?.seatId, "one:seat:3");
});

test("dropping onto an empty chair moves a guest to that exact chair", () => {
  const result = applyWeddingSeatingSeatDrop({
    assignments: [assignment("alex", "one", "one:seat:1")],
    people,
    tables,
    personIds: ["alex"],
    targetTableId: "two",
    targetSeatId: "two:seat:2",
  });
  assert.deepEqual(result.assignments[0], {
    ...assignment("alex", "two", "two:seat:2"),
    placementIntent: "manual",
    preservePlacement: true,
    reasonLabels: ["Placed by the couple on the seating canvas."],
  });
});

test("dropping one assigned guest onto an occupied chair swaps the two stable seats", () => {
  const result = applyWeddingSeatingSeatDrop({
    assignments: [
      assignment("alex", "one", "one:seat:1"),
      assignment("billie", "two", "two:seat:2"),
    ],
    people,
    tables,
    personIds: ["alex"],
    targetTableId: "two",
    targetSeatId: "two:seat:2",
  });
  assert.equal(result.swappedPersonId, "billie");
  assert.equal(result.assignments.find((item) => item.personId === "alex")?.seatId, "two:seat:2");
  assert.equal(result.assignments.find((item) => item.personId === "billie")?.seatId, "one:seat:1");
  assert.equal(result.assignments.find((item) => item.personId === "billie")?.preservePlacement, true);
});

test("an unresolved legacy assignment cannot silently evict an occupied chair", () => {
  const original = [assignment("alex", "one", null), assignment("billie", "one", "one:seat:2")];
  const result = applyWeddingSeatingSeatDrop({
    assignments: original,
    people,
    tables,
    personIds: ["alex"],
    targetTableId: "one",
    targetSeatId: "one:seat:2",
  });
  assert.equal(result.status, "occupied");
  assert.deepEqual(result.assignments, original);
});

test("legacy table assignments consume capacity but remain explicitly unresolved", () => {
  const result = applyWeddingSeatingSeatDrop({
    assignments: [assignment("alex", "two", null), assignment("billie", "two", "two:seat:1")],
    people,
    tables,
    personIds: ["casey"],
    targetTableId: "two",
  });
  assert.equal(result.status, "full");
  assert.equal(result.assignments.some((item) => item.personId === "casey"), false);
  assert.equal(weddingSeatingHighestOccupiedSeatOrdinal(result.assignments, "two"), 1);
});

test("duplicate persisted chair links cannot be used as an implicit swap source", () => {
  const original = [
    assignment("alex", "one", "one:seat:1"),
    assignment("billie", "one", "one:seat:1"),
    assignment("casey", "two", "two:seat:1"),
  ];
  const result = applyWeddingSeatingSeatDrop({
    assignments: original,
    people,
    tables,
    personIds: ["alex"],
    targetTableId: "two",
    targetSeatId: "two:seat:1",
  });
  assert.equal(result.status, "occupied");
  assert.deepEqual(result.assignments, original);
});

test("a partial multi-drop keeps an existing target guest instead of overfilling the table", () => {
  const original = [
    assignment("alex", "one", "one:seat:1"),
    assignment("billie", "one", "one:seat:2"),
    assignment("casey", "two", "two:seat:1"),
  ];
  const result = applyWeddingSeatingSeatDrop({
    assignments: original,
    people,
    tables: [{ ...tables[0]!, capacity: 2 }, tables[1]!],
    personIds: ["casey", "alex"],
    targetTableId: "one",
    random: () => 0,
  });
  assert.deepEqual(result.acceptedPersonIds, ["alex"]);
  assert.equal(result.assignments.filter((item) => item.tableId === "one").length, 2);
  assert.equal(result.assignments.find((item) => item.personId === "casey")?.tableId, "two");
});

test("recovered assignments never duplicate a guest or chair and drop dangling table links", () => {
  const repaired = reconcileWeddingSeatingCanvasAssignments({
    people,
    tables,
    assignments: [
      assignment("alex", "one", "one:seat:1"),
      assignment("alex", "two", "two:seat:1"),
      assignment("billie", "one", "one:seat:1"),
      assignment("casey", "missing", "missing:seat:1"),
    ],
  });
  assert.deepEqual(repaired.map((item) => [item.personId, item.tableId, item.seatId]), [
    ["alex", "one", "one:seat:1"],
    ["billie", "one", null],
  ]);
});
