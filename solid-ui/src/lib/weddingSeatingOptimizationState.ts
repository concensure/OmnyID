// @locs-version: 1.0
import type { AfpMessage, AfpReference, SendAfpMessageInput } from "@/lib/api";
import { normalizeWeddingPlanningMetadata, safeWeddingLabel } from "@/lib/weddingPlanningTemplateState";
import type { WeddingSemanticUiKind, WeddingSemanticUiObject } from "@/lib/weddingSemanticUiState";
import {
  weddingSemanticUiObjectFromUnknown,
  weddingSemanticUiObjectsFromAfpLikeMessage,
} from "@/lib/weddingSemanticUiState";
import { weddingSeatingVenuePlanFromValue, weddingSeatingVenuePlanLedgerValue } from "@/lib/weddingSeatingVenuePlanState";

export type WeddingSeatingOptimizationNeed =
  | "wheelchair"
  | "mobility"
  | "hearing"
  | "vision"
  | "sensory";

export type WeddingSeatingPersonNode = {
  id: string;
  label: string;
  rsvpStatus?: "Attending" | "Maybe" | "Pending" | "Not attending";
  mealPreference?: string | null;
  householdId?: string | null;
  familyId?: string | null;
  relationshipLabel?: string | null;
  relationshipStrength?: number | null;
  ageBand?: "adult" | "child" | "teen" | "unknown" | null;
  languages?: readonly string[] | null;
  accessibilityNeeds?: readonly WeddingSeatingOptimizationNeed[] | null;
  dietaryRequirements?: readonly string[] | null;
  childGuardianIds?: readonly string[] | null;
  weddingPartyRole?: string | null;
  socialGroups?: readonly string[] | null;
  conflictPersonIds?: readonly string[] | null;
  preferTogetherWithIds?: readonly string[] | null;
  requiredTogetherWithIds?: readonly string[] | null;
  preferAwayFromIds?: readonly string[] | null;
  requiredTableFeatures?: readonly ("accessible_route" | "near_exit" | "away_from_speakers")[] | null;
  preferredTableFeatures?: readonly ("accessible_route" | "near_exit" | "away_from_speakers")[] | null;
  preferences?: readonly string[] | null;
  historyLabels?: readonly string[] | null;
};

export type WeddingSeatingTableNode = {
  id: string;
  label: string;
  capacity: number;
  accessible?: boolean | null;
  distanceToExitMeters?: number | null;
  distanceToSpeakerMeters?: number | null;
  tags?: readonly string[] | null;
};

export type WeddingSeatingTableLayout = {
  tableId: string;
  label: string;
  shape: "round" | "square" | "rectangle" | "head" | "sweetheart";
  capacity: number;
  x: number;
  y: number;
  rotation: number;
};

export type WeddingSeatingFloorFeature = {
  id: string;
  label: string;
  kind: "venue_room" | "dance_floor" | "dj_booth" | "band_stage" | "bar" | "buffet" | "cake_table" | "gift_table" | "photo_booth" | "lounge" | "entrance" | "custom";
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
};

export type WeddingSeatingVenuePlan = {
  attachmentId: string;
  uploadMessageId: string;
  fileName: string;
  mimeType: string;
  sha256: string;
  previewUrl: string;
  calibration: {
    startX: number;
    startY: number;
    endX: number;
    endY: number;
    knownDistanceMeters: number;
    recordedAt: string;
    confirmed: boolean;
  };
  planningThresholdMeters: number;
  roomDimensionsMeters?: {
    width: number;
    length: number;
    recordedAt: string;
  } | null;
  venueConfirmedAt?: string | null;
  retentionLabel: "account_file_until_deleted";
};

/** The couple's editable event/place choice. This is separate from a private
 * uploaded floor plan, so a useful run-sheet location can be saved without
 * uploading a drawing. */
export type WeddingSeatingVenueContext = {
  eventName: string;
  locationName: string;
  venueName: string | null;
  vendorId: string | null;
  roomName: string | null;
  arrangementName: string | null;
  arrangementCapacity: number | null;
  roomDimensionsMeters: { width: number; length: number } | null;
};

function weddingSeatingVenueContextFromValue(value: unknown): WeddingSeatingVenueContext | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const eventName = clean(record.event_name ?? record.eventName).slice(0, 80);
  const locationName = clean(record.location_name ?? record.locationName).slice(0, 240);
  if (!eventName || !locationName) return null;
  const dimensions = record.room_dimensions_meters ?? record.roomDimensionsMeters;
  const dimensionRecord = dimensions && typeof dimensions === "object" && !Array.isArray(dimensions) ? dimensions as Record<string, unknown> : null;
  const width = numeric(dimensionRecord?.width);
  const length = numeric(dimensionRecord?.length);
  const capacity = numeric(record.arrangement_capacity ?? record.arrangementCapacity);
  return {
    eventName,
    locationName,
    venueName: clean(record.venue_name ?? record.venueName).slice(0, 240) || null,
    vendorId: clean(record.vendor_id ?? record.vendorId).slice(0, 200) || null,
    roomName: clean(record.room_name ?? record.roomName).slice(0, 160) || null,
    arrangementName: clean(record.arrangement_name ?? record.arrangementName).slice(0, 160) || null,
    arrangementCapacity: capacity > 0 && capacity <= 100000 ? Math.round(capacity) : null,
    roomDimensionsMeters: width >= 0.5 && width <= 500 && length >= 0.5 && length <= 500 ? { width, length } : null,
  };
}

function weddingSeatingVenueContextLedgerValue(value: WeddingSeatingVenueContext | null | undefined): Record<string, unknown> | null {
  if (!value) return null;
  return {
    event_name: value.eventName,
    location_name: value.locationName,
    venue_name: value.venueName,
    vendor_id: value.vendorId,
    room_name: value.roomName,
    arrangement_name: value.arrangementName,
    arrangement_capacity: value.arrangementCapacity,
    room_dimensions_meters: value.roomDimensionsMeters,
  };
}

