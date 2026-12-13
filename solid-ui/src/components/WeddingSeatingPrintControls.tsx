import { createSignal, For } from "solid-js";
import type { WeddingSeatingRevisionOutput } from "@/lib/weddingSeatingOutputState";
import type { WeddingSeatingOptimizationResult } from "@/lib/weddingSeatingTypes";
import { weddingSeatingPrintPack } from "@/lib/weddingSeatingPrintPack";
import { weddingSeatingFloorSvg } from "@/lib/weddingSeatingFloorExport";
import { SEATING_PRINT_THEMES, type SeatingPrintOptions } from "@/lib/weddingSeatingPrintOptions";
const escapeXml = (text: string) => text.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
function download(content: Blob, name: string) { const url = URL.createObjectURL(content); const a = document.createElement("a"); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
export function WeddingSeatingPrintControls(props: { output: WeddingSeatingRevisionOutput; result: WeddingSeatingOptimizationResult; onNotice: (notice: string) => void }) {
  const [options, setOptions] = createSignal<SeatingPrintOptions>({ theme: "sage", paper: "A4", initials: "", showMeals: false });
  const [busy, setBusy] = createSignal(false);
  const boardSvg = () => {
    const rows = props.output.rows, columns = Math.min(4, Math.max(1, Math.ceil(rows.length / 45))), perColumn = Math.ceil(rows.length / columns), height = Math.max(900, perColumn * 48 + 260);
    const columnWidth = 2400 / columns, accent = SEATING_PRINT_THEMES[options().theme ?? "sage"];
    return `<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="${height}" viewBox="0 0 2400 ${height}"><rect width="2400" height="${height}" fill="white"/><text x="1200" y="110" text-anchor="middle" font-family="Georgia" font-size="70" fill="${accent}">Welcome — find your table</text><text x="1200" y="175" text-anchor="middle" font-size="32">${escapeXml(options().initials ?? "")}</text>${rows.map((row, i) => `<text x="${Math.floor(i / perColumn) * columnWidth + 30}" y="${250 + i % perColumn * 48}" font-family="sans-serif" font-size="${columns === 4 ? 23 : 30}">${escapeXml(`${row.guestLabel} — ${row.tableLabel}`.slice(0, columns === 4 ? 42 : 65))}</text>`).join("")}</svg>`;
  };
  const png = async (kind: "floor" | "board") => {
    setBusy(true);
    const svg = kind === "floor" ? weddingSeatingFloorSvg(props.result).replace('viewBox="0 0 960 620"', 'width="2400" height="1550" viewBox="0 0 960 620"') : boardSvg();
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    try {
      const image = new Image(); image.src = url; await image.decode(); const canvas = document.createElement("canvas"); canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
      const context = canvas.getContext("2d"); if (!context) throw new Error("Image export is unavailable in this browser."); context.drawImage(image, 0, 0);
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/png")); if (!blob) throw new Error("The image is too large. Use the print pack PDF instead."); download(blob, `wedding-${kind}.png`); props.onNotice("Image exported from the current saved revision.");
    } catch (error) { props.onNotice(error instanceof Error ? error.message : "Image export failed."); } finally { URL.revokeObjectURL(url); setBusy(false); }
  };
  return <details class="mb-2 w-full rounded border border-sky-200 p-3 text-xs"><summary class="min-h-11 cursor-pointer font-semibold">Print packs, signs and images</summary>
    <div class="grid gap-2 sm:grid-cols-3"><label>Theme<select class="block min-h-11 w-full rounded border p-2" value={options().theme} onChange={e => setOptions(o => ({ ...o, theme: e.currentTarget.value as SeatingPrintOptions["theme"] }))}><For each={Object.keys(SEATING_PRINT_THEMES)}>{theme => <option>{theme}</option>}</For></select></label><label>Paper size<select class="block min-h-11 w-full rounded border p-2" value={options().paper} onChange={e => setOptions(o => ({ ...o, paper: e.currentTarget.value as SeatingPrintOptions["paper"] }))}><option>A4</option><option>A3</option><option>A2</option><option value="poster">30 × 40 inch poster</option></select></label><label>Couple initials (optional)<input maxLength={12} class="block min-h-11 w-full rounded border p-2" value={options().initials} onInput={e => setOptions(o => ({ ...o, initials: e.currentTarget.value }))} /></label></div>
    <label class="flex min-h-11 items-center gap-2"><input type="checkbox" checked={options().showMeals} onChange={e => setOptions(o => ({ ...o, showMeals: e.currentTarget.checked }))} />Include meal lines on place cards</label>
    <div class="flex flex-wrap gap-2"><For each={["couple", "venue", "caterer"] as const}>{audience => <button class="min-h-11 rounded border px-3" onClick={() => { download(new Blob([weddingSeatingPrintPack(props.output, props.result, audience, options())], { type: "text/html;charset=utf-8" }), `wedding-seating-${audience}.html`); props.onNotice("Open the downloaded pack to print or save as PDF. Regenerate after saved seating changes."); }}>Print pack: {audience}</button>}</For><button class="min-h-11 rounded border px-3" disabled={busy()} onClick={() => void png("board")}>Welcome board PNG</button><button class="min-h-11 rounded border px-3" disabled={busy()} onClick={() => void png("floor")}>Floor plan PNG</button><button class="min-h-11 rounded border px-3" onClick={() => download(new Blob([weddingSeatingFloorSvg(props.result)], { type: "image/svg+xml" }), "wedding-floor-plan.svg")}>Floor plan SVG</button></div>
  </details>;
}
