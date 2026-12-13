import { seatingTablePixels } from "./weddingSeatingMetricGeometry";
import {
  weddingSeatingSeatPosition,
  type WeddingSeatingCanvasTable,
} from "@/lib/weddingSeatingCanvasLayoutState";
import type {
  WeddingSeatingOptimizationAssignment,
  WeddingSeatingPersonNode,
} from "@/lib/weddingSeatingOptimizationState";

export type WeddingSeatingChairNode = {
  id: string;
  tableId: string;
  ordinal: number;
  x: number;
  y: number;
};

export type WeddingSeatingSeatDropResult = {
  assignments: WeddingSeatingOptimizationAssignment[];
  acceptedPersonIds: string[];
  status: "assigned" | "full" | "occupied" | "invalid";
  swappedPersonId?: string;
};

/**
 * Reconcile stale persisted assignments before they reach the interactive
 * room. A person can have one table link, and a valid chair can have one
 * person. We retain a legacy table-only assignment as unresolved rather than
 * silently moving a guest to a guessed chair.
 */
export function reconcileWeddingSeatingCanvasAssignments(input: {
  assignments: readonly WeddingSeatingOptimizationAssignment[];
  people: readonly WeddingSeatingPersonNode[];
  tables: readonly WeddingSeatingCanvasTable[];
}): WeddingSeatingOptimizationAssignment[] {
  const peopleById = new Map(input.people.map((person) => [person.id, person]));
  const tablesById = new Map(input.tables.map((table) => [table.id, table]));
  const seenPeople = new Set<string>();
  const perTable = new Map<string, number>();
  const occupiedSeats = new Set<string>();
  const repaired: WeddingSeatingOptimizationAssignment[] = [];
  for (const assignment of input.assignments) {
    const person = peopleById.get(assignment.personId);
    const table = tablesById.get(assignment.tableId);
    if (!person || !table || seenPeople.has(person.id) || (perTable.get(table.id) ?? 0) >= table.capacity) continue;
    seenPeople.add(person.id);
    perTable.set(table.id, (perTable.get(table.id) ?? 0) + 1);
    const validSeat = weddingSeatingAssignmentHasValidSeat(assignment, input.tables) ? assignment.seatId! : null;
    const seatId = validSeat && !occupiedSeats.has(validSeat) ? validSeat : null;
    if (seatId) occupiedSeats.add(seatId);
    repaired.push({
      ...assignment,
      personId: person.id,
      personLabel: person.label,
      tableId: table.id,
      tableLabel: table.label,
      seatId,
      reasonLabels: Array.isArray(assignment.reasonLabels) ? assignment.reasonLabels.filter((label): label is string => typeof label === "string").slice(0, 20) : [],
    });
  }
  return repaired;
}

export function weddingSeatingSeatId(tableId: string, zeroBasedIndex: number): string {
  return `${tableId}:seat:${Math.max(0, Math.trunc(zeroBasedIndex)) + 1}`;
}

export function weddingSeatingSeatOrdinal(seatId: unknown, tableId: string): number | null {
  if (typeof seatId !== "string") return null;
  const prefix = `${tableId}:seat:`;
  if (!seatId.startsWith(prefix)) return null;
  const suffix = seatId.slice(prefix.length);
  if (!/^\d+$/.test(suffix)) return null;
  const ordinal = Number(suffix);
  return Number.isSafeInteger(ordinal) && ordinal > 0 ? ordinal : null;
}

export function buildWeddingSeatingChairNodes(table: WeddingSeatingCanvasTable, pixelsPerMeter?: number): WeddingSeatingChairNode[] {
  const count = Math.max(1, Math.trunc(table.capacity));
  return Array.from({ length: count }, (_, index) => {
    const position = weddingSeatingSeatPosition({
      shape: table.shape,
      rotation: table.rotation,
      seatIndex: index,
      seatCount: count,
    });
    if (pixelsPerMeter !== undefined) {
      const size = seatingTablePixels(table, pixelsPerMeter), angle = Math.PI * 2 * index / count - Math.PI / 2;
      let x = Math.cos(angle) * (size.width / 2 + 0.35 * pixelsPerMeter), y = Math.sin(angle) * (size.height / 2 + 0.35 * pixelsPerMeter);
      if (table.shape === "ceremony_row") { x = (index - (count - 1) / 2) * size.width / count; y = 0; }
      const rotation = table.rotation * Math.PI / 180;
      position.x = x * Math.cos(rotation) - y * Math.sin(rotation); position.y = x * Math.sin(rotation) + y * Math.cos(rotation);
    }
    return {
      id: weddingSeatingSeatId(table.id, index),
      tableId: table.id,
      ordinal: index + 1,
      ...position,
    };
  });
}