export type WeddingSeatingOptimizationHardViolation = {
  type: "table_capacity" | "conflict_same_table" | "accessibility_table_required" | "child_without_guardian" | "manual_placement_unavailable" | "required_table_feature" | "required_together_separate";
  personId?: string | null;
  tableId?: string | null;
  relatedPersonId?: string | null;
  label: string;
};

export type WeddingSeatingOptimizationSoftSignal = {
  personId: string;
  tableId: string;
  scoreDelta: number;
  reasonLabel: string;
};

export type WeddingSeatingOptimizationAssignment = {
  personId: string;
  personLabel: string;
  tableId: string;
  tableLabel: string;
  seatId?: string | null;
  placementIntent?: "manual" | "accepted_suggestion" | "imported" | null;
  preservePlacement?: boolean;
  score: number;
  reasonLabels: string[];
};

export type WeddingSeatingOptimizationResult = {
  assignments: WeddingSeatingOptimizationAssignment[];
  tableLayout?: WeddingSeatingTableLayout[];
  floorFeatures?: WeddingSeatingFloorFeature[];
  venuePlan?: WeddingSeatingVenuePlan | null;
  venueContext?: WeddingSeatingVenueContext | null;
  totalScore: number;
  hardViolations: WeddingSeatingOptimizationHardViolation[];
  softSignals: WeddingSeatingOptimizationSoftSignal[];
  explanationLabels: string[];
  proactiveIssueLabels: string[];
  applyLabel: string;
  alternativeLabel: string;
  savedAt?: string | null;
  fingerprint?: string | null;
  semanticKind?: WeddingSemanticUiKind | null;
  semanticTags?: string[];
  semanticObject?: WeddingSemanticUiObject | null;
};

type TableOccupancy = {
  table: WeddingSeatingTableNode;
  people: WeddingSeatingPersonNode[];
};

type CandidateScore = {
  table: WeddingSeatingTableNode;
  orderRank: number;
  score: number;
  violations: WeddingSeatingOptimizationHardViolation[];
  signals: WeddingSeatingOptimizationSoftSignal[];
  reasonLabels: string[];
};

function clean(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function uniqueStrings(values: readonly unknown[], limit = 80): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values) {
    const item = clean(value);
    const key = item.toLowerCase();
    if (!item || seen.has(key)) continue;
    seen.add(key);
    result.push(item);
    if (result.length >= limit) break;
  }
  return result;
}

function normalizedSet(values: readonly string[] | null | undefined): Set<string> {
  return new Set((values ?? []).map((value) => clean(value).toLowerCase()).filter(Boolean));
}

function intersects(left: Set<string>, right: Set<string>): boolean {
  for (const value of left) if (right.has(value)) return true;
  return false;
}

function isAccessibilityNeed(person: WeddingSeatingPersonNode): boolean {
  return (person.accessibilityNeeds ?? []).some((need) => need === "wheelchair" || need === "mobility");
}

function wantsQuiet(person: WeddingSeatingPersonNode): boolean {
  const text = (person.preferences ?? []).join(" ").toLowerCase();
  return text.includes("quiet") || (person.accessibilityNeeds ?? []).includes("hearing") || (person.accessibilityNeeds ?? []).includes("sensory");
}

function isFarFromSpeaker(table: WeddingSeatingTableNode): boolean {
  return typeof table.distanceToSpeakerMeters === "number" && table.distanceToSpeakerMeters >= 15;
}

function isNearExit(table: WeddingSeatingTableNode): boolean {
  return typeof table.distanceToExitMeters === "number" && table.distanceToExitMeters <= 10;
}

function tableSupportsFeature(table: WeddingSeatingTableNode, feature: "accessible_route" | "near_exit" | "away_from_speakers"): boolean {
  if (feature === "near_exit") return isNearExit(table);
  if (feature === "away_from_speakers") return isFarFromSpeaker(table);
  return (table.tags ?? []).includes("accessible_route_confirmed");
}

function featureLabel(feature: "accessible_route" | "near_exit" | "away_from_speakers"): string {
  if (feature === "near_exit") return "near an exit";
  if (feature === "away_from_speakers") return "away from speakers";
  return "near a venue-confirmed accessible route";
}

function scoreSignal(
  person: WeddingSeatingPersonNode,
  table: WeddingSeatingTableNode,
  scoreDelta: number,
  reasonLabel: string,
): WeddingSeatingOptimizationSoftSignal {
  return { personId: person.id, tableId: table.id, scoreDelta, reasonLabel };
}

function hardViolation(
  type: WeddingSeatingOptimizationHardViolation["type"],
  label: string,
  person?: WeddingSeatingPersonNode,
  table?: WeddingSeatingTableNode,
  relatedPerson?: WeddingSeatingPersonNode,
): WeddingSeatingOptimizationHardViolation {
  return {
    type,
    label,
    personId: person?.id ?? null,
    tableId: table?.id ?? null,
    relatedPersonId: relatedPerson?.id ?? null,
  };
}

