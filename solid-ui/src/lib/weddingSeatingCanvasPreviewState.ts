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

export type WeddingSeatingViolationConnector = {
  from: { x: number; y: number };
  to: { x: number; y: number };
};

export type WeddingSeatingManualPlacementReview = {
  labels: string[];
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

/**
 * Converts only existing evaluated pair markers into logical-room endpoints.
 * A line is omitted unless both guests resolve to a real current chair; this
 * keeps a presentation overlay from inventing a placement or relationship.
 */
export function buildWeddingSeatingViolationConnectors(input: {
  links: readonly WeddingSeatingViolationMarkers["links"][number][];
  assignments: readonly WeddingSeatingOptimizationAssignment[];
  tables: readonly WeddingSeatingCanvasTable[];
}): WeddingSeatingViolationConnector[] {
  const tables = new Map(input.tables.map((table) => [table.id, table]));
  const assignmentByPerson = new Map(input.assignments.map((assignment) => [assignment.personId, assignment]));
  const pointFor = (personId: string): { x: number; y: number } | null => {
    const assignment = assignmentByPerson.get(personId);
    if (!assignment) return null;
    const table = tables.get(assignment.tableId);
    if (!table) return null;
    const chair = buildWeddingSeatingChairNodes(table).find((candidate) => candidate.id === assignment.seatId);
    if (!chair) return null;
    // Tables are positioned by their 320×224 logical container's top-left.
    return {
      x: table.x * 9.6 + 160 + chair.x,
      y: table.y * 6.2 + 112 + chair.y,
    };
  };
  return input.links.flatMap((link) => {
    const from = pointFor(link.personId);
    const to = pointFor(link.relatedPersonId);
    return from && to ? [{ from, to }] : [];
  });
}

export function weddingSeatingTableOccupancy(
  assignments: readonly WeddingSeatingOptimizationAssignment[],
  tableId: string,
): number {
  return assignments.filter((assignment) => assignment.tableId === tableId).length;
}

/** Turns already-evaluated rule types into a safe, actionable room-level hint. */
export function buildWeddingSeatingManualPlacementReview(input: {
  violations: readonly WeddingSeatingOptimizationHardViolation[];
  personIds: readonly string[];
  tableId: string;
}): WeddingSeatingManualPlacementReview | null {
  const moved = new Set(input.personIds);
  const relevant = input.violations.filter((violation) => (
    violation.tableId === input.tableId
    || (violation.personId ? moved.has(violation.personId) : false)
    || (violation.relatedPersonId ? moved.has(violation.relatedPersonId) : false)
  ));
  const genericLabel = (violation: WeddingSeatingOptimizationHardViolation): string => {
    if (violation.type === "conflict_same_table") return "A keep-apart rule needs review.";
    if (violation.type === "required_together_separate") return "A sit-together rule needs review.";
    if (violation.type === "table_capacity") return "This table is over its planned seat count.";
    if (violation.type === "accessibility_table_required" || violation.type === "required_table_feature") return "An accessibility or table-feature rule needs review.";
    if (violation.type === "child_without_guardian") return "A guardian seating rule needs review.";
    return "A preserved placement needs review.";
  };
  const labels = [...new Set(relevant.map(genericLabel))];
  return labels.length > 0 ? { labels } : null;
}
