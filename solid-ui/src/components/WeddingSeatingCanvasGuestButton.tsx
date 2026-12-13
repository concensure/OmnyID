import { seatingGuestAppearance, SEATING_RSVP_COLORS } from "@/lib/weddingSeatingGuestAppearance";
import { onCleanup, Show } from "solid-js";
import type { WeddingSeatingPersonNode } from "@/lib/weddingSeatingOptimizationState";

export function WeddingSeatingCanvasGuestButton(props: {
  person: WeddingSeatingPersonNode;
  people?: readonly WeddingSeatingPersonNode[];
  compact?: boolean;
  unresolved?: boolean;
  selected: boolean;
  onTouchDrag?: (event: TouchEvent, person: WeddingSeatingPersonNode, activate: () => void) => () => void;
  onStartDrag: (event: DragEvent, person: WeddingSeatingPersonNode) => void;
  onEndDrag: () => void;
  onHover: (personId: string | null) => void;
  onToggle: (personId: string) => void;
}) {
  let suppressClick = false; let stopTouch: (() => void) | undefined;
  onCleanup(() => stopTouch?.());
  const appearance = () => seatingGuestAppearance(props.person, props.people ?? [props.person]);
  return <button
    type="button"
    draggable={true}
    aria-label={`${props.person.label}${props.unresolved ? ", chair not assigned" : ""}. Drag to a table or chair, or select for tap placement.`}
    title={[appearance().label, props.person.mealPreference].filter(Boolean).join(" · ")}
    style={{ color: props.selected ? "white" : appearance().color, "border-color": appearance().color }}
    aria-pressed={props.selected}
    onPointerDown={(event) => event.stopPropagation()}
    onTouchEnd={() => { setTimeout(() => { suppressClick = false; }, 500); }}
    onTouchCancel={() => { suppressClick = false; }}
    onTouchStart={event => { event.stopPropagation(); stopTouch?.(); stopTouch = props.onTouchDrag?.(event, props.person, () => { suppressClick = true; }); }}
    onDragStart={(event) => props.onStartDrag(event, props.person)}
    onDragEnd={props.onEndDrag}
    onMouseEnter={() => props.onHover(props.person.id)}
    onMouseLeave={() => props.onHover(null)}
    onFocus={() => props.onHover(props.person.id)}
    onBlur={() => props.onHover(null)}
    onClick={(event) => { event.stopPropagation(); if (suppressClick) { suppressClick = false; return; } props.onToggle(props.person.id); }}
    class={`${props.compact ? "max-w-32 px-2 py-1 text-[11px] shadow-sm" : "min-h-10 w-full px-3 py-2 text-left text-xs"} cursor-grab break-words rounded-lg border font-semibold active:cursor-grabbing ${props.selected ? "border-wedding-primary bg-wedding-primary text-white" : props.unresolved ? "border-amber-400 bg-amber-50 text-amber-950" : "border-wedding-border bg-white text-wedding-ink"}`}
  >{props.person.label}<span class="block text-[10px] font-medium">{appearance().label}</span><span class="block text-[10px] font-medium" style={{ color: props.selected ? "white" : SEATING_RSVP_COLORS[appearance().status] }}>{props.person.mealPreference}</span><Show when={props.unresolved}><span class="block text-[9px] font-medium">Chair not assigned</span></Show></button>;
}