function evaluateCandidate(
  person: WeddingSeatingPersonNode,
  table: WeddingSeatingTableNode,
  seatedPeople: readonly WeddingSeatingPersonNode[],
  orderRank = 0,
): CandidateScore {
  const violations: WeddingSeatingOptimizationHardViolation[] = [];
  const signals: WeddingSeatingOptimizationSoftSignal[] = [];
  if (seatedPeople.length >= Math.max(0, table.capacity)) {
    violations.push(hardViolation("table_capacity", `${table.label} is already full.`, person, table));
  }

  const conflicts = normalizedSet(person.conflictPersonIds);
  const awayFrom = normalizedSet(person.preferAwayFromIds);
  const together = normalizedSet(person.preferTogetherWithIds);
  const requiredTogether = normalizedSet(person.requiredTogetherWithIds);
  const personLanguages = normalizedSet(person.languages);
  const personGroups = normalizedSet(person.socialGroups);
  const reasonLabels: string[] = [];

  for (const other of seatedPeople) {
    const otherConflictIds = normalizedSet(other.conflictPersonIds);
    if (conflicts.has(other.id.toLowerCase()) || otherConflictIds.has(person.id.toLowerCase())) {
      violations.push(hardViolation("conflict_same_table", `${person.label} should not sit with ${other.label}.`, person, table, other));
    }
    if (awayFrom.has(other.id.toLowerCase())) {
      signals.push(scoreSignal(person, table, -30, `${person.label} asked not to sit close to ${other.label}.`));
    }
    if (together.has(other.id.toLowerCase())) {
      signals.push(scoreSignal(person, table, 24, `${person.label} asked to sit with ${other.label}.`));
    }
    if (requiredTogether.has(other.id.toLowerCase())) {
      signals.push(scoreSignal(person, table, 120, `${person.label} must sit with ${other.label}.`));
    }
    if (person.householdId && other.householdId === person.householdId) {
      // A saved household is an explicit planning fact, not a weak social
      // coincidence. Keep it together whenever capacity and hard rules allow;
      // a couple can still add a specific separation rule when needed.
      signals.push(scoreSignal(person, table, 72, `${person.label} stays with their household.`));
    }
    if (person.familyId && other.familyId === person.familyId) {
      signals.push(scoreSignal(person, table, 12, `${person.label} has family at this table.`));
    }
    if (intersects(personLanguages, normalizedSet(other.languages))) {
      signals.push(scoreSignal(person, table, 10, `${person.label} shares a language with ${other.label}.`));
    }
    if (intersects(personGroups, normalizedSet(other.socialGroups))) {
      signals.push(scoreSignal(person, table, 9, `${person.label} has a social connection at this table.`));
    }
  }

  if (isAccessibilityNeed(person)) {
    if (table.accessible !== true) {
      violations.push(hardViolation("accessibility_table_required", `${person.label} needs an accessible table.`, person, table));
    } else {
      signals.push(scoreSignal(person, table, 18, `${table.label} supports ${person.label}'s mobility needs.`));
      if (isNearExit(table)) signals.push(scoreSignal(person, table, 6, `${table.label} is close to an exit.`));
    }
  }
  if (wantsQuiet(person) && isFarFromSpeaker(table)) {
    signals.push(scoreSignal(person, table, 10, `${table.label} is farther from speakers, which suits ${person.label}.`));
  }
  if (person.ageBand === "child" && (person.childGuardianIds ?? []).length > 0) {
    const guardianIds = normalizedSet(person.childGuardianIds);
    const hasGuardian = seatedPeople.some((other) => guardianIds.has(other.id.toLowerCase()));
    if (!hasGuardian) {
      violations.push(hardViolation("child_without_guardian", `${person.label} should sit with a guardian.`, person, table));
    } else {
      signals.push(scoreSignal(person, table, 20, `${person.label} is seated with a guardian.`));
    }
  }

  for (const feature of person.requiredTableFeatures ?? []) {
    if (!tableSupportsFeature(table, feature)) {
      violations.push(hardViolation("required_table_feature", `${person.label} requires a table ${featureLabel(feature)}. Venue confirmation may be needed.`, person, table));
    } else {
      signals.push(scoreSignal(person, table, 30, `${table.label} is ${featureLabel(feature)} for ${person.label}.`));
    }
  }
  for (const feature of person.preferredTableFeatures ?? []) {
    if (tableSupportsFeature(table, feature)) {
      signals.push(scoreSignal(person, table, 15, `${table.label} is ${featureLabel(feature)} for ${person.label}.`));
    }
  }

  const score = signals.reduce((sum, signal) => sum + signal.scoreDelta, 0);
  reasonLabels.push(...signals.filter((signal) => signal.scoreDelta > 0).map((signal) => signal.reasonLabel));
  return { table, orderRank, score, violations, signals, reasonLabels: uniqueStrings(reasonLabels, 6) };
}

function personSortRank(person: WeddingSeatingPersonNode): number {
  if (person.ageBand === "child") return 3;
  if (isAccessibilityNeed(person)) return 0;
  if ((person.conflictPersonIds ?? []).length > 0 || (person.requiredTogetherWithIds ?? []).length > 0) return 1;
  return 2;
}

function bestCandidate(candidates: readonly CandidateScore[]): CandidateScore {
  return candidates.slice().sort((left, right) => {
    const leftFeasible = left.violations.length === 0 ? 1 : 0;
    const rightFeasible = right.violations.length === 0 ? 1 : 0;
    return rightFeasible - leftFeasible
      || right.score - left.score
      || left.violations.length - right.violations.length
      || left.orderRank - right.orderRank
      || left.table.label.localeCompare(right.table.label)
      || left.table.id.localeCompare(right.table.id);
  })[0] ?? candidates[0]!;
}

