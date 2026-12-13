import type { WeddingGuestTrackingRow } from "@/lib/weddingGuestTrackingState";
import type {
  WeddingSeatingOptimizationAssignment,
  WeddingSeatingTableLayout,
} from "@/lib/weddingSeatingOptimizationState";

export type WeddingSeatingOutputRow = {
  ageLabel?: string;
  guestId: string;
  guestLabel: string;
  tableId: string;
  tableLabel: string;
  chairLabel: string;
  mealLabel: string;
};

export type WeddingSeatingRevisionOutput = {
  sourceFingerprint: string;
  sourceWorkspaceId: string;
  generatedAt: string;
  rows: WeddingSeatingOutputRow[];
  venueRows: Array<{
    tableId: string;
    tableLabel: string;
    shape: WeddingSeatingTableLayout["shape"] | "unspecified";
    capacity: number | null;
    guestCount: number;
    x: number | null;
    y: number | null;
    rotation: number | null;
  }>;
  unresolvedChairCount: number;
  outstandingChangeCount: number;
};

function clean(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function csvCell(value: unknown): string {
  const text = String(value ?? "");
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function chairLabel(assignment: WeddingSeatingOptimizationAssignment): string {
  const match = clean(assignment.seatId).match(/:seat:(\d+)$/);
  return match ? `Chair ${match[1]}` : "Chair not assigned";
}

export function buildWeddingSeatingRevisionOutput(input: {
  assignments?: readonly WeddingSeatingOptimizationAssignment[] | null;
  guests?: readonly WeddingGuestTrackingRow[] | null;
  tableLayout?: readonly WeddingSeatingTableLayout[] | null;
  sourceFingerprint?: string | null;
  sourceWorkspaceId?: string | null;
  generatedAt?: string | null;
  outstandingChangeCount?: number | null;
}): WeddingSeatingRevisionOutput {
  const guestsById = new Map<string, WeddingGuestTrackingRow>();
  for (const guest of input.guests ?? []) {
    guestsById.set(guest.id, guest);
    if (guest.personId) guestsById.set(guest.personId, guest);
  }
  const rows = (input.assignments ?? []).map((assignment): WeddingSeatingOutputRow => {
    const guest = guestsById.get(assignment.personId);
    return {
      ...(guest?.ageBand ? { ageLabel: guest.ageBand === "child_under_12" ? "Child" : guest.ageBand === "infant" ? "Infant" : guest.ageBand === "adult" ? "Adult" : guest.ageBand === "teen" ? "Teen" : "Not recorded" } : {}),
      guestId: assignment.personId,
      guestLabel: guest?.displayName || assignment.personLabel,
      tableId: assignment.tableId,
      tableLabel: assignment.tableLabel,
      chairLabel: chairLabel(assignment),
      mealLabel: clean(guest?.mealPreference) || "Not recorded",
    };
  }).sort((left, right) => left.guestLabel.localeCompare(right.guestLabel)
    || left.tableLabel.localeCompare(right.tableLabel, undefined, { numeric: true }));
  const guestCountByTable = new Map<string, number>();
  for (const row of rows) guestCountByTable.set(row.tableId, (guestCountByTable.get(row.tableId) ?? 0) + 1);
  const layoutByTable = new Map((input.tableLayout ?? []).map((table) => [table.tableId, table]));
  const tableIds = new Set([...rows.map((row) => row.tableId), ...layoutByTable.keys()]);
  const venueRows = Array.from(tableIds).map((tableId) => {
    const layout = layoutByTable.get(tableId);
    const assignment = rows.find((row) => row.tableId === tableId);
    return {
      tableId,
      tableLabel: layout?.label || assignment?.tableLabel || tableId,
      shape: layout?.shape ?? "unspecified" as const,
      capacity: layout?.capacity ?? null,
      guestCount: guestCountByTable.get(tableId) ?? 0,
      x: layout?.x ?? null,
      y: layout?.y ?? null,
      rotation: layout?.rotation ?? null,
    };
  }).sort((left, right) => left.tableLabel.localeCompare(right.tableLabel, undefined, { numeric: true }));
  return {
    sourceFingerprint: clean(input.sourceFingerprint) || "unspecified",
    sourceWorkspaceId: clean(input.sourceWorkspaceId) || "unspecified",
    generatedAt: clean(input.generatedAt) || new Date().toISOString(),
    rows,
    venueRows,
    unresolvedChairCount: rows.filter((row) => row.chairLabel === "Chair not assigned").length,
    outstandingChangeCount: Math.max(0, Math.trunc(input.outstandingChangeCount ?? 0)),
  };
}

function metadataColumns(output: WeddingSeatingRevisionOutput): string[] {
  const status = output.unresolvedChairCount > 0 || output.outstandingChangeCount > 0
    ? `${output.unresolvedChairCount} chair checks; ${output.outstandingChangeCount} seating changes`
    : "Current at generation";
  return [output.sourceFingerprint, output.sourceWorkspaceId, output.generatedAt, status];
}

export function weddingSeatingAlphabeticalFinderCsv(output: WeddingSeatingRevisionOutput): string {
  const header = ["Guest", "Table", "Chair", "Source seating revision", "Source workspace", "Generated at", "Status"];
  return [
    header,
    ...output.rows.map((row) => [row.guestLabel, row.tableLabel, row.chairLabel, ...metadataColumns(output)]),
  ].map((row) => row.map(csvCell).join(",")).join("\r\n");
}

export function weddingSeatingPlaceCardCsv(
  output: WeddingSeatingRevisionOutput,
  includeMeal = false,
): string {
  const header = ["Guest", "Table", "Chair", ...(includeMeal ? ["Meal"] : []), "Source seating revision", "Source workspace", "Generated at"];
  return [
    header,
    ...output.rows.map((row) => [
      row.guestLabel,
      row.tableLabel,
      row.chairLabel,
      ...(includeMeal ? [row.mealLabel] : []),
      output.sourceFingerprint,
      output.sourceWorkspaceId,
      output.generatedAt,
    ]),
  ].map((row) => row.map(csvCell).join(",")).join("\r\n");
}

export function weddingSeatingCatererCountCsv(output: WeddingSeatingRevisionOutput): string {
  const counts = new Map<string, Map<string, number>>();
  for (const row of output.rows) {
    const meals = counts.get(row.tableLabel) ?? new Map<string, number>();
    meals.set(row.mealLabel, (meals.get(row.mealLabel) ?? 0) + 1);
    counts.set(row.tableLabel, meals);
  }
  const rows = Array.from(counts.entries())
    .sort(([left], [right]) => left.localeCompare(right, undefined, { numeric: true }))
    .flatMap(([table, meals]) => Array.from(meals.entries())
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([meal, count]) => [table, meal, count, output.sourceFingerprint, output.sourceWorkspaceId, output.generatedAt]));
  return [
    ["Table", "Meal", "Count", "Source seating revision", "Source workspace", "Generated at"],
    ...rows,
  ].map((row) => row.map(csvCell).join(",")).join("\r\n");
}

export function weddingSeatingVenueLayoutCsv(output: WeddingSeatingRevisionOutput): string {
  return [
    ["Table", "Shape", "Capacity", "Guests", "X", "Y", "Rotation", "Source seating revision", "Source workspace", "Generated at", "Outstanding changes"],
    ...output.venueRows.map((row) => [
      row.tableLabel,
      row.shape,
      row.capacity ?? "Not recorded",
      row.guestCount,
      row.x ?? "Not recorded",
      row.y ?? "Not recorded",
      row.rotation ?? "Not recorded",
      output.sourceFingerprint,
      output.sourceWorkspaceId,
      output.generatedAt,
      output.outstandingChangeCount,
    ]),
  ].map((row) => row.map(csvCell).join(",")).join("\r\n");
}
