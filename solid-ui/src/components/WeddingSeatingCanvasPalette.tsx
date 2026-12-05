import { createSignal, For, Show } from "solid-js";

type PaletteItem = { label: string; action: () => void; secondary?: boolean };

export function WeddingSeatingCanvasPalette(props: {
  id: string;
  label: string;
  trigger: string;
  open: boolean;
  onToggle: () => void;
  onOpen: () => void;
  onClose: () => void;
  items: readonly PaletteItem[];
}) {
  const [openedByHover, setOpenedByHover] = createSignal(false);
  return <div class="relative" onMouseEnter={() => { setOpenedByHover(true); props.onOpen(); }} onMouseLeave={() => { setOpenedByHover(false); props.onClose(); }}>
    <button type="button" aria-expanded={props.open} aria-controls={props.id} class="min-h-10 rounded-lg border border-wedding-border bg-white px-3 text-xs font-semibold" onClick={() => { if (openedByHover()) setOpenedByHover(false); else props.onToggle(); }}>{props.trigger}</button>
    <Show when={props.open}><div id={props.id} class="absolute right-0 z-50 mt-1 grid w-64 gap-1 rounded-xl border border-wedding-border bg-white p-2 shadow-lg" role="group" aria-label={props.label}>
      <For each={props.items}>{(item) => <button type="button" class={`min-h-10 rounded-lg px-3 text-left text-xs font-semibold hover:bg-wedding-page ${item.secondary ? "border border-dashed border-wedding-primary/40" : ""}`} onClick={item.action}>{item.label}</button>}</For>
    </div></Show>
  </div>;
}