export function buildWeddingSeatingOptimizationResult(input: {
  people?: readonly WeddingSeatingPersonNode[] | null;
  tables?: readonly WeddingSeatingTableNode[] | null;
  tableOrderPreferenceIds?: readonly string[] | null;
  preservedAssignments?: readonly WeddingSeatingOptimizationAssignment[] | null;
}): WeddingSeatingOptimizationResult {
  const tableOrder = new Map((input.tableOrderPreferenceIds ?? []).map((id, index) => [clean(id), index]));
  const tables = (input.tables ?? [])
    .filter((table) => clean(table.id) && clean(table.label) && table.capacity > 0)
    .slice()
    .sort((left, right) => {
      const leftRank = tableOrder.get(left.id) ?? Number.MAX_SAFE_INTEGER;
      const rightRank = tableOrder.get(right.id) ?? Number.MAX_SAFE_INTEGER;
      return leftRank - rightRank || left.label.localeCompare(right.label) || left.id.localeCompare(right.id);
    });
  const people = (input.people ?? [])
    .filter((person) => clean(person.id) && clean(person.label) && person.rsvpStatus !== "Not attending" && person.rsvpStatus !== "Pending")
    .slice()
    .sort((left, right) => personSortRank(left) - personSortRank(right) || left.label.localeCompare(right.label) || left.id.localeCompare(right.id));
  const occupancy = new Map<string, TableOccupancy>();
  for (const table of tables) occupancy.set(table.id, { table, people: [] });

  const assignments: WeddingSeatingOptimizationAssignment[] = [];
  const hardViolations: WeddingSeatingOptimizationHardViolation[] = [];
  const softSignals: WeddingSeatingOptimizationSoftSignal[] = [];

  const peopleById = new Map(people.map((person) => [person.id, person]));
  const tablesById = new Map(tables.map((table) => [table.id, table]));
  const preservedByPerson = new Map(
    (input.preservedAssignments ?? [])
      .filter((assignment) => assignment.preservePlacement !== false && peopleById.has(assignment.personId))
      .map((assignment) => [assignment.personId, assignment]),
  );
  for (const person of people) {
    const preserved = preservedByPerson.get(person.id);
    if (!preserved) continue;
    const table = tablesById.get(preserved.tableId);
    if (!table) {
      assignments.push({ ...preserved, preservePlacement: true, placementIntent: preserved.placementIntent ?? "manual" });
      hardViolations.push(hardViolation(
        "manual_placement_unavailable",
        `${person.label}'s preserved table is no longer available. Choose another table before applying suggestions.`,
        person,
      ));
      continue;
    }
    const candidate = evaluateCandidate(person, table, occupancy.get(table.id)?.people ?? []);
    occupancy.get(table.id)?.people.push(person);
    hardViolations.push(...candidate.violations);
    softSignals.push(...candidate.signals);
    assignments.push({
      ...preserved,
      personLabel: person.label,
      tableLabel: table.label,
      preservePlacement: true,
      placementIntent: preserved.placementIntent ?? "manual",
      reasonLabels: uniqueStrings([
        "Kept in the chair chosen by the couple.",
        ...preserved.reasonLabels,
      ], 6),
    });
  }
  // Reserve a whole household before individuals consume its remaining chairs.
  // Hard feasibility and preserved seats always outrank household cohesion.
  const pending = people.filter((person) => !preservedByPerson.has(person.id));
  const groups = new Map<string, WeddingSeatingPersonNode[]>();
  for (const person of pending) {
    const key = person.householdId ? `household:${person.householdId}` : `person:${person.id}`;
    groups.set(key, [...(groups.get(key) ?? []), person]);
  }
  const orderedGroups = [...groups.values()].sort((a, b) =>
    Math.min(...a.map(personSortRank)) - Math.min(...b.map(personSortRank)) || b.length - a.length);
  const householdIssues: string[] = [];
  const place = (person: WeddingSeatingPersonNode, chosen: CandidateScore) => {
    occupancy.get(chosen.table.id)?.people.push(person);
    hardViolations.push(...chosen.violations);
    softSignals.push(...chosen.signals);
    assignments.push({ personId: person.id, personLabel: person.label,
      tableId: chosen.table.id, tableLabel: chosen.table.label, score: chosen.score,
      reasonLabels: chosen.reasonLabels.length ? chosen.reasonLabels : [`${chosen.table.label} is the best available fit for ${person.label}.`],
    });
  };
  for (const members of orderedGroups) {
    const householdId = members[0]!.householdId;
    const fixedTables = new Set(people.filter((p) => householdId && p.householdId === householdId)
      .flatMap((p) => preservedByPerson.get(p.id)?.tableId ?? []));
    const groupCandidates = tables.flatMap((table, index) => {
      if (fixedTables.size && (fixedTables.size > 1 || !fixedTables.has(table.id))) return [];
      const seated = [...(occupancy.get(table.id)?.people ?? [])];
      const candidates = members.map((person) => {
        const candidate = evaluateCandidate(person, table, seated, index);
        seated.push(person);
        return candidate;
      });
      return candidates.every((candidate) => candidate.violations.length === 0)
        ? [{ table, orderRank: index, score: candidates.reduce((sum, c) => sum + c.score, 0),
          violations: [], signals: [], reasonLabels: [] }] : [];
    });
    const groupTable = groupCandidates.length ? bestCandidate(groupCandidates).table : null;
    if (!groupTable && householdId && members.length + fixedTables.size > 1) {
      householdIssues.push(`${members[0]!.label}'s household could not fit together with the current capacity, required rules and preserved seats.`);
    }
    for (const person of members) {
      const candidates = (groupTable ? [groupTable] : tables).map((table, index) =>
        evaluateCandidate(person, table, occupancy.get(table.id)?.people ?? [], index));
      if (candidates.length) place(person, bestCandidate(candidates));
      else householdIssues.push(`${person.label} needs a table with available capacity.`);
    }
  }

  const assignmentByPerson = new Map(assignments.map((assignment) => [assignment.personId, assignment]));
  for (const person of people) {
    const assignment = assignmentByPerson.get(person.id);
    for (const relatedPersonId of person.requiredTogetherWithIds ?? []) {
      if (person.id.localeCompare(relatedPersonId) > 0) continue;
      const relatedAssignment = assignmentByPerson.get(relatedPersonId);
      if (assignment && relatedAssignment && assignment.tableId !== relatedAssignment.tableId) {
        hardViolations.push(hardViolation(
          "required_together_separate",
          `${person.label} and ${peopleById.get(relatedPersonId)?.label ?? "their required companion"} must sit together.`,
          person,
          tablesById.get(assignment.tableId),
          peopleById.get(relatedPersonId),
        ));
      }
    }
  }

  const proactiveIssueLabels = [...householdIssues, ...isolationIssueLabels(assignments, people, occupancy)];
  const explanationLabels = buildExplanationLabels(assignments, hardViolations, proactiveIssueLabels);
  const fingerprint = weddingSeatingOptimizationFingerprint({ assignments });
  return {
    assignments,
    totalScore: assignments.reduce((sum, assignment) => sum + assignment.score, 0),
    hardViolations,
    softSignals,
    explanationLabels,
    proactiveIssueLabels,
    applyLabel: hardViolations.length > 0 ? "Review before applying" : "Apply seating plan",
    alternativeLabel: "Show alternatives",
    fingerprint,
  };
}

