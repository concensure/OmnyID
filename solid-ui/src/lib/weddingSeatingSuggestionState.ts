import {
  weddingSeatingOptimizationFingerprint,
  type WeddingSeatingOptimizationAssignment,
  type WeddingSeatingOptimizationResult,
} from "@/lib/weddingSeatingOptimizationState";

export type WeddingSeatingSuggestedMove = {
  id: string;
  personId: string;
  personLabel: string;
  currentLabel: string;
  proposedLabel: string;
  reasonLabel: string;
  tradeoffLabel: string;
  canApply: boolean;
  assignment: WeddingSeatingOptimizationAssignment;
};

function placementLabel(assignment: WeddingSeatingOptimizationAssignment | null): string {
  if (!assignment) return "Not seated";
  const chair = assignment.seatId?.match(/:seat:(\d+)$/)?.[1];
  return chair ? `${assignment.tableLabel}, chair ${chair}` : assignment.tableLabel;
}

export function buildWeddingSeatingSuggestedMoves(input: {
  current?: readonly WeddingSeatingOptimizationAssignment[] | null;
  proposed?: WeddingSeatingOptimizationResult | null;
  limit?: number | null;
}): WeddingSeatingSuggestedMove[] {
  const proposed = input.proposed;
  if (!proposed) return [];
  const currentByPerson = new Map((input.current ?? []).map((assignment) => [assignment.personId, assignment]));
  const globallySafe = proposed.hardViolations.length === 0;
  return proposed.assignments.flatMap((assignment) => {
    const current = currentByPerson.get(assignment.personId) ?? null;
    if (current?.tableId === assignment.tableId && (current.seatId ?? null) === (assignment.seatId ?? null)) return [];
    return [{
      id: `seating-move:${assignment.personId}:${current?.tableId ?? "unseated"}:${assignment.tableId}:${assignment.seatId ?? "chair-open"}`,
      personId: assignment.personId,
      personLabel: assignment.personLabel,
      currentLabel: placementLabel(current),
      proposedLabel: placementLabel(assignment),
      reasonLabel: assignment.reasonLabels[0] ?? `${assignment.tableLabel} is the best available fit in this preview.`,
      tradeoffLabel: current
        ? "Only this guest's reviewed placement changes; every other saved placement stays put."
        : "This adds the guest to the saved draft. Choose a chair if the preview has only a table.",
      canApply: globallySafe,
      assignment,
    }];
  }).slice(0, Math.max(1, Math.min(8, Math.trunc(input.limit ?? 4))));
}

export function weddingSeatingResultWithSuggestedMove(input: {
  current: WeddingSeatingOptimizationResult;
  proposed: WeddingSeatingOptimizationResult;
  move: WeddingSeatingSuggestedMove;
}): WeddingSeatingOptimizationResult | null {
  if (!input.move.canApply || input.proposed.hardViolations.length > 0) return null;
  const assignments = input.current.assignments.filter((assignment) => assignment.personId !== input.move.personId);
  if (input.move.assignment.seatId && assignments.some((assignment) => assignment.seatId === input.move.assignment.seatId)) return null;
  assignments.push({
    ...input.move.assignment,
    placementIntent: "accepted_suggestion",
    preservePlacement: true,
  });
  const capacityByTable = new Map(
    (input.proposed.tableLayout ?? input.current.tableLayout ?? []).map((table) => [table.tableId, table.capacity]),
  );
  const countByTable = new Map<string, number>();
  for (const assignment of assignments) countByTable.set(assignment.tableId, (countByTable.get(assignment.tableId) ?? 0) + 1);
  if (Array.from(countByTable).some(([tableId, count]) => count > (capacityByTable.get(tableId) ?? Number.MAX_SAFE_INTEGER))) return null;
  assignments.sort((left, right) => left.personLabel.localeCompare(right.personLabel) || left.personId.localeCompare(right.personId));
  const result: WeddingSeatingOptimizationResult = {
    ...input.current,
    assignments,
    tableLayout: input.proposed.tableLayout ?? input.current.tableLayout,
    floorFeatures: input.proposed.floorFeatures ?? input.current.floorFeatures,
    totalScore: assignments.reduce((total, assignment) => total + assignment.score, 0),
    hardViolations: [],
    softSignals: input.proposed.softSignals.filter((signal) => signal.personId === input.move.personId),
    explanationLabels: [
      `${input.move.personLabel}: ${input.move.currentLabel} to ${input.move.proposedLabel}.`,
      input.move.reasonLabel,
      input.move.tradeoffLabel,
    ],
    proactiveIssueLabels: input.proposed.proactiveIssueLabels,
    applyLabel: "Apply reviewed move",
    alternativeLabel: "Choose another seat",
    savedAt: null,
  };
  return { ...result, fingerprint: weddingSeatingOptimizationFingerprint(result) };
}
