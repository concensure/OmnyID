import { createSignal, For, Show } from "solid-js";
import { WeddingSeatingCanvasIcon, type WeddingSeatingCanvasIconId } from "@/components/WeddingSeatingCanvasIcon";

type PaletteItem = { label: string; action: () => void; icon?: WeddingSeatingCanvasIconId; secondary?: boolean };

export function WeddingSeatingCanvasPalette(props: {
  id: string;
  label: string;
  trigger: string;
  open: boolean;
  onToggle: () => void;
  onOpen: () => void;
  onClose: () => void;
  suggestedItems?: readonly PaletteItem[];
  items: readonly PaletteItem[];
}) {
  const [showAll, setShowAll] = createSignal(false);
  const visibleItems = () => showAll() || !props.suggestedItems?.length ? props.items : props.suggestedItems;
  return <div class="relative">
    <button type="button" aria-expanded={props.open} aria-controls={props.id} class="min-h-10 rounded-lg border border-wedding-border bg-white px-3 text-xs font-semibold" onClick={props.onToggle}>{props.trigger}</button>
    <Show when={props.open}><div id={props.id} class="absolute right-0 z-50 mt-1 grid w-72 gap-1 rounded-xl border border-wedding-border bg-white p-2 shadow-lg" role="group" aria-label={props.label}>
      <Show when={props.suggestedItems?.length && !showAll()}><p class="px-2 pt-1 text-[10px] font-bold uppercase tracking-wide text-wedding-ink/55">Suggested first</p></Show>
      <For each={visibleItems()}>{(item) => <button type="button" class={`flex min-h-11 items-center gap-2 rounded-lg px-3 text-left text-xs font-semibold hover:bg-wedding-page ${item.secondary ? "border border-dashed border-wedding-primary/40" : ""}`} onClick={item.action}>
        <Show when={item.icon}>{(icon) => <WeddingSeatingCanvasIcon id={icon()} class="h-6 w-6 text-wedding-primary" />}</Show>{item.label}
      </button>}</For>
      <Show when={props.suggestedItems?.length && !showAll()}><button type="button" class="min-h-10 rounded-lg border border-dashed border-wedding-primary/40 px-3 text-left text-xs font-semibold text-wedding-primary" onClick={() => setShowAll(true)}>Browse all room items</button></Show>
      <Show when={showAll() && props.suggestedItems?.length}><button type="button" class="min-h-10 rounded-lg px-3 text-left text-xs font-semibold text-wedding-primary" onClick={() => setShowAll(false)}>Show suggested items</button></Show>
    </div></Show>
  </div>;
}
