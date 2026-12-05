import {
  buildWeddingSeatingChairNodes,
  weddingSeatingSeatOrdinal,
} from "@/lib/weddingSeatingSeatAssignmentState";
import type { WeddingSeatingCanvasTable } from "@/lib/weddingSeatingCanvasLayoutState";
import type {
  WeddingSeatingOptimizationAssignment,
  WeddingSeatingOptimizationHardViolation,
  WeddingSeatingOptimizationResult,
} from "@/lib/weddingSeatingOptimizationState";

export type WeddingSeatingDraftPreview = {
  assignments: WeddingSeatingOptimizationAssignment[];
  mappedPersonIds: string[];
  unmatchedPersonIds: string[];
};

export type WeddingSeatingViolationMarkers = {
  tableIds: string[];
  personIds: string[];
  links: Array<{ personId: string; relatedPersonId: string; label: string }>;
};

/**
 * Maps an optimiser proposal only onto chairs that already exist in the couple's
 * editable room. It is intentionally presentation-only: a missing table or
 * exhausted chair leaves the guest in the tray rather than inventing geometry.
 */
export function buildWeddingSeatingDraftPreview(input: {
  candidate: WeddingSeatingOptimizationResult;
  tables: readonly WeddingSeatingCanvasTable[];
}): WeddingSeatingDraftPreview {
  const tables = new Map(input.tables.map((table) => [table.id, table]));
  const occupied = new Set<string>();
  const mappedPersonIds = new Set<string>();
  const unmatchedPersonIds = new Set<string>();
  const assignments: WeddingSeatingOptimizationAssignment[] = [];

  for (const proposal of input.candidate.assignments) {
    if (mappedPersonIds.has(proposal.personId)) continue;
    const table = tables.get(proposal.tableId);
    if (!table) {
      unmatchedPersonIds.add(proposal.personId);
      continue;
    }
    const chairs = buildWeddingSeatingChairNodes(table);
    const preferredOrdinal = weddingSeatingSeatOrdinal(proposal.seatId, table.id);
    const preferred = preferredOrdinal && preferredOrdinal <= table.capacity
      ? chairs.find((chair) => chair.ordinal === preferredOrdinal)
      : null;
    const chair = preferred && !occupied.has(preferred.id)
      ? preferred
      : chairs.find((candidate) => !occupied.has(candidate.id));
    if (!chair) {
      unmatchedPersonIds.add(proposal.personId);
      continue;
    }
    occupied.add(chair.id);
    mappedPersonIds.add(proposal.personId);
    assignments.push({
      ...proposal,
      tableId: table.id,
      tableLabel: table.label,
      seatId: chair.id,
    });
  }
  return {
    assignments,
    mappedPersonIds: [...mappedPersonIds],
    unmatchedPersonIds: [...unmatchedPersonIds],
  };
}

/** The canvas consumes evaluated rule outcomes; it never re-evaluates private constraints. */
export function buildWeddingSeatingViolationMarkers(
  violations: readonly WeddingSeatingOptimizationHardViolation[],
): WeddingSeatingViolationMarkers {
  const tableIds = new Set<string>();
  const personIds = new Set<string>();
  const links: WeddingSeatingViolationMarkers["links"] = [];
  for (const violation of violations) {
    if (violation.tableId) tableIds.add(violation.tableId);
    if (violation.personId) personIds.add(violation.personId);
    if (
      violation.personId
      && violation.relatedPersonId
      && (violation.type === "conflict_same_table" || violation.type === "required_together_separate")
    ) {
      links.push({ personId: violation.personId, relatedPersonId: violation.relatedPersonId, label: violation.label });
    }
  }
  return { tableIds: [...tableIds], personIds: [...personIds], links };
}

export function weddingSeatingTableOccupancy(
  assignments: readonly WeddingSeatingOptimizationAssignment[],
  tableId: string,
): number {
  return assignments.filter((assignment) => assignment.tableId === tableId).length;
}
