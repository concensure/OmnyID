import { createSignal, Show } from "solid-js";
import { render } from "solid-js/web";

import "../../src/index.css";
import { WeddingSeatingCanvas } from "../../src/components/WeddingSeatingCanvas";

const people = [
  { id: "alex", label: "Alex", householdId: "household-one" },
  { id: "billie", label: "Billie", householdId: "household-one" },
];
const sourceTables = [{ id: "fixture-round", label: "Round table", capacity: 4 }];
const savedRoom = {
  assignments: [],
  tableLayout: [{ tableId: "fixture-round", label: "Round table", shape: "round" as const, capacity: 4, x: 26, y: 26, rotation: 0 }],
  floorFeatures: [], venuePlan: null, totalScore: 0, hardViolations: [], softSignals: [], explanationLabels: [], proactiveIssueLabels: [], applyLabel: "Apply", alternativeLabel: "Alternative",
};
const draft = {
  ...savedRoom,
  assignments: [
    { personId: "alex", personLabel: "Alex", tableId: "fixture-round", tableLabel: "Round table", seatId: "fixture-round:seat:1", score: 1, reasonLabels: [] },
    { personId: "billie", personLabel: "Billie", tableId: "fixture-round", tableLabel: "Round table", seatId: "fixture-round:seat:2", score: 1, reasonLabels: [] },
  ],
};
const conflictRoom = {
  ...draft,
  hardViolations: [{ type: "conflict_same_table" as const, personId: "alex", relatedPersonId: "billie", tableId: "fixture-round", label: "Keep-apart rule needs review." }],
};
function Fixture() {
  const [saved, setSaved] = createSignal(false);
  const params = new URLSearchParams(window.location.search);
  const previewMode = params.get("draft") === "1";
  const conflictMode = params.get("conflict") === "1";
  const result = conflictMode ? conflictRoom : previewMode ? savedRoom : null;
  return <>
    <WeddingSeatingCanvas workspaceId="fixture-workspace" people={people} tables={previewMode || conflictMode ? sourceTables : []} result={result} draftResult={previewMode ? draft : null} onApply={() => setSaved(true)} />
    <Show when={saved()}><p role="status">Fixture save prepared.</p></Show>
  </>;
}

render(() => <Fixture />, document.getElementById("root")!);
