import type { WeddingSeatingOptimizationResult } from "./weddingSeatingTypes";
import { seatingPixelsPerMeter, seatingTablePixels } from "./weddingSeatingMetricGeometry";
const escaped = (text: string) => text.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
/** Portable vector output contains room objects and table labels, never guest rules or notes. */
export function weddingSeatingFloorSvg(result: WeddingSeatingOptimizationResult): string {
  const room = result.venuePlan?.roomDimensionsMeters ?? result.venueContext?.roomDimensionsMeters;
  const scale = seatingPixelsPerMeter(room, result.venuePlan);
  const width = room ? room.width * scale : 958, height = room ? room.length * scale : 618;
  const tables = (result.tableLayout ?? []).map(table => {
    const body = seatingTablePixels(table, scale);
    return `<g transform="translate(${table.x * 9.6 + 160} ${table.y * 6.2 + 112})"><g transform="rotate(${table.rotation})"><rect x="${-body.width / 2}" y="${-body.height / 2}" width="${body.width}" height="${body.height}" rx="${table.shape === "round" || table.shape === "oval" ? Math.min(body.width, body.height) / 2 : 3}" fill="white" stroke="#166534" stroke-width="2"/></g><text text-anchor="middle" font-size="13" fill="#17251d">${escaped(table.label)}</text><text text-anchor="middle" y="18" font-size="11">${result.assignments.filter(a => a.tableId === table.tableId).length} / ${table.capacity} seats</text></g>`;
  }).join("");
  const floor = (result.floorFeatures ?? []).map(area => {
    const w = (area.widthMeters ?? area.width * 4.5 / 60) * scale, h = (area.depthMeters ?? area.height * 3.4 / 60) * scale;
    return `<g transform="translate(${area.x * 9.6 + w / 2} ${area.y * 6.2 + h / 2}) rotate(${area.rotation})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" fill="#e2e8f0" stroke="#475569"/><text text-anchor="middle" font-size="11">${escaped(area.label)}</text></g>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 620" role="img" aria-label="Seating floor plan"><rect width="960" height="620" fill="white"/><rect x="${(960 - width) / 2}" y="${(620 - height) / 2}" width="${width}" height="${height}" fill="#fafaf9" stroke="#444"/>${floor}${tables}<text x="20" y="607" font-size="11">${room ? `${room.width} × ${room.length} metres` : "Room dimensions not confirmed"} · Verify access and clearance with venue</text></svg>`;
}
