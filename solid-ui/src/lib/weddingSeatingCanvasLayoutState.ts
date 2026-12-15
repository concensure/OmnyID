import { seatingDecorCatalog } from "./weddingSeatingDecorCatalog";
import type {
  WeddingSeatingFloorFeature,
  WeddingSeatingOptimizationResult,
  WeddingSeatingTableLayout,
  WeddingSeatingTableNode,
} from "@/lib/weddingSeatingOptimizationState";

export type WeddingSeatingCanvasTable = WeddingSeatingTableNode & WeddingSeatingTableLayout;

export const WEDDING_SEATING_TABLE_PRESETS = {
  oval: { label: "Oval table", capacity: 8 },
  ceremony_row: { label: "Ceremony row", capacity: 6 },
  round: { label: "Round table", capacity: 10 },
  square: { label: "Square table", capacity: 4 },
  rectangle: { label: "Rectangular table", capacity: 8 },
  head: { label: "Head table", capacity: 10 },
  sweetheart: { label: "Sweetheart table", capacity: 2 },
} as const satisfies Record<WeddingSeatingTableLayout["shape"], { label: string; capacity: number }>;

const TABLE_SHAPES = new Set<WeddingSeatingTableLayout["shape"]>(["round", "square", "rectangle", "head", "sweetheart", "oval", "ceremony_row"]);
const FLOOR_KINDS = new Set<WeddingSeatingFloorFeature["kind"]>(["venue_room", "dance_floor", "dj_booth", "band_stage", "bar", "buffet", "cake_table", "gift_table", "photo_booth", "lounge", "entrance", "custom"]);

function bounded(value: unknown, minimum: number, maximum: number, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? Math.max(minimum, Math.min(maximum, value)) : fallback;
}

function normalizedRotation(value: unknown, round = false): number {
  if (round) return 0;
  const rotation = bounded(value, -360, 360, 0);
  return ((Math.round(rotation / 90) * 90) % 360 + 360) % 360;
}

function cleanLabel(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, 80) : fallback;
}

/**
 * Keep a recovered plan drawable even when an older ledger entry or a
 * hand-crafted fixture contains stale geometry. Persistence has a matching
 * server gate; this is the local recovery boundary for an already-read plan.
 */
export function normalizeWeddingSeatingCanvasTables(tables: readonly WeddingSeatingCanvasTable[]): WeddingSeatingCanvasTable[] {
  const ids = new Set<string>();
  return tables.flatMap((table, index) => {
    const id = typeof table.id === "string" ? table.id.trim().slice(0, 160) : "";
    if (!id || ids.has(id)) return [];
    ids.add(id);
    const shape = TABLE_SHAPES.has(table.shape) ? table.shape : "round";
    const fallback = WEDDING_SEATING_TABLE_PRESETS[shape];
    return [{
      ...table,
      ...metricFields(table),
      id,
      tableId: id,
      label: cleanLabel(table.label, `${fallback.label} ${index + 1}`),
      shape,
      capacity: Math.round(bounded(table.capacity, 1, 40, fallback.capacity)),
      x: bounded(table.x, 0, 82, 8 + (index % 3) * 31),
      y: bounded(table.y, 0, 76, 9 + Math.floor(index / 3) * 31),
      rotation: normalizedRotation(table.rotation, shape === "round"),
    }];
  });
}

export function normalizeWeddingSeatingFloorFeatures(features: readonly WeddingSeatingFloorFeature[]): WeddingSeatingFloorFeature[] {
  const ids = new Set<string>();
  return features.flatMap((feature) => {
    const id = typeof feature.id === "string" ? feature.id.trim().slice(0, 160) : "";
    if (!id || ids.has(id) || !FLOOR_KINDS.has(feature.kind)) return [];
    ids.add(id);
    return [{
      ...feature,
      ...metricFields(feature),
      id,
      iconId: seatingDecorCatalog.some(item => item.id === feature.iconId) ? feature.iconId : undefined,
      label: cleanLabel(feature.label, "Area"),
      x: bounded(feature.x, 0, 88, 45),
      y: bounded(feature.y, 0, 84, 45),
      width: bounded(feature.width, 8, 60, 24),
      height: bounded(feature.height, 8, 60, 20),
      rotation: normalizedRotation(feature.rotation),
    }];
  });
}

/**
 * Suggest a deliberate, visible first position for a new table. This is only a
 * canvas convenience; the couple remains free to drag it anywhere before the
 * normal revisioned Save action.
 */
export function findWeddingSeatingCanvasOpenPosition(
  tables: readonly Pick<WeddingSeatingCanvasTable, "x" | "y">[],
  options: { offset?: number } = {},
): { x: number; y: number } {
  const offset = options.offset ?? 0;
  const candidates = [
    [10, 12], [38, 12], [66, 12],
    [10, 43], [38, 43], [66, 43],
    [10, 72], [38, 72], [66, 72],
  ].map(([x, y]) => ({ x: Math.min(82, x + offset), y: Math.min(76, y + offset) }));
  return candidates.find((candidate) => tables.every((table) => (
    Math.hypot(table.x - candidate.x, table.y - candidate.y) >= 23
  ))) ?? { x: Math.min(82, 12 + offset * 2), y: Math.min(76, 14 + offset * 2) };
}

function inferredShape(table: WeddingSeatingTableNode): WeddingSeatingTableLayout["shape"] {
  if (/head|bridal|couple/i.test(table.label)) return "head";
  if (/long|rectangle|trestle/i.test(table.label)) return "rectangle";
  return "round";
}

