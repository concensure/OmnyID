import type { WeddingSeatingCanvasTable } from "./weddingSeatingCanvasLayoutState";
import type { WeddingSeatingTableLayout, WeddingSeatingVenuePlan } from "./weddingSeatingTypes";

export type SeatingRoomSize = { width: number; length: number };
export function seatingPixelsPerMeter(room?: SeatingRoomSize | null, plan?: WeddingSeatingVenuePlan | null): number {
  if (plan?.calibration.confirmed && plan.imageAspectRatio && plan.calibration.knownDistanceMeters > 0) {
    const width = Math.min(960, 620 * plan.imageAspectRatio), height = width / plan.imageAspectRatio;
    const line = Math.hypot((plan.calibration.endX - plan.calibration.startX) * width / 100, (plan.calibration.endY - plan.calibration.startY) * height / 100);
    if (line > 0) return line / plan.calibration.knownDistanceMeters;
  }
  return room && room.width > 0 && room.length > 0 ? Math.min(806 / room.width, 520 / room.length) : 60;
}
export function seatingTableMeters(table: Pick<WeddingSeatingTableLayout, "shape" | "widthMeters" | "depthMeters">) {
  const defaults = { round: [1.8, 1.8], square: [1.2, 1.2], rectangle: [2.4, 0.9], oval: [2.4, 1.2], head: [4.8, 0.9], sweetheart: [1.5, 0.75], ceremony_row: [3.6, 0.5] }[table.shape];
  return { width: table.widthMeters ?? defaults[0], depth: table.depthMeters ?? defaults[1] };
}
export function seatingTablePixels(table: WeddingSeatingTableLayout, pixelsPerMeter: number) {
  const size = seatingTableMeters(table);
  return { width: size.width * pixelsPerMeter, height: size.depth * pixelsPerMeter };
}
export type SeatingArrangement = "grid" | "head_top" | "head_centre" | "ceremony";
/** Existing chair ids/assignments and locked objects are preserved. */
export function arrangeSeatingTables(tables: readonly WeddingSeatingCanvasTable[], pattern: SeatingArrangement): WeddingSeatingCanvasTable[] {
  const movable = tables.filter(t => !t.layoutLocked);
  const columns = Math.max(1, Math.ceil(Math.sqrt(movable.length)));
  const rows = Math.max(1, Math.ceil(movable.length / columns));
  return tables.map(table => {
    if (table.layoutLocked) return table;
    const i = movable.indexOf(table), column = i % columns, row = Math.floor(i / columns);
    let centreX = (column + 1) * 960 / (columns + 1), centreY = (row + 1) * 620 / (rows + 1);
    if (pattern === "ceremony") {
      centreX = column < columns / 2 ? 140 + column * 150 : 560 + (column - Math.ceil(columns / 2)) * 150;
      centreY = 110 + row * Math.min(90, 400 / rows);
    }
    if ((pattern === "head_top" || pattern === "head_centre") && table.shape === "head") {
      centreX = 480; centreY = pattern === "head_top" ? 90 : 310;
    }
    return { ...table, x: Math.max(0, Math.min(82, (centreX - 160) / 9.6)), y: Math.max(0, Math.min(76, (centreY - 112) / 6.2)) };
  });
}
/** Conservative rotated bounding boxes, including 0.45 m for occupied chairs. */
export function seatingMetricWarnings(tables: readonly WeddingSeatingCanvasTable[], room?: SeatingRoomSize | null): string[] {
  if (!room) return [];
  const scale = seatingPixelsPerMeter(room), left = (960 - room.width * scale) / 2, top = (620 - room.length * scale) / 2;
  const boxes = tables.map(table => {
    const size = seatingTableMeters(table), turned = table.rotation % 180 !== 0;
    return { table, x: (table.x * 9.6 + 160 - left) / scale, y: (table.y * 6.2 + 112 - top) / scale, w: (turned ? size.depth : size.width) / 2 + 0.45, h: (turned ? size.width : size.depth) / 2 + 0.45 };
  });
  const warnings: string[] = [];
  for (const [index, a] of boxes.entries()) {
    if (a.x - a.w < 0 || a.y - a.h < 0 || a.x + a.w > room.width || a.y + a.h > room.length) warnings.push(`${a.table.label}: furniture or chairs extend beyond the room.`);
    for (const b of boxes.slice(index + 1)) {
      const gap = Math.hypot(Math.max(0, Math.abs(a.x - b.x) - a.w - b.w), Math.max(0, Math.abs(a.y - b.y) - a.h - b.h));
      if (gap < 1.2) warnings.push(`${a.table.label} / ${b.table.label}: estimated chair clearance ${gap.toFixed(1)} m; review with the venue.`);
    }
  }
  return warnings;
}
