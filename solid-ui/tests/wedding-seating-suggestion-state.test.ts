import assert from "node:assert/strict";
import test from "node:test";

import { buildWeddingSeatingOptimizationResult } from "@/lib/weddingSeatingOptimizationState";
import {
  buildWeddingSeatingSuggestedMoves,
  weddingSeatingResultWithSuggestedMove,
} from "@/lib/weddingSeatingSuggestionState";

test("suggested moves explain one exact change and preserve every other placement", () => {
  const current = buildWeddingSeatingOptimizationResult({
    people: [{ id: "a", label: "Alex" }, { id: "b", label: "Billie" }],
    tables: [{ id: "one", label: "Table 1", capacity: 4 }],
  });
  const proposed = {
    ...current,
    assignments: current.assignments.map((assignment) => assignment.personId === "a"
      ? { ...assignment, tableId: "two", tableLabel: "Table 2", reasonLabels: ["Alex asked to sit with family."] }
      : assignment),
  };
  const moves = buildWeddingSeatingSuggestedMoves({ current: current.assignments, proposed });
  const applied = weddingSeatingResultWithSuggestedMove({ current, proposed, move: moves[0]! });

  assert.equal(moves.length, 1);
  assert.match(moves[0]?.reasonLabel ?? "", /family/);
  assert.equal(applied?.assignments.find((assignment) => assignment.personId === "a")?.tableId, "two");
  assert.equal(applied?.assignments.find((assignment) => assignment.personId === "b")?.tableId, "one");
  assert.equal(applied?.assignments.find((assignment) => assignment.personId === "a")?.placementIntent, "accepted_suggestion");
});

test("a preview with a required violation cannot become an applicable move", () => {
  const current = buildWeddingSeatingOptimizationResult({
    people: [{ id: "a", label: "Alex" }],
    tables: [{ id: "one", label: "Table 1", capacity: 1 }],
  });
  const proposed = {
    ...current,
    assignments: current.assignments.map((assignment) => ({ ...assignment, tableId: "two", tableLabel: "Table 2" })),
    hardViolations: [{ type: "required_table_feature" as const, personId: "a", tableId: "two", label: "Route not confirmed." }],
  };
  const [move] = buildWeddingSeatingSuggestedMoves({ current: current.assignments, proposed });

  assert.equal(move?.canApply, false);
  assert.equal(weddingSeatingResultWithSuggestedMove({ current, proposed, move: move! }), null);
});
