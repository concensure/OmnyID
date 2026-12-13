import { seatingTablePixels } from "./weddingSeatingMetricGeometry";
import type { WeddingSeatingCanvasTable } from "@/lib/weddingSeatingCanvasLayoutState";
import type {
  WeddingSeatingFloorFeature,
  WeddingSeatingOptimizationAssignment,
  WeddingSeatingPersonNode,
} from "@/lib/weddingSeatingOptimizationState";
import {
  buildWeddingSeatingChairNodes,
  weddingSeatingSeatOrdinal,
} from "@/lib/weddingSeatingSeatAssignmentState";

export type WeddingSeating3DGuest = {
  id: string;
  label: string;
};

export type WeddingSeating3DSeat = {
  id: string;
  ordinal: number;
  x: number;
  y: number;
  guest: WeddingSeating3DGuest | null;
};

export type WeddingSeating3DTable = {
  id: string;
  label: string;
  shape: WeddingSeatingCanvasTable["shape"];
  capacity: number;
  x: number;
  y: number;
  rotation: number;
  seats: WeddingSeating3DSeat[];
  bodyPixels?: { width: number; height: number };
};

export type WeddingSeating3DUnresolvedReason =
  | "guest_missing"
  | "table_missing"
  | "seat_missing"
  | "seat_out_of_range"
  | "guest_duplicated"
  | "seat_duplicated";

export type WeddingSeating3DUnresolved = {
  personId: string;
  personLabel: string;
  tableId: string;
  reason: WeddingSeating3DUnresolvedReason;
};

export type WeddingSeating3DProjection = {
  fingerprint: string;
  tables: WeddingSeating3DTable[];
  danceFloors: WeddingSeatingFloorFeature[];
  pixelsPerMeter?: number;
  constellationEdges: Array<{ id: string; fromGuestId: string; toGuestId: string }>;
  unresolved: WeddingSeating3DUnresolved[];
  knownGuestCount: number;
  placedGuestCount: number;
};

type Candidate = {
  assignment: WeddingSeatingOptimizationAssignment;
  seatOrdinal: number;
};

function unresolved(
  assignment: WeddingSeatingOptimizationAssignment,
  reason: WeddingSeating3DUnresolvedReason,
): WeddingSeating3DUnresolved {
  return {
    personId: assignment.personId,
    personLabel: assignment.personLabel,
    tableId: assignment.tableId,
    reason,
  };
}

export function buildWeddingSeating3DProjection(input: {
  assignments: readonly WeddingSeatingOptimizationAssignment[];
  people: readonly WeddingSeatingPersonNode[];
  tables: readonly WeddingSeatingCanvasTable[];
  floorFeatures?: readonly WeddingSeatingFloorFeature[];
  fingerprint: string;
  pixelsPerMeter?: number;
}): WeddingSeating3DProjection {
  const peopleById = new Map(input.people.map((person) => [person.id, person]));
  const tablesById = new Map(input.tables.map((table) => [table.id, table]));
  const personCounts = new Map<string, number>();
  for (const assignment of input.assignments) {
    personCounts.set(assignment.personId, (personCounts.get(assignment.personId) ?? 0) + 1);
  }

  const unresolvedRows: WeddingSeating3DUnresolved[] = [];
  const candidates: Candidate[] = [];
  for (const assignment of input.assignments) {
    if ((personCounts.get(assignment.personId) ?? 0) > 1) {
      unresolvedRows.push(unresolved(assignment, "guest_duplicated"));
      continue;
    }
    if (!peopleById.has(assignment.personId)) {
      unresolvedRows.push(unresolved(assignment, "guest_missing"));
      continue;
    }
    const table = tablesById.get(assignment.tableId);
    if (!table) {
      unresolvedRows.push(unresolved(assignment, "table_missing"));
      continue;
    }
    const ordinal = weddingSeatingSeatOrdinal(assignment.seatId, table.id);
    if (ordinal === null) {
      unresolvedRows.push(unresolved(assignment, "seat_missing"));
      continue;
    }
    if (ordinal > table.capacity) {
      unresolvedRows.push(unresolved(assignment, "seat_out_of_range"));
      continue;
    }
    candidates.push({ assignment, seatOrdinal: ordinal });
  }

  const seatCounts = new Map<string, number>();
  for (const candidate of candidates) {
    const key = `${candidate.assignment.tableId}:${candidate.assignment.seatId}`;
    seatCounts.set(key, (seatCounts.get(key) ?? 0) + 1);
  }
  const valid = candidates.filter((candidate) => {
    const key = `${candidate.assignment.tableId}:${candidate.assignment.seatId}`;
    if ((seatCounts.get(key) ?? 0) === 1) return true;
    unresolvedRows.push(unresolved(candidate.assignment, "seat_duplicated"));
    return false;
  });
  const assignmentBySeat = new Map(valid.map((candidate) => [
    `${candidate.assignment.tableId}:${candidate.assignment.seatId}`,
    candidate.assignment,
  ]));

  const tables = input.tables.map((table): WeddingSeating3DTable => ({
    id: table.id,
    label: table.label,
    shape: table.shape,
    capacity: table.capacity,
    x: table.x,
    y: table.y,
    rotation: table.rotation,
    bodyPixels: input.pixelsPerMeter ? seatingTablePixels(table, input.pixelsPerMeter) : undefined,
    seats: buildWeddingSeatingChairNodes(table, input.pixelsPerMeter).map((chair): WeddingSeating3DSeat => {
      const assignment = assignmentBySeat.get(`${table.id}:${chair.id}`);
      const person = assignment ? peopleById.get(assignment.personId) : null;
      return {
        id: chair.id,
        ordinal: chair.ordinal,
        x: chair.x,
        y: chair.y,
        guest: person ? { id: person.id, label: person.label } : null,
      };
    }),
  }));
  const validPersonIds = new Set(valid.map((candidate) => candidate.assignment.personId));
  const placedPeople = input.people.filter((person) => validPersonIds.has(person.id));
  const constellationEdges: WeddingSeating3DProjection["constellationEdges"] = [];
  for (let leftIndex = 0; leftIndex < placedPeople.length; leftIndex += 1) {
    const left = placedPeople[leftIndex]!;
    const leftGroups = new Set((left.socialGroups ?? []).map((group) => group.trim().toLowerCase()).filter(Boolean));
    if (leftGroups.size === 0) continue;
    for (let rightIndex = leftIndex + 1; rightIndex < placedPeople.length; rightIndex += 1) {
      const right = placedPeople[rightIndex]!;
      if (!(right.socialGroups ?? []).some((group) => leftGroups.has(group.trim().toLowerCase()))) continue;
      constellationEdges.push({
        id: `${left.id}:${right.id}`,
        fromGuestId: left.id,
        toGuestId: right.id,
      });
    }
  }
  return {
    fingerprint: input.fingerprint,
    tables,
    pixelsPerMeter: input.pixelsPerMeter,
    danceFloors: (input.floorFeatures ?? []).map((floor) => ({ ...floor })),
    constellationEdges,
    unresolved: unresolvedRows,
    knownGuestCount: input.people.length,
    placedGuestCount: valid.length,
  };
}
