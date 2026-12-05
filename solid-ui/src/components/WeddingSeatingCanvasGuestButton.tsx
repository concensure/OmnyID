import { Show } from "solid-js";
import type { WeddingSeatingPersonNode } from "@/lib/weddingSeatingOptimizationState";

export function WeddingSeatingCanvasGuestButton(props: {
  person: WeddingSeatingPersonNode;
  compact?: boolean;
  unresolved?: boolean;
  selected: boolean;
  onStartDrag: (event: DragEvent, person: WeddingSeatingPersonNode) => void;
  onEndDrag: () => void;
  onHover: (personId: string | null) => void;
  onToggle: (personId: string) => void;
}) {
  return <button
    type="button"
    draggable={true}
    aria-label={`${props.person.label}${props.unresolved ? ", chair not assigned" : ""}. Drag to a table or chair, or select for tap placement.`}
    aria-pressed={props.selected}
    onPointerDown={(event) => event.stopPropagation()}
    onDragStart={(event) => props.onStartDrag(event, props.person)}
    onDragEnd={props.onEndDrag}
    onMouseEnter={() => props.onHover(props.person.id)}
    onMouseLeave={() => props.onHover(null)}
    onFocus={() => props.onHover(props.person.id)}
    onBlur={() => props.onHover(null)}
    onClick={(event) => { event.stopPropagation(); props.onToggle(props.person.id); }}
    class={`${props.compact ? "max-w-32 px-2 py-1 text-[11px] shadow-sm" : "min-h-10 w-full px-3 py-2 text-left text-xs"} cursor-grab break-words rounded-lg border font-semibold active:cursor-grabbing ${props.selected ? "border-wedding-primary bg-wedding-primary text-white" : props.unresolved ? "border-amber-400 bg-amber-50 text-amber-950" : "border-wedding-border bg-white text-wedding-ink"}`}
  >{props.person.label}<Show when={props.unresolved}><span class="block text-[9px] font-medium">Chair not assigned</span></Show></button>;
}