export function weddingSeatingOptimizationFingerprint(input: Pick<WeddingSeatingOptimizationResult, "assignments"> & Partial<Pick<WeddingSeatingOptimizationResult, "tableLayout" | "floorFeatures" | "venuePlan" | "venueContext">>): string {
  const assignmentPart = input.assignments
    .map((assignment) => `${assignment.personId}:${assignment.tableId}${assignment.seatId ? `:${assignment.seatId}` : ""}`)
    .join("|");
  const layoutPart = (input.tableLayout ?? [])
    .map((table) => `${table.tableId}:${table.shape}:${table.capacity}:${table.x}:${table.y}:${table.rotation}`)
    .join("|");
  const floorPart = (input.floorFeatures ?? [])
    .map((floor) => `${floor.id}:${floor.x}:${floor.y}:${floor.width}:${floor.height}:${floor.rotation}`)
    .join("|");
  const plan = input.venuePlan;
  const planPart = plan ? [
    plan.sha256,
    plan.calibration.startX,
    plan.calibration.startY,
    plan.calibration.endX,
    plan.calibration.endY,
    plan.calibration.knownDistanceMeters,
    plan.calibration.confirmed ? "calibrated" : "uncalibrated",
    plan.planningThresholdMeters,
    plan.roomDimensionsMeters?.width ?? "",
    plan.roomDimensionsMeters?.length ?? "",
    plan.venueConfirmedAt ?? "unconfirmed",
  ].join(":") : "";
  const context = input.venueContext;
  const contextPart = context ? [context.eventName, context.locationName, context.venueName ?? "", context.vendorId ?? "", context.roomName ?? "", context.arrangementName ?? "", context.arrangementCapacity ?? "", context.roomDimensionsMeters?.width ?? "", context.roomDimensionsMeters?.length ?? ""].join(":") : "";
  const geometryPart = [layoutPart, floorPart, planPart, contextPart].filter(Boolean).join("#");
  return geometryPart ? `${assignmentPart}#${geometryPart}` : assignmentPart;
}

export function compactWeddingSeatingOptimizationResults(
  results: readonly WeddingSeatingOptimizationResult[] | null | undefined,
): WeddingSeatingOptimizationResult[] {
  const byFingerprint = new Map<string, WeddingSeatingOptimizationResult>();
  for (const result of results ?? []) {
    const fingerprint = result.fingerprint || weddingSeatingOptimizationFingerprint(result);
    if (!fingerprint) continue;
    byFingerprint.delete(fingerprint);
    byFingerprint.set(fingerprint, { ...result, fingerprint });
  }
  return Array.from(byFingerprint.values());
}

export function buildWeddingSeatingAlternativeResults(input: {
  people?: readonly WeddingSeatingPersonNode[] | null;
  tables?: readonly WeddingSeatingTableNode[] | null;
  preservedAssignments?: readonly WeddingSeatingOptimizationAssignment[] | null;
  count?: number | null;
}): WeddingSeatingOptimizationResult[] {
  const limit = Math.max(1, Math.min(4, Math.trunc(input.count ?? 2)));
  const tables = (input.tables ?? []).filter((table) => clean(table.id) && clean(table.label) && table.capacity > 0);
  if (tables.length <= 1) return [];
  const seen = new Set<string>();
  const results: WeddingSeatingOptimizationResult[] = [];
  for (let offset = 1; offset < tables.length && results.length < limit; offset += 1) {
    const rotatedTables = [...tables.slice(offset), ...tables.slice(0, offset)];
    const result = buildWeddingSeatingOptimizationResult({
      people: input.people,
      tables,
      tableOrderPreferenceIds: rotatedTables.map((table) => table.id),
      preservedAssignments: input.preservedAssignments,
    });
    const fingerprint = result.assignments.map((assignment) => `${assignment.personId}:${assignment.tableId}`).join("|");
    if (!fingerprint || seen.has(fingerprint)) continue;
    seen.add(fingerprint);
    results.push({
      ...result,
      explanationLabels: uniqueStrings([
        `Alternative ${results.length + 1}: ${result.hardViolations.length === 0 ? "no hard seating rule is broken" : `${result.hardViolations.length} rule check${result.hardViolations.length === 1 ? "" : "s"} need review`}.`,
        ...result.explanationLabels,
      ], 10),
    });
  }
  return results;
}

function isolationIssueLabels(
  assignments: readonly WeddingSeatingOptimizationAssignment[],
  people: readonly WeddingSeatingPersonNode[],
  occupancy: Map<string, TableOccupancy>,
): string[] {
  const byId = new Map(people.map((person) => [person.id, person]));
  const labels: string[] = [];
  for (const assignment of assignments) {
    const person = byId.get(assignment.personId);
    const seated = occupancy.get(assignment.tableId)?.people.filter((other) => other.id !== assignment.personId) ?? [];
    if (!person || seated.length === 0) continue;
    const personLanguages = normalizedSet(person.languages);
    const personGroups = normalizedSet(person.socialGroups);
    const hasConnection = seated.some((other) => (
      (person.householdId && other.householdId === person.householdId)
      || (person.familyId && other.familyId === person.familyId)
      || intersects(personLanguages, normalizedSet(other.languages))
      || intersects(personGroups, normalizedSet(other.socialGroups))
      || normalizedSet(person.preferTogetherWithIds).has(other.id.toLowerCase())
    ));
    if (!hasConnection) {
      labels.push(`${person.label} currently has no clear connection at ${assignment.tableLabel}.`);
    }
  }
  return uniqueStrings(labels, 8);
}

