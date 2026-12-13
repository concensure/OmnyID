import { createSignal, For, Show } from "solid-js";
import type { WeddingSeatingCanvasTable } from "@/lib/weddingSeatingCanvasLayoutState";
import { arrangeSeatingTables, seatingMetricWarnings, seatingTableMeters, type SeatingArrangement, type SeatingRoomSize } from "@/lib/weddingSeatingMetricGeometry";

export function WeddingSeatingLayoutTools(props: { tables: WeddingSeatingCanvasTable[]; room: SeatingRoomSize | null; onChange: (tables: WeddingSeatingCanvasTable[]) => void }) {
  const [selected, setSelected] = createSignal("");
  const [unit, setUnit] = createSignal<"m" | "ft">("m");
  const table = () => props.tables.find(t => t.id === selected());
  const changeSize = (dimension: "widthMeters" | "depthMeters", value: number) => {
    const metres = value * (unit() === "ft" ? 0.3048 : 1);
    if (!Number.isFinite(metres) || metres < 0.3 || metres > 30 || table()?.layoutLocked) return;
    props.onChange(props.tables.map(t => t.id === selected() ? { ...t, [dimension]: Math.round(metres * 1000) / 1000, ...(t.shape === "round" || t.shape === "square" ? { widthMeters: metres, depthMeters: metres } : {}) } : t));
  };
  return <details class="my-2 rounded-lg border border-wedding-border bg-white p-3 text-xs">
    <summary class="min-h-11 cursor-pointer font-semibold">Room layout and furniture dimensions</summary>
    <p class="mb-2">Dimensions describe the furniture; chairs and clearance are shown separately. Confirm measurements and access with your venue.</p>
    <div class="flex flex-wrap gap-2">
      <label>Arrangement<select class="ml-2 min-h-11 rounded border p-2" value="" onChange={e => { if (e.currentTarget.value) props.onChange(arrangeSeatingTables(props.tables, e.currentTarget.value as SeatingArrangement)); e.currentTarget.value = ""; }}>
        <option value="">Choose a pattern…</option><option value="grid">Spaced grid</option><option value="head_top">Head table at front</option><option value="head_centre">Head table at centre</option><option value="ceremony">Ceremony with central aisle</option>
      </select></label>
      <label>Furniture<select aria-label="Furniture" class="ml-2 min-h-11 max-w-56 rounded border p-2" value={selected()} onChange={e => setSelected(e.currentTarget.value)}><option value="">Choose a table or row…</option><For each={props.tables}>{t => <option value={t.id}>{t.label}</option>}</For></select></label>
      <label>Units<select class="ml-2 min-h-11 rounded border p-2" value={unit()} onChange={e => setUnit(e.currentTarget.value as "m" | "ft")}><option value="m">Metres</option><option value="ft">Feet</option></select></label>
    </div>
    <Show when={table()}>{t => <div class="mt-2 flex flex-wrap items-center gap-2">
      <For each={["widthMeters", "depthMeters"] as const}>{dimension => <label>{dimension === "widthMeters" ? "Width" : "Depth"} ({unit()})<input aria-label={`${dimension === "widthMeters" ? "Width" : "Depth"} (${unit()})`} class="ml-2 min-h-11 w-24 rounded border p-2" type="number" step="0.1" min={unit() === "m" ? 0.3 : 1} max={unit() === "m" ? 30 : 98.4} disabled={t().layoutLocked} value={Number((seatingTableMeters(t())[dimension === "widthMeters" ? "width" : "depth"] / (unit() === "ft" ? 0.3048 : 1)).toFixed(2))} onChange={e => changeSize(dimension, e.currentTarget.valueAsNumber)} /></label>}</For>
      <Show when={t().layoutLocked}><span>Unlock this table to change its dimensions.</span></Show>
    </div>}</Show>
    <Show when={seatingMetricWarnings(props.tables, props.room).length}><details class="mt-2"><summary class="min-h-11 cursor-pointer text-amber-900">{seatingMetricWarnings(props.tables, props.room).length} room clearance checks</summary><ul class="list-inside list-disc"><For each={seatingMetricWarnings(props.tables, props.room)}>{warning => <li>{warning}</li>}</For></ul></details></Show>
  </details>;
}
