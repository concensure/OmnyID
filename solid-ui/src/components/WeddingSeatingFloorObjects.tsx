import { For, Show } from "solid-js";
import type { WeddingSeatingFloorFeature } from "@/lib/weddingSeatingOptimizationState";
import { WeddingSeatingCanvasIcon, WEDDING_SEATING_FLOOR_ICON } from "@/components/WeddingSeatingCanvasIcon";
export function WeddingSeatingFloorObjects(props: {
  features: WeddingSeatingFloorFeature[];
  pixelsPerMeter?: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onMove: (event: PointerEvent, id: string) => void;
  recordEdit: () => void;
  update: (change: (current: WeddingSeatingFloorFeature[]) => WeddingSeatingFloorFeature[]) => void;
}) {
  return <For each={props.features.map((item) => item.id)}>{(floorId) => {
              const floor = () => props.features.find((item) => item.id === floorId)!;
              return <div
              data-seating-floor-id={floorId}
              role="group"
              aria-label={`${floor().label}, ${Math.round(floor().width)} by ${Math.round(floor().height)}, rotated ${floor().rotation} degrees`}
              class="absolute z-0 flex touch-none items-center justify-center rounded-xl border-2 border-dashed border-violet-400 bg-violet-100/75 text-center text-xs font-bold text-violet-950 shadow-inner"
              style={{ left: `${floor().x}%`, top: `${floor().y}%`, width: `${(floor().widthMeters ?? floor().width * 4.5 / 60) * (props.pixelsPerMeter ?? 60)}px`, height: `${(floor().depthMeters ?? floor().height * 3.4 / 60) * (props.pixelsPerMeter ?? 60)}px`, transform: `rotate(${floor().rotation}deg)` }}
              tabIndex={0} onFocus={() => props.onSelect(floor().id)}
              onPointerDown={(event) => { props.onSelect(floor().id); props.onMove(event, floor().id); }}
            >
              <span class="pointer-events-none flex items-center gap-1"><WeddingSeatingCanvasIcon id={floor().iconId ?? WEDDING_SEATING_FLOOR_ICON[floor().kind]} class="h-8 w-8 text-violet-800" /><span>{floor().label}</span></span>
              <Show when={props.selectedId === floor().id}><div class="absolute left-0 -top-28 z-30 flex w-80 flex-wrap gap-1 rounded-lg border bg-white p-1 shadow" onPointerDown={(event) => event.stopPropagation()}>
                <For each={["widthMeters", "depthMeters"] as const}>{field => <label class="text-[10px]">{field === "widthMeters" ? "Width m" : "Depth m"}<input type="number" min="0.3" max="30" step="0.1" class="ml-1 min-h-11 w-16 rounded border px-1" value={Number((floor()[field] ?? (field === "widthMeters" ? floor().width * 4.5 : floor().height * 3.4) / 60).toFixed(2))} onChange={e => { const value = e.currentTarget.valueAsNumber; if (!Number.isFinite(value) || value < 0.3 || value > 30) return; props.recordEdit(); props.update(items => items.map(item => item.id === floorId ? { ...item, [field]: value } : item)); }} /></label>}</For>
                <button type="button" aria-label={`Make ${floor().label} smaller`} disabled={floor().width <= 10 || floor().height <= 10} class="min-h-9 rounded bg-white px-2 text-[10px] disabled:opacity-40" onClick={() => { props.recordEdit(); props.update((current) => current.map((item) => item.id === floor().id ? { ...item, widthMeters: Math.max(0.3, (item.widthMeters ?? item.width * 4.5 / 60) - 0.2), depthMeters: Math.max(0.3, (item.depthMeters ?? item.height * 3.4 / 60) - 0.2), width: Math.max(8, item.width - 2), height: Math.max(8, item.height - 2) } : item)); }}>Size −</button>
                <button type="button" aria-label={`Make ${floor().label} larger`} disabled={floor().width >= 58 || floor().height >= 58} class="min-h-9 rounded bg-white px-2 text-[10px] disabled:opacity-40" onClick={() => { props.recordEdit(); props.update((current) => current.map((item) => item.id === floor().id ? { ...item, widthMeters: Math.min(30, (item.widthMeters ?? item.width * 4.5 / 60) + 0.2), depthMeters: Math.min(30, (item.depthMeters ?? item.height * 3.4 / 60) + 0.2), width: Math.min(60, item.width + 2), height: Math.min(60, item.height + 2) } : item)); }}>Size +</button>
                <button type="button" aria-label={`Rotate ${floor().label} 90 degrees`} class="min-h-9 rounded bg-white px-2 text-[10px]" onClick={() => { props.recordEdit(); props.update((current) => current.map((item) => item.id === floor().id ? { ...item, rotation: (item.rotation + 90) % 360 } : item)); }}>Rotate 90°</button>
                <button type="button" aria-label={`Remove ${floor().label}`} class="min-h-9 rounded bg-white px-2 text-[10px]" onClick={() => { props.recordEdit(); props.update((current) => current.filter((item) => item.id !== floor().id)); }}>Remove</button>
              </div></Show>
            </div>; }}</For>;
}