function buildExplanationLabels(
  assignments: readonly WeddingSeatingOptimizationAssignment[],
  hardViolations: readonly WeddingSeatingOptimizationHardViolation[],
  proactiveIssueLabels: readonly string[],
): string[] {
  const positive = assignments
    .filter((assignment) => assignment.reasonLabels.length > 0)
    .slice(0, 4)
    .map((assignment) => `${assignment.personLabel}: ${assignment.reasonLabels[0]}`);
  return uniqueStrings([
    hardViolations.length === 0 ? "No hard seating rule is broken in this draft." : `${hardViolations.length} seating rule needs review before applying.`,
    ...positive,
    ...proactiveIssueLabels,
  ], 10);
}

function afpRef(type: string, target: unknown, label: string, metadata?: Record<string, unknown>): AfpReference | null {
  const cleanTarget = clean(target);
  if (!cleanTarget) return null;
  return { type, target: cleanTarget, label, ...(metadata ? { metadata } : {}) };
}

function numeric(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0) : [];
}

function assignmentFromValue(value: unknown): WeddingSeatingOptimizationAssignment | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const personId = clean(record.personId);
  const tableId = clean(record.tableId);
  if (!personId || !tableId) return null;
  return {
    personId,
    personLabel: clean(record.personLabel) || personId,
    tableId,
    tableLabel: clean(record.tableLabel) || tableId,
    seatId: clean(record.seatId ?? record.seat_id) || null,
    placementIntent: ["manual", "accepted_suggestion", "imported"].includes(clean(record.placementIntent ?? record.placement_intent))
      ? clean(record.placementIntent ?? record.placement_intent) as WeddingSeatingOptimizationAssignment["placementIntent"]
      : "manual",
    preservePlacement: record.preservePlacement !== false && record.preserve_placement !== false,
    score: numeric(record.score),
    reasonLabels: stringArray(record.reasonLabels),
  };
}

function boundedNumber(value: unknown, minimum: number, maximum: number, fallback: number): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? Math.max(minimum, Math.min(maximum, parsed)) : fallback;
}

function tableLayoutFromValue(value: unknown): WeddingSeatingTableLayout | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const tableId = clean(record.tableId);
  if (!tableId) return null;
  const shape = clean(record.shape);
  const normalizedShape: WeddingSeatingTableLayout["shape"] = shape === "head"
    ? "head"
    : shape === "sweetheart"
      ? "sweetheart"
      : shape === "square"
        ? "square"
        : shape === "rectangle" || shape === "long"
      ? "rectangle"
      : "round";
  const rawRotation = boundedNumber(record.rotation, -360, 360, 0);
  const rotation = normalizedShape === "round" ? 0 : ((Math.round(rawRotation / 90) * 90) % 360 + 360) % 360;
  return {
    tableId,
    label: clean(record.label).slice(0, 80) || tableId,
    shape: normalizedShape,
    capacity: Math.round(boundedNumber(record.capacity, 1, 40, normalizedShape === "square" ? 4 : normalizedShape === "rectangle" ? 8 : normalizedShape === "sweetheart" ? 2 : normalizedShape === "head" ? 10 : 10)),
    x: boundedNumber(record.x, 0, 82, 8),
    y: boundedNumber(record.y, 0, 76, 9),
    rotation,
  };
}

function floorFeatureFromValue(value: unknown): WeddingSeatingFloorFeature | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const id = clean(record.id);
  const kind = clean(record.kind);
  if (!id || !["venue_room", "dance_floor", "dj_booth", "band_stage", "bar", "buffet", "cake_table", "gift_table", "photo_booth", "lounge", "entrance", "custom"].includes(kind)) return null;
  return {
    id,
    label: clean(record.label).slice(0, 80) || "Area",
    kind: kind as WeddingSeatingFloorFeature["kind"],
    x: boundedNumber(record.x, 0, 88, 45),
    y: boundedNumber(record.y, 0, 84, 45),
    width: boundedNumber(record.width, 8, 60, 24),
    height: boundedNumber(record.height, 8, 60, 20),
    rotation: ((Math.round(boundedNumber(record.rotation, -360, 360, 0) / 90) * 90) % 360 + 360) % 360,
  };
}

function violationFromValue(value: unknown): WeddingSeatingOptimizationHardViolation | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const type = clean(record.type);
  if (
    type !== "table_capacity"
    && type !== "conflict_same_table"
    && type !== "accessibility_table_required"
    && type !== "child_without_guardian"
    && type !== "manual_placement_unavailable"
    && type !== "required_table_feature"
    && type !== "required_together_separate"
  ) {
    return null;
  }
  return {
    type,
    personId: clean(record.personId) || null,
    tableId: clean(record.tableId) || null,
    relatedPersonId: clean(record.relatedPersonId) || null,
    label: clean(record.label) || "Seating rule needs review.",
  };
}

function signalFromValue(value: unknown): WeddingSeatingOptimizationSoftSignal | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const personId = clean(record.personId);
  const tableId = clean(record.tableId);
  if (!personId || !tableId) return null;
  return {
    personId,
    tableId,
    scoreDelta: numeric(record.scoreDelta),
    reasonLabel: clean(record.reasonLabel) || "Seating fit signal.",
  };
}

function assignmentsFromReferences(message: AfpMessage): WeddingSeatingOptimizationAssignment[] {
  return (message.references ?? [])
    .filter((reference) => reference.type === "seats_person_at_table")
    .map((reference): WeddingSeatingOptimizationAssignment | null => {
      const personId = clean(reference.target);
      const tableId = clean(reference.metadata?.table_id);
      if (!personId || !tableId) return null;
      return {
        personId,
        personLabel: clean(reference.metadata?.person_label) || personId,
        tableId,
        tableLabel: clean(reference.metadata?.table_label) || tableId,
        seatId: clean(reference.metadata?.seat_id) || null,
        placementIntent: ["manual", "accepted_suggestion", "imported"].includes(clean(reference.metadata?.placement_intent))
          ? clean(reference.metadata?.placement_intent) as WeddingSeatingOptimizationAssignment["placementIntent"]
          : "manual",
        preservePlacement: reference.metadata?.preserve_placement !== false,
        score: 0,
        reasonLabels: [],
      } satisfies WeddingSeatingOptimizationAssignment;
    })
    .filter((item): item is WeddingSeatingOptimizationAssignment => item !== null);
}

