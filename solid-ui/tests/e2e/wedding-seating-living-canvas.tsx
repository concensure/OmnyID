import { createSignal, Show } from "solid-js";
import { render } from "solid-js/web";

import "../../src/index.css";
import { WeddingSeatingCanvas } from "../../src/components/WeddingSeatingCanvas";
import type { WeddingSeatingOptimizationResult } from "../../src/lib/weddingSeatingOptimizationState";

const people = [
  { id: "alex", label: "Alex", householdId: "household-one" },
  { id: "billie", label: "Billie", householdId: "household-one" },
];
const tables = [
  { id: "table-1", label: "Table 1", capacity: 2 },
  { id: "table-2", label: "Table 2", capacity: 2 },
];
const result: WeddingSeatingOptimizationResult = {
  assignments: [],
  tableLayout: [
    { tableId: "table-1", label: "Table 1", shape: "round", capacity: 2, x: 30, y: 25, rotation: 0 },
    { tableId: "table-2", label: "Table 2", shape: "round", capacity: 2, x: 48, y: 25, rotation: 0 },
  ],
  floorFeatures: [], totalScore: 0, hardViolations: [], softSignals: [],
  explanationLabels: [], proactiveIssueLabels: [], applyLabel: "Apply", alternativeLabel: "Alternative",
  fingerprint: "living-canvas-fixture",
};

function Fixture() {
  const [saved, setSaved] = createSignal<WeddingSeatingOptimizationResult | null>(null);
  return <>
    <WeddingSeatingCanvas workspaceId="fixture-workspace" people={people} tables={tables} result={result} onApply={setSaved} />
    <Show when={saved()}><p role="status">Fixture save prepared.</p></Show>
  </>;
}

render(() => <Fixture />, document.getElementById("root")!);