export function weddingSeatingAssignmentHasValidSeat(
  assignment: WeddingSeatingOptimizationAssignment,
  tables: readonly WeddingSeatingCanvasTable[],
): boolean {
  const table = tables.find((candidate) => candidate.id === assignment.tableId);
  const ordinal = table ? weddingSeatingSeatOrdinal(assignment.seatId, table.id) : null;
  return ordinal !== null && ordinal <= table!.capacity;
}

export function weddingSeatingAssignmentHasResolvedSeat(
  assignment: WeddingSeatingOptimizationAssignment,
  assignments: readonly WeddingSeatingOptimizationAssignment[],
  tables: readonly WeddingSeatingCanvasTable[],
): boolean {
  if (!weddingSeatingAssignmentHasValidSeat(assignment, tables) || !assignment.seatId) return false;
  const personLinks = assignments.filter((candidate) => candidate.personId === assignment.personId).length;
  const chairLinks = assignments.filter((candidate) => (
    candidate.tableId === assignment.tableId && candidate.seatId === assignment.seatId
  )).length;
  return personLinks === 1 && chairLinks === 1;
}

export function weddingSeatingHighestOccupiedSeatOrdinal(
  assignments: readonly WeddingSeatingOptimizationAssignment[],
  tableId: string,
): number {
  return assignments.reduce((highest, assignment) => {
    if (assignment.tableId !== tableId) return highest;
    return Math.max(highest, weddingSeatingSeatOrdinal(assignment.seatId, tableId) ?? 0);
  }, 0);
}

function placedAssignment(
  person: WeddingSeatingPersonNode,
  table: WeddingSeatingCanvasTable,
  seatId: string,
  previous?: WeddingSeatingOptimizationAssignment,
): WeddingSeatingOptimizationAssignment {
  return {
    personId: person.id,
    personLabel: person.label,
    tableId: table.id,
    tableLabel: table.label,
    seatId,
    placementIntent: "manual",
    preservePlacement: true,
    score: previous?.score ?? 0,
    reasonLabels: previous?.reasonLabels.length
      ? [...previous.reasonLabels]
      : ["Placed by the couple on the seating canvas."],
  };
}

function randomIndex(length: number, random: () => number): number {
  const unit = random();
  const safeUnit = Number.isFinite(unit) ? Math.max(0, Math.min(0.9999999999999999, unit)) : 0;
  return Math.floor(safeUnit * length);
}

