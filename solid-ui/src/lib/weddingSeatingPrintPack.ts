import { SEATING_PRINT_THEMES, seatingPrintPaper, type SeatingPrintOptions } from "./weddingSeatingPrintOptions";
import { weddingSeatingFloorSvg } from "./weddingSeatingFloorExport";
import type { WeddingSeatingRevisionOutput } from "./weddingSeatingOutputState";
import type { WeddingSeatingOptimizationResult } from "./weddingSeatingOptimizationState";

function html(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (char) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
}

export function weddingSeatingPrintPack(
  output: WeddingSeatingRevisionOutput,
  result: WeddingSeatingOptimizationResult,
  audience: "couple" | "venue" | "caterer",
  options: SeatingPrintOptions = {},
): string {
  const rows = output.rows;
  const tables = output.venueRows;
  const row = (cells: unknown[]) => `<tr>${cells.map((cell) => `<td>${html(cell)}</td>`).join("")}</tr>`;
  const table = (headers: string[], body: string) => `<table><thead>${row(headers)}</thead><tbody>${body}</tbody></table>`;
  const context = result.venueContext;
  const dimensions = result.venuePlan?.roomDimensionsMeters ?? context?.roomDimensionsMeters;
  const floor = weddingSeatingFloorSvg(result);
  const counts = new Map<string, number>();
  for (const guest of rows) {
    const key = JSON.stringify([guest.tableLabel, guest.mealLabel, guest.ageLabel ?? "Not recorded"]);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const sections = audience === "venue" ? `<section><h2>Venue setup</h2>${floor}${table(["Table", "Shape", "Seats", "Guests"], tables.map((item) => row([item.tableLabel, item.shape, item.capacity, item.guestCount])).join(""))}</section>`
    : audience === "caterer" ? `<section><h2>Service counts</h2>${table(["Table", "Meal", "Age tier", "Count"], [...counts].map(([key, count]) => row([...JSON.parse(key), count])).join(""))}</section><section><h2>Meal directory</h2>${table(["Guest", "Table", "Chair", "Meal"], rows.map((guest) => row([guest.guestLabel, guest.tableLabel, guest.chairLabel, guest.mealLabel])).join(""))}<p>Confirm allergies and service requirements separately with the couple.</p></section>`
    : `<section><h2>Welcome — find your table</h2>${table(["Guest", "Table", "Chair"], rows.map((guest) => row([guest.guestLabel, guest.tableLabel, guest.chairLabel])).join(""))}</section><section><h2>Reception floor plan</h2>${floor}</section><section><h2>Table signs</h2><div class="cards">${tables.map((item) => `<article><h2>${html(item.tableLabel)}</h2>${rows.filter((guest) => guest.tableId === item.tableId).map((guest) => `<p>${html(guest.guestLabel)}</p>`).join("")}</article>`).join("")}</div></section><section><h2>Place / escort cards</h2><div class="cards">${rows.map((guest) => `<article><h2>${html(guest.guestLabel)}</h2><p>${html(guest.tableLabel)} · ${html(guest.chairLabel)}</p>${options.initials ? `<p>${html(options.initials.slice(0, 12))}</p>` : ""}${options.showMeals ? `<p>${html(guest.mealLabel)}</p>` : ""}</article>`).join("")}</div></section>`;
  return `<!doctype html><html lang="en-AU"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Wedding seating — ${audience}</title><style>
    @page{size:${seatingPrintPaper(options)};margin:15mm}*{box-sizing:border-box}body{font:16px system-ui;color:#17251d;max-width:1000px;margin:24px auto;padding:16px}h1,h2{font-family:Georgia,serif;color:${SEATING_PRINT_THEMES[options.theme ?? "sage"]}}table{border-collapse:collapse;width:100%;font-size:14px}td{border-bottom:1px solid #ccc;padding:9px;text-align:left}thead{font-weight:bold;display:table-header-group}svg{width:100%;max-height:70vh}.cards{display:grid;grid-template-columns:repeat(2,1fr)}article{border:1px dashed #999;padding:20px;break-inside:avoid;min-height:100px}footer{font-size:11px;overflow-wrap:anywhere}section{margin-top:32px}@media print{section{break-before:page}h1+section{break-before:auto}.instructions{display:none}body{margin:0;padding:0}svg{max-height:none}}@media(max-width:500px){.cards{grid-template-columns:1fr}td{padding:5px}}
    </style><body><h1>Wedding seating — ${html(audience)}</h1><p>${html(context?.eventName || "Reception")} · ${html(context?.locationName || "Location to confirm")}${dimensions ? ` · ${dimensions.width} m × ${dimensions.length} m` : ""}</p><p class="instructions">Print this file or choose Save as PDF. Use your printer's paper-size setting for larger boards. This is a saved snapshot; regenerate after seating changes.</p><p>${rows.length} seated guests · ${output.unresolvedChairCount} unresolved chairs · ${output.outstandingChangeCount} changes to review</p>${sections}<footer>Generated ${html(output.generatedAt)}. Saved revision: ${html(output.sourceFingerprint)}. Layout is a planning diagram; confirm setup measurements with the venue. Private relationship rules are excluded.</footer></body></html>`;
}
