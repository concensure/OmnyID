import assert from "node:assert/strict";
import test from "node:test";
import {
  buildWeddingSeatingDraftPreview,
  buildWeddingSeatingManualPlacementReview,
  buildWeddingSeatingViolationConnectors,
  buildWeddingSeatingViolationMarkers,
} from "@/lib/weddingSeatingCanvasPreviewState";

const table = { id: "table-a", tableId: "table-a", label: "Round one", shape: "round" as const, capacity: 2, x: 10, y: 10, rotation: 0 };
const candidate = {
  assignments: [
    { personId: "a", personLabel: "A", tableId: "table-a", tableLabel: "Old label", seatId: "table-a:seat:2", score: 1, reasonLabels: [] },
    { personId: "b", personLabel: "B", tableId: "table-a", tableLabel: "Old label", seatId: "table-a:seat:2", score: 1, reasonLabels: [] },
    { personId: "c", personLabel: "C", tableId: "missing", tableLabel: "Missing", seatId: null, score: 1, reasonLabels: [] },
  ],
  tableLayout: [], floorFeatures: [], venuePlan: null, totalScore: 0, hardViolations: [], softSignals: [], explanationLabels: [], proactiveIssueLabels: [], applyLabel: "Apply", alternativeLabel: "Alternative",
};

test("draft preview uses only existing free chairs and leaves missing geometry unplaced", () => {
  const preview = buildWeddingSeatingDraftPreview({ candidate, tables: [table] });
  assert.deepEqual(preview.assignments.map((assignment) => [assignment.personId, assignment.seatId]), [["a", "table-a:seat:2"], ["b", "table-a:seat:1"]]);
  assert.deepEqual(preview.unmatchedPersonIds, ["c"]);
  assert.equal(preview.assignments[0]?.tableLabel, "Round one");
});

test("violation markers retain only generic evaluated targets", () => {
  const markers = buildWeddingSeatingViolationMarkers([
    { type: "conflict_same_table", personId: "a", relatedPersonId: "b", tableId: "table-a", label: "Keep apart rule needs review." },
    { type: "table_capacity", tableId: "table-b", label: "Too many guests." },
  ]);
  assert.deepEqual(markers.tableIds, ["table-a", "table-b"]);
  assert.deepEqual(markers.personIds, ["a"]);
  assert.deepEqual(markers.links, [{ personId: "a", relatedPersonId: "b", label: "Keep apart rule needs review." }]);
});

test("violation connectors only join guests resolved to existing current chairs", () => {
  const markers = buildWeddingSeatingViolationMarkers([
    { type: "conflict_same_table", personId: "a", relatedPersonId: "b", tableId: "table-a", label: "Keep apart rule needs review." },
  ]);
  const connectors = buildWeddingSeatingViolationConnectors({
    links: markers.links,
    tables: [table],
    assignments: [
      { personId: "a", personLabel: "A", tableId: "table-a", tableLabel: "Round one", seatId: "table-a:seat:1", score: 0, reasonLabels: [] },
      { personId: "b", personLabel: "B", tableId: "table-a", tableLabel: "Round one", seatId: "table-a:seat:2", score: 0, reasonLabels: [] },
    ],
  });
  assert.deepEqual(connectors, [{ from: { x: 256, y: 82 }, to: { x: 256, y: 266 } }]);
  assert.deepEqual(buildWeddingSeatingViolationConnectors({
    links: markers.links,
    tables: [table],
    assignments: [{ personId: "a", personLabel: "A", tableId: "table-a", tableLabel: "Round one", seatId: "table-a:seat:1", score: 0, reasonLabels: [] }],
  }), []);
});

test("manual placement review uses existing violation types without revealing rule notes", () => {
  const review = buildWeddingSeatingManualPlacementReview({
    personIds: ["a"],
    tableId: "table-a",
    violations: [
      { type: "conflict_same_table", personId: "a", relatedPersonId: "b", tableId: "table-a", label: "Private relationship note must not appear." },
      { type: "table_capacity", tableId: "table-other", label: "Unrelated table." },
    ],
  });
  assert.deepEqual(review, { labels: ["A keep-apart rule needs review."] });
});