function buildSeatingSemanticComparison(result: WeddingSeatingOptimizationResult): WeddingSemanticUiObject["comparison"] {
  const byTable = new Map<string, WeddingSeatingOptimizationAssignment[]>();
  for (const assignment of result.assignments) {
    const key = `${assignment.tableId}:${assignment.tableLabel}`;
    byTable.set(key, [...(byTable.get(key) ?? []), assignment]);
  }
  const rows = Array.from(byTable.values()).slice(0, 8).map((assignments) => {
    const first = assignments[0];
    return {
      id: first?.tableId ?? `table:${assignments.length}`,
      cells: [
        first?.tableLabel ?? "Table",
        assignments.map((assignment) => assignment.personLabel).join(", "),
        uniqueStrings(assignments.flatMap((assignment) => assignment.reasonLabels), 3).join("; ") || "Balanced fit",
      ],
    };
  });
  return rows.length > 0
    ? {
      title: "Seating draft",
      columns: [
        { label: "Table", kind: "entity" },
        { label: "Guests", kind: "people" },
        { label: "Why", kind: "rationale" },
      ],
      rows,
    }
    : null;
}

function buildSeatingSemanticObject(result: WeddingSeatingOptimizationResult, idFingerprint: string): WeddingSemanticUiObject {
  const hasViolations = result.hardViolations.length > 0;
  const hasReviewIssues = result.proactiveIssueLabels.length > 0;
  const kind: WeddingSemanticUiKind = hasViolations
    ? "wedding_conflict"
    : hasReviewIssues
      ? "wedding_approval_required"
      : "wedding_comparison";
  const summary = result.hardViolations[0]?.label
    || result.proactiveIssueLabels[0]
    || result.explanationLabels[0]
    || "Seating draft ready for review.";
  return {
    id: `wedding-seating:${idFingerprint}`,
    kind,
    title: "Seating draft",
    stateLabel: hasViolations ? "Needs rule review" : hasReviewIssues ? "Review before applying" : "Ready to review",
    tone: hasViolations ? "risk" : hasReviewIssues ? "action" : "options",
    summary,
    comparison: buildSeatingSemanticComparison(result),
    actions: [
      {
        label: result.applyLabel,
        kind: "apply_wedding_seating_plan",
        enabled: !hasViolations && result.assignments.length > 0,
        targetMenu: "seating",
      },
      {
        label: result.alternativeLabel,
        kind: "show_wedding_seating_alternatives",
        enabled: result.assignments.length > 0,
        targetMenu: "seating",
      },
    ],
    semanticTags: uniqueStrings([
      kind,
      "wedding_seating",
      "wedding_seating_optimization",
      hasViolations ? "wedding_seating_review_required" : "wedding_seating_ready_to_apply",
    ]),
  };
}

export function weddingSeatingOptimizationResultToAfpMessage(input: {
  result: WeddingSeatingOptimizationResult;
  metadata?: unknown;
  createdAt?: string;
}): AfpMessage {
  const metadata = normalizeWeddingPlanningMetadata(input.metadata);
  const timestamp = input.createdAt ?? new Date().toISOString();
  const assignmentFingerprint = input.result.assignments
    ? weddingSeatingOptimizationFingerprint(input.result)
    : "";
  const idFingerprint = safeWeddingLabel(assignmentFingerprint).slice(0, 96) || "empty";
  const id = `afp-wedding-seating-optimization-${safeWeddingLabel(metadata.responseWorkspaceId)}-${idFingerprint}`;
  const semanticObject = input.result.semanticObject ?? buildSeatingSemanticObject(input.result, idFingerprint);
  const semanticTags = uniqueStrings([
    ...semanticObject.semanticTags,
    ...(input.result.semanticTags ?? []),
  ]);
  const references = [
    afpRef("wedding_plan", metadata.weddingPlanId, "Wedding plan"),
    afpRef("response_workspace", metadata.responseWorkspaceId, "Wedding workspace"),
    ...input.result.assignments.map((assignment) => afpRef("seats_person_at_table", assignment.personId, "Person seated at table", {
      table_id: assignment.tableId,
      table_label: assignment.tableLabel,
      person_label: assignment.personLabel,
      ...(assignment.seatId ? { seat_id: assignment.seatId } : {}),
      placement_intent: assignment.placementIntent ?? "manual",
      preserve_placement: assignment.preservePlacement !== false,
    })),
  ].filter((item): item is AfpReference => item !== null);

  return {
    id,
    thread_id: `wedding_seating:${safeWeddingLabel(metadata.responseWorkspaceId)}`,
    from: "system://wedding-planning",
    to: ["agent://wedding-planning", "agent://knowledge-graph", "agent://topology", "agent://decision-queue"],
    timestamp,
    type: "ledger",
    kind: "wedding_seating_optimization",
    subtype: "wedding_seating_optimization",
    supertags: uniqueStrings([
      ...metadata.supertags,
      "wedding_seating",
      "wedding_seating:optimization",
      "topology:wedding_guest_graph",
      "decisionos:wedding_seating",
      input.result.hardViolations.length > 0 ? "wedding_seating:review_required" : "wedding_seating:ready_to_apply",
      `wedding_plan:${safeWeddingLabel(metadata.weddingPlanId)}`,
      `response_workspace:${safeWeddingLabel(metadata.responseWorkspaceId)}`,
    ]),
    content: {
      ledger_kind: "wedding_seating_optimization",
      assignment_count: input.result.assignments.length,
      assignments: input.result.assignments,
      table_layout: input.result.tableLayout ?? [],
      floor_features: input.result.floorFeatures ?? [],
      venue_plan: weddingSeatingVenuePlanLedgerValue(input.result.venuePlan),
      venue_context: weddingSeatingVenueContextLedgerValue(input.result.venueContext),
      total_score: input.result.totalScore,
      hard_violations: input.result.hardViolations,
      soft_signals: input.result.softSignals,
      proactive_issues: input.result.proactiveIssueLabels,
      explanation_labels: input.result.explanationLabels,
      apply_label: input.result.applyLabel,
      alternative_label: input.result.alternativeLabel,
      semantic_kind: semanticObject.kind,
      semantic_tags: semanticTags,
      semantic_object: semanticObject,
      semantic_objects: [semanticObject],
      created_at: timestamp,
      assignment_fingerprint: assignmentFingerprint,
      markdown: [
        "# Seating draft",
        "",
        ...input.result.explanationLabels.map((label) => `- ${label}`),
      ].join("\n"),
    },
    metadata: {
      ...metadata,
      seating_optimization: true,
      semantic_kind: semanticObject.kind,
      semantic_tags: semanticTags,
      semantic_object: semanticObject,
      hard_violation_count: input.result.hardViolations.length,
      assignment_count: input.result.assignments.length,
      table_layout_count: input.result.tableLayout?.length ?? 0,
      floor_feature_count: input.result.floorFeatures?.length ?? 0,
      e2ee_required: true,
      searchable_terms: uniqueStrings([
        "wedding seating",
        "seating chart",
        "guest graph",
        "constraint optimization",
        metadata.weddingPlanId,
        metadata.responseWorkspaceId,
      ]),
    },
    views: [{
      format: "a2ui",
      content: {
        kind: "wedding_seating_optimization",
        title: "Seating draft",
        summary: input.result.explanationLabels[0] ?? "Seating draft ready for review.",
        primary_action: input.result.applyLabel,
        secondary_action: input.result.alternativeLabel,
        semantic_kind: semanticObject.kind,
        semantic_tags: semanticTags,
        semantic_object: semanticObject,
        semantic_objects: [semanticObject],
        badges: [
          `${input.result.assignments.length} guests placed`,
          input.result.hardViolations.length === 0 ? "Rules clear" : `${input.result.hardViolations.length} rule checks`,
        ],
      },
    }],
    attachments: [],
    references,
  };
}

