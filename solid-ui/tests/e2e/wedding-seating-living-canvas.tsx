import { WeddingSeatingPrintControls } from "../../src/components/WeddingSeatingPrintControls";
import { buildWeddingSeatingRevisionOutput } from "../../src/lib/weddingSeatingOutputState";
import { WeddingGuestImportReview } from "../../src/components/WeddingGuestImportReview";
import { WeddingSeatingPublication } from "../../src/components/WeddingSeatingPublication";
import { createSignal, Show } from "solid-js";
import { render } from "solid-js/web";

import "../../src/index.css";
import { WeddingSeatingCanvas } from "../../src/components/WeddingSeatingCanvas";

const people: import("../../src/lib/weddingSeatingOptimizationState").WeddingSeatingPersonNode[] = [
  { id: "alex", label: "Alex", rsvpStatus: "Attending", mealPreference: "Vegetarian", householdId: "household-one", socialGroups: ["School friends"] },
  { id: "billie", label: "Billie", rsvpStatus: "Attending", mealPreference: "Chicken", householdId: "household-one", socialGroups: ["School friends"] },
];
if (new URLSearchParams(window.location.search).has("statuses")) {
  people[0]!.conflictPersonIds = ["billie"];
  people.push({ id: "pending", label: "Pending guest", rsvpStatus: "Pending" },
    { id: "declined", label: "Declined guest", rsvpStatus: "Not attending" },
    { id: "maybe", label: "Maybe guest", rsvpStatus: "Maybe" });
}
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
  const coPilotMode = params.get("copilot") === "1";
  const result = conflictMode ? conflictRoom : previewMode || coPilotMode ? savedRoom : null;
  if (params.has("imports")) return <WeddingGuestImportReview weddingPlanId="fixture-plan" workspaceId="fixture-workspace" existingNames={["Alex Smith"]} onSave={async guest => { (window as any).__importedGuests = [...((window as any).__importedGuests ?? []), guest]; return "Saved"; }} />;
  if (params.has("prints")) return <WeddingSeatingPrintControls output={buildWeddingSeatingRevisionOutput({ assignments: draft.assignments })} result={draft} onNotice={() => {}} />;
  if (params.has("publication")) return <WeddingSeatingPublication weddingPlanId="fixture-plan" workspaceId="fixture-workspace" ready={true} />;
  return <>
    <WeddingSeatingCanvas
      workspaceId="fixture-workspace"
      people={people}
      tables={previewMode || conflictMode || coPilotMode ? sourceTables : []}
      result={result}
      draftResult={previewMode ? draft : null}
      onReviewAssignments={coPilotMode ? (assignments) => ({
        ...savedRoom,
        assignments: [...assignments],
        hardViolations: [{ type: "conflict_same_table" as const, personId: "alex", relatedPersonId: "billie", tableId: "fixture-round", label: "Private rule note." }],
      }) : undefined}
      onApply={(result) => { (window as any).__savedSeating = result; setSaved(true); }}
    />
    <Show when={saved()}><p role="status">Fixture save prepared.</p></Show>
  </>;
}

render(() => <Fixture />, document.getElementById("root")!);
