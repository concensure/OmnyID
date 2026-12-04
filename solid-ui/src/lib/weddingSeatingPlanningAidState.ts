import type { WeddingSeatingCanvasTable } from "@/lib/weddingSeatingCanvasLayoutState";

export type WeddingSeatingSnapResult = {
  x: number;
  y: number;
  alignedXWith: string | null;
  alignedYWith: string | null;
};

export type WeddingSeatingWalkwayPlanningAid = {
  id: string;
  firstTableId: string;
  secondTableId: string;
  label: string;
};

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value));
}

function nearestAlignment(
  value: number,
  candidates: readonly WeddingSeatingCanvasTable[],
  axis: "x" | "y",
  threshold: number,
): WeddingSeatingCanvasTable | null {
  return candidates
    .map((table) => ({ table, distance: Math.abs(table[axis] - value) }))
    .filter((entry) => entry.distance <= threshold)
    .sort((left, right) => left.distance - right.distance || left.table.id.localeCompare(right.table.id))[0]?.table ?? null;
}

export function snapWeddingSeatingCanvasTablePosition(input: {
  tableId: string;
  x: number;
  y: number;
  tables: readonly WeddingSeatingCanvasTable[];
  gridStep?: number;
  alignmentThreshold?: number;
}): WeddingSeatingSnapResult {
  const others = input.tables.filter((table) => table.id !== input.tableId);
  const threshold = Math.max(0, input.alignmentThreshold ?? 1.25);
  const gridStep = Math.max(0.5, input.gridStep ?? 2);
  const alignedX = nearestAlignment(input.x, others, "x", threshold);
  const alignedY = nearestAlignment(input.y, others, "y", threshold);
  const x = alignedX?.x ?? Math.round(input.x / gridStep) * gridStep;
  const y = alignedY?.y ?? Math.round(input.y / gridStep) * gridStep;
  return {
    x: Math.round(clamp(x, 0, 82) * 100) / 100,
    y: Math.round(clamp(y, 0, 76) * 100) / 100,
    alignedXWith: alignedX?.label ?? null,
    alignedYWith: alignedY?.label ?? null,
  };
}

function tableBodySize(table: WeddingSeatingCanvasTable): { width: number; height: number } {
  if (table.shape === "head") return { width: 288, height: 80 };
  if (table.shape === "rectangle") return { width: 208, height: 112 };
  if (table.shape === "sweetheart") return { width: 152, height: 64 };
  if (table.shape === "square") return { width: 160, height: 160 };
  return { width: 160, height: 160 };
}

function tableFootprint(table: WeddingSeatingCanvasTable) {
  const body = tableBodySize(table);
  const radians = table.rotation * Math.PI / 180;
  const width = Math.abs(Math.cos(radians)) * body.width + Math.abs(Math.sin(radians)) * body.height;
  const height = Math.abs(Math.sin(radians)) * body.width + Math.abs(Math.cos(radians)) * body.height;
  return {
    centerX: table.x + (160 / 960 * 100),
    centerY: table.y + (112 / 620 * 100),
    halfWidth: width / 2 / 960 * 100,
    halfHeight: height / 2 / 620 * 100,
  };
}

export function buildWeddingSeatingWalkwayPlanningAids(
  tables: readonly WeddingSeatingCanvasTable[],
): WeddingSeatingWalkwayPlanningAid[] {
  const aids: WeddingSeatingWalkwayPlanningAid[] = [];
  for (let firstIndex = 0; firstIndex < tables.length; firstIndex += 1) {
    const first = tables[firstIndex]!;
    const firstFootprint = tableFootprint(first);
    for (let secondIndex = firstIndex + 1; secondIndex < tables.length; secondIndex += 1) {
      const second = tables[secondIndex]!;
      const secondFootprint = tableFootprint(second);
      const closeHorizontally = Math.abs(firstFootprint.centerX - secondFootprint.centerX)
        < firstFootprint.halfWidth + secondFootprint.halfWidth + 2.5;
      const closeVertically = Math.abs(firstFootprint.centerY - secondFootprint.centerY)
        < firstFootprint.halfHeight + secondFootprint.halfHeight + 3.8;
      if (!closeHorizontally || !closeVertically) continue;
      aids.push({
        id: [first.id, second.id].sort().join("--"),
        firstTableId: first.id,
        secondTableId: second.id,
        label: `${first.label} and ${second.label} are close on this uncalibrated plan.`,
      });
    }
  }
  return aids;
}