export function weddingSeatingOptimizationResultToAfpSendInput(input: {
  result: WeddingSeatingOptimizationResult;
  metadata?: unknown;
  createdAt?: string;
}): SendAfpMessageInput {
  const message = weddingSeatingOptimizationResultToAfpMessage(input);
  return {
    thread_id: message.thread_id,
    from: message.from,
    to: message.to ?? [],
    timestamp: message.timestamp,
    type: message.type,
    kind: message.kind,
    subtype: message.subtype ?? undefined,
    content: message.content,
    views: message.views,
    attachments: message.attachments,
    references: message.references,
    supertags: message.supertags ?? [],
    metadata: message.metadata,
    store_in_relational: true,
  };
}

export function weddingSeatingOptimizationResultFromAfpMessage(message: AfpMessage): WeddingSeatingOptimizationResult | null {
  if (message.subtype !== "wedding_seating_optimization" && message.kind !== "wedding_seating_optimization") return null;
  const content = message.content && typeof message.content === "object" ? message.content as Record<string, unknown> : {};
  const assignments = Array.isArray(content.assignments)
    ? content.assignments.map(assignmentFromValue).filter((item): item is WeddingSeatingOptimizationAssignment => item !== null)
    : assignmentsFromReferences(message);
  const tableLayout = Array.isArray(content.table_layout)
    ? content.table_layout.map(tableLayoutFromValue).filter((item): item is WeddingSeatingTableLayout => item !== null).slice(0, 80)
    : [];
  const floorFeatures = Array.isArray(content.floor_features)
    ? content.floor_features.map(floorFeatureFromValue).filter((item): item is WeddingSeatingFloorFeature => item !== null).slice(0, 8)
    : [];
  const venuePlan = weddingSeatingVenuePlanFromValue(content.venue_plan);
  const venueContext = weddingSeatingVenueContextFromValue(content.venue_context);
  const hardViolations = Array.isArray(content.hard_violations)
    ? content.hard_violations.map(violationFromValue).filter((item): item is WeddingSeatingOptimizationHardViolation => item !== null)
    : [];
  const softSignals = Array.isArray(content.soft_signals)
    ? content.soft_signals.map(signalFromValue).filter((item): item is WeddingSeatingOptimizationSoftSignal => item !== null)
    : [];
  const proactiveIssueLabels = stringArray(content.proactive_issues);
  const explanationLabels = stringArray(content.explanation_labels);
  const semanticObject = weddingSemanticUiObjectsFromAfpLikeMessage(message)[0]
    ?? weddingSemanticUiObjectFromUnknown(content.semantic_object);
  const semanticTags = semanticObject?.semanticTags ?? stringArray(content.semantic_tags);
  return {
    assignments,
    tableLayout,
    floorFeatures,
    venuePlan,
    venueContext,
    totalScore: numeric(content.total_score) || assignments.reduce((total, assignment) => total + assignment.score, 0),
    hardViolations,
    softSignals,
    explanationLabels: explanationLabels.length > 0 ? explanationLabels : buildExplanationLabels(assignments, hardViolations, proactiveIssueLabels),
    proactiveIssueLabels,
    applyLabel: clean(content.apply_label) || "Apply seating plan",
    alternativeLabel: clean(content.alternative_label) || "Show alternatives",
    savedAt: clean(content.created_at) || message.timestamp || null,
    fingerprint: clean(content.assignment_fingerprint) || weddingSeatingOptimizationFingerprint({ assignments }),
    semanticKind: semanticObject?.kind ?? null,
    semanticTags,
    semanticObject,
  };
}
