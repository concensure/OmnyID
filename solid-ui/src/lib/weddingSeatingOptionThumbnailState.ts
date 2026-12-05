import { buildWeddingSeatingCanvasTables, type WeddingSeatingCanvasTable } from "@/lib/weddingSeatingCanvasLayoutState";
import type {
  WeddingSeatingOptimizationAssignment,
  WeddingSeatingOptimizationResult,
  WeddingSeatingTableLayout,
  WeddingSeatingTableNode,
} from "@/lib/weddingSeatingOptimizationState";

export type WeddingSeatingOptionThumbnailTable = {
  id: string;
  label: string;
  shape: WeddingSeatingCanvasTable["shape"];
  x: number;
  y: number;
  capacity: number;
  occupants: Array<{ initials: string; x: number; y: number }>;
};

export type WeddingSeatingOptionThumbnail = {
  tables: WeddingSeatingOptionThumbnailTable[];
  placedCount: number;
  unplacedCount: number;
};

function initials(label: string): string {
  return label
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("") || "?";
}

function normalizedPositions(tables: readonly WeddingSeatingCanvasTable[]): Map<string, { x: number; y: number }> {
  const raw = tables.map((table) => ({
    id: table.id,
    x: table.x * 9.6 + 160,
    y: table.y * 6.2 + 112,
  }));
  const minX = Math.min(...raw.map((table) => table.x), 0);
  const maxX = Math.max(...raw.map((table) => table.x), 960);
  const minY = Math.min(...raw.map((table) => table.y), 0);
  const maxY = Math.max(...raw.map((table) => table.y), 620);
  return new Map(raw.map((table) => [table.id, {
    x: 34 + (table.x - minX) * 252 / Math.max(1, maxX - minX),
    y: 30 + (table.y - minY) * 150 / Math.max(1, maxY - minY),
  }]));
}

/** Pure, read-only data for an alternative's compact room thumbnail. */
export function buildWeddingSeatingOptionThumbnail(input: {
  tables: readonly WeddingSeatingTableNode[];
  result: WeddingSeatingOptimizationResult;
  fallbackTableLayout?: readonly WeddingSeatingTableLayout[] | null;
}): WeddingSeatingOptionThumbnail {
  const tableLayout = input.result.tableLayout?.length
    ? input.result.tableLayout
    : input.fallbackTableLayout ?? [];
  const allowedTableIds = new Set([
    ...input.tables.map((table) => table.id),
    ...tableLayout.map((table) => table.tableId),
  ]);
  // The editable-canvas recovery path can synthesize a table for a legacy
  // assignment. A comparison thumbnail must never imply that a missing table
  // exists, so retain only supplied/current geometry.
  const canvasTables = buildWeddingSeatingCanvasTables(input.tables, {
    ...input.result,
    tableLayout: [...tableLayout],
  }).filter((table) => allowedTableIds.has(table.id));
  const byTable = new Map<string, WeddingSeatingOptimizationAssignment[]>();
  for (const assignment of input.result.assignments) {
    byTable.set(assignment.tableId, [...(byTable.get(assignment.tableId) ?? []), assignment]);
  }
  const positions = normalizedPositions(canvasTables);
  const tableIds = new Set(canvasTables.map((table) => table.id));
  return {
    tables: canvasTables.map((table) => {
      const placed = byTable.get(table.id) ?? [];
      const centre = positions.get(table.id)!;
      const radiusX = table.shape === "head" ? 21 : table.shape === "rectangle" ? 18 : table.shape === "sweetheart" ? 13 : 16;
      const radiusY = table.shape === "head" ? 9 : table.shape === "rectangle" ? 12 : table.shape === "sweetheart" ? 7 : 15;
      return {
        id: table.id,
        label: table.label,
        shape: table.shape,
        x: centre.x,
        y: centre.y,
        capacity: table.capacity,
        occupants: placed.slice(0, table.capacity).map((assignment, index) => {
          const angle = Math.PI * 2 * index / Math.max(1, placed.length) - Math.PI / 2;
          return {
            initials: initials(assignment.personLabel),
            x: centre.x + Math.cos(angle) * radiusX,
            y: centre.y + Math.sin(angle) * radiusY,
          };
        }),
      };
    }),
    placedCount: input.result.assignments.filter((assignment) => tableIds.has(assignment.tableId)).length,
    unplacedCount: input.result.assignments.filter((assignment) => !tableIds.has(assignment.tableId)).length,
  };
}