export function applyWeddingSeatingSeatDrop(input: {
  assignments: readonly WeddingSeatingOptimizationAssignment[];
  people: readonly WeddingSeatingPersonNode[];
  tables: readonly WeddingSeatingCanvasTable[];
  personIds: readonly string[];
  targetTableId: string;
  targetSeatId?: string | null;
  random?: () => number;
}): WeddingSeatingSeatDropResult {
  const targetTable = input.tables.find((table) => table.id === input.targetTableId);
  const peopleById = new Map(input.people.map((person) => [person.id, person]));
  const personIds = [...new Set(input.personIds)].filter((id) => peopleById.has(id));
  if (!targetTable || personIds.length === 0) {
    return { assignments: [...input.assignments], acceptedPersonIds: [], status: "invalid" };
  }

  if (input.targetSeatId) {
    if (personIds.length !== 1) {
      return { assignments: [...input.assignments], acceptedPersonIds: [], status: "invalid" };
    }
    const targetOrdinal = weddingSeatingSeatOrdinal(input.targetSeatId, targetTable.id);
    if (targetOrdinal === null || targetOrdinal > targetTable.capacity) {
      return { assignments: [...input.assignments], acceptedPersonIds: [], status: "invalid" };
    }

    const personId = personIds[0]!;
    const person = peopleById.get(personId)!;
    const previous = input.assignments.find((assignment) => assignment.personId === personId);
    const targetOccupants = input.assignments.filter((assignment) => (
      assignment.personId !== personId
      && assignment.tableId === targetTable.id
      && assignment.seatId === input.targetSeatId
    ));
    if (targetOccupants.length > 1) {
      return { assignments: [...input.assignments], acceptedPersonIds: [], status: "occupied" };
    }
    const targetOccupant = targetOccupants[0];
    if (targetOccupant) {
      if (!previous || !weddingSeatingAssignmentHasResolvedSeat(previous, input.assignments, input.tables)) {
        return { assignments: [...input.assignments], acceptedPersonIds: [], status: "occupied" };
      }
      const swapped = input.assignments.map((assignment) => {
        if (assignment.personId === personId) return placedAssignment(person, targetTable, input.targetSeatId!, previous);
        if (assignment.personId === targetOccupant.personId) {
          return {
            ...assignment,
            tableId: previous.tableId,
            tableLabel: previous.tableLabel,
            seatId: previous.seatId,
            placementIntent: "manual" as const,
            preservePlacement: true,
          };
        }
        return assignment;
      });
      return {
        assignments: swapped,
        acceptedPersonIds: [personId],
        status: "assigned",
        swappedPersonId: targetOccupant.personId,
      };
    }

    const alreadyAtTarget = input.assignments.filter((assignment) => (
      assignment.tableId === targetTable.id && assignment.personId !== personId
    )).length;
    if (alreadyAtTarget >= targetTable.capacity) {
      return { assignments: [...input.assignments], acceptedPersonIds: [], status: "full" };
    }
    return {
      assignments: [
        ...input.assignments.filter((assignment) => assignment.personId !== personId),
        placedAssignment(person, targetTable, input.targetSeatId, previous),
      ],
      acceptedPersonIds: [personId],
      status: "assigned",
    };
  }

  const movingIds = new Set(personIds);
  const retained = input.assignments.filter((assignment) => !movingIds.has(assignment.personId));
  const atTarget = retained.filter((assignment) => assignment.tableId === targetTable.id);
  const occupiedSeats = new Set(atTarget.map((assignment) => assignment.seatId).filter(Boolean));
  const freeSeats = buildWeddingSeatingChairNodes(targetTable)
    .map((chair) => chair.id)
    .filter((seatId) => !occupiedSeats.has(seatId));
  const availablePlaces = Math.max(0, targetTable.capacity - atTarget.length);
  const alreadyAtTargetIds = personIds.filter((personId) => input.assignments.some((assignment) => (
    assignment.personId === personId && assignment.tableId === targetTable.id
  )));
  const arrivingIds = personIds.filter((personId) => !alreadyAtTargetIds.includes(personId));
  const acceptedIds = [...alreadyAtTargetIds, ...arrivingIds].slice(0, Math.min(availablePlaces, freeSeats.length));
  const random = input.random ?? Math.random;
  const inserted: WeddingSeatingOptimizationAssignment[] = [];
  for (const personId of acceptedIds) {
    const chosenIndex = randomIndex(freeSeats.length, random);
    const [seatId] = freeSeats.splice(chosenIndex, 1);
    const person = peopleById.get(personId)!;
    const previous = input.assignments.find((assignment) => assignment.personId === personId);
    inserted.push(placedAssignment(person, targetTable, seatId!, previous));
  }
  const rejectedIds = personIds.filter((personId) => !acceptedIds.includes(personId));
  const rejectedAssignments = input.assignments.filter((assignment) => rejectedIds.includes(assignment.personId));
  return {
    assignments: [...retained, ...rejectedAssignments, ...inserted],
    acceptedPersonIds: acceptedIds,
    status: acceptedIds.length > 0 ? "assigned" : "full",
  };
}