export function buildWeddingSeatingCanvasTables(
  sourceTables: readonly WeddingSeatingTableNode[],
  result: WeddingSeatingOptimizationResult | null,
): WeddingSeatingCanvasTable[] {
  const sourceById = new Map<string, WeddingSeatingTableNode>();
  for (const table of sourceTables) {
    const id = typeof table.id === "string" ? table.id.trim().slice(0, 160) : "";
    if (id && !sourceById.has(id)) sourceById.set(id, { ...table, id });
  }
  for (const assignment of result?.assignments ?? []) {
    if (!sourceById.has(assignment.tableId)) {
      sourceById.set(assignment.tableId, {
        id: assignment.tableId,
        label: assignment.tableLabel,
        capacity: 8,
      });
    }
  }
  const savedById = new Map<string, WeddingSeatingTableLayout>();
  for (const table of result?.tableLayout ?? []) {
    const tableId = typeof table.tableId === "string" ? table.tableId.trim().slice(0, 160) : "";
    if (!tableId || savedById.has(tableId)) continue;
    const shape = TABLE_SHAPES.has(table.shape) ? table.shape : "round";
    const fallback = WEDDING_SEATING_TABLE_PRESETS[shape];
    savedById.set(tableId, {
      ...metricFields(table),
      tableId,
      label: cleanLabel(table.label, tableId),
      shape,
      capacity: Math.round(bounded(table.capacity, 1, 40, fallback.capacity)),
      x: bounded(table.x, 0, 82, 8),
      y: bounded(table.y, 0, 76, 9),
      rotation: normalizedRotation(table.rotation, shape === "round"),
    });
  }
  const orderedIds = [
    ...(result?.tableLayout ?? []).map((table) => table.tableId),
    ...sourceById.keys(),
  ].filter((id, index, all) => all.indexOf(id) === index);

  return normalizeWeddingSeatingCanvasTables(orderedIds.map((id, index) => {
    const source = sourceById.get(id);
    const saved = savedById.get(id);
    const label = saved?.label || source?.label || `Table ${index + 1}`;
    const shape = saved?.shape ?? inferredShape({ id, label, capacity: source?.capacity ?? 8 });
    return {
      ...source,
      ...metricFields(saved ?? {}),
      id,
      tableId: id,
      label,
      capacity: saved?.capacity ?? source?.capacity ?? WEDDING_SEATING_TABLE_PRESETS[shape].capacity,
      shape,
      x: saved?.x ?? 8 + (index % 3) * 31,
      y: saved?.y ?? 9 + Math.floor(index / 3) * 31,
      rotation: shape === "round" ? 0 : saved?.rotation ?? 0,
    };
  }));
}

export function rotateWeddingSeatingCanvasTable(
  table: WeddingSeatingCanvasTable,
  direction: -1 | 1 = 1,
): WeddingSeatingCanvasTable {
  if (table.shape === "round") return table;
  return { ...table, rotation: ((table.rotation + direction * 90) % 360 + 360) % 360 };
}

export function resizeWeddingSeatingCanvasTable(
  table: WeddingSeatingCanvasTable,
  change: -1 | 1,
): WeddingSeatingCanvasTable {
  return { ...table, capacity: Math.max(1, Math.min(40, table.capacity + change)) };
}

export function weddingSeatingTableLayout(
  tables: readonly WeddingSeatingCanvasTable[],
): WeddingSeatingTableLayout[] {
  return normalizeWeddingSeatingCanvasTables(tables).map((table) => ({
    ...metricFields(table),
    tableId: table.id,
    label: table.label,
    shape: table.shape,
    capacity: table.capacity,
    x: Math.round(table.x * 100) / 100,
    y: Math.round(table.y * 100) / 100,
    rotation: table.shape === "round" ? 0 : table.rotation,
  }));
}

export function weddingSeatingSeatPosition(input: {
  shape: WeddingSeatingTableLayout["shape"];
  rotation: number;
  seatIndex: number;
  seatCount: number;
}): { x: number; y: number } {
  const count = Math.max(1, input.seatCount);
  const angle = (Math.PI * 2 * input.seatIndex / count) - Math.PI / 2;
  const extraRadius = Math.min(36, Math.max(0, count - 10) * 1.4);
  const radiusX = (input.shape === "head" ? 142 : input.shape === "rectangle" ? 112 : input.shape === "sweetheart" ? 76 : input.shape === "square" ? 84 : 94) + extraRadius;
  const radiusY = (input.shape === "head" ? 54 : input.shape === "rectangle" ? 76 : input.shape === "sweetheart" ? 40 : input.shape === "square" ? 84 : 92) + Math.min(22, extraRadius);
  const unrotatedX = Math.cos(angle) * radiusX;
  const unrotatedY = Math.sin(angle) * radiusY;
  const rotation = input.shape === "round" ? 0 : input.rotation * Math.PI / 180;
  return {
    x: unrotatedX * Math.cos(rotation) - unrotatedY * Math.sin(rotation),
    y: unrotatedX * Math.sin(rotation) + unrotatedY * Math.cos(rotation),
  };
}

function metricFields(value: Partial<WeddingSeatingTableLayout>) {
  return { ...(value.widthMeters !== undefined ? { widthMeters: bounded(value.widthMeters, 0.3, 30, 1.8) } : {}), ...(value.depthMeters !== undefined ? { depthMeters: bounded(value.depthMeters, 0.3, 30, 0.9) } : {}), ...(value.layoutLocked !== undefined ? { layoutLocked: value.layoutLocked === true } : {}) };
}
