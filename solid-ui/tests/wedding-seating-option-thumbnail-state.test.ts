import assert from "node:assert/strict";
import test from "node:test";

import { buildWeddingSeatingOptionThumbnail } from "@/lib/weddingSeatingOptionThumbnailState";

test("alternative thumbnail preserves its own table geometry and uses occupant initials", () => {
  const thumbnail = buildWeddingSeatingOptionThumbnail({
    tables: [
      { id: "round", label: "Round table", capacity: 4 },
      { id: "head", label: "Head table", capacity: 4 },
    ],
    result: {
      assignments: [
        { personId: "a", personLabel: "Alex Morgan", tableId: "round", tableLabel: "Round table", score: 1, reasonLabels: [] },
        { personId: "b", personLabel: "Bea", tableId: "head", tableLabel: "Head table", score: 1, reasonLabels: [] },
        { personId: "c", personLabel: "Chris", tableId: "missing", tableLabel: "Missing table", score: 1, reasonLabels: [] },
      ],
      tableLayout: [
        { tableId: "round", label: "Round table", shape: "round", capacity: 4, x: 5, y: 10, rotation: 0 },
        { tableId: "head", label: "Head table", shape: "head", capacity: 4, x: 65, y: 55, rotation: 0 },
      ],
      totalScore: 2,
      hardViolations: [],
      softSignals: [],
      explanationLabels: [],
      proactiveIssueLabels: [],
      applyLabel: "Apply",
      alternativeLabel: "Alternative",
    },
  });
  assert.deepEqual(thumbnail.tables.map((table) => [table.id, table.shape, table.occupants.map((occupant) => occupant.initials)]), [
    ["round", "round", ["AM"]],
    ["head", "head", ["B"]],
  ]);
  assert.equal(thumbnail.placedCount, 2);
  assert.equal(thumbnail.unplacedCount, 1);
  assert.ok(thumbnail.tables[0]!.x < thumbnail.tables[1]!.x);
});
