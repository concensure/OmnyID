import { For, Show } from "solid-js";

import { buildWeddingSeatingOptionThumbnail } from "@/lib/weddingSeatingOptionThumbnailState";
import type { WeddingSeatingOptimizationResult, WeddingSeatingTableLayout, WeddingSeatingTableNode } from "@/lib/weddingSeatingOptimizationState";

function tableBodyClass(shape: "round" | "square" | "rectangle" | "head" | "sweetheart"): string {
  if (shape === "round") return "rounded-full";
  if (shape === "square") return "rounded-sm";
  return "rounded-md";
}

export function WeddingSeatingOptionThumbnail(props: {
  label: string;
  tables: readonly WeddingSeatingTableNode[];
  result: WeddingSeatingOptimizationResult;
  fallbackTableLayout?: readonly WeddingSeatingTableLayout[] | null;
}) {
  const thumbnail = () => buildWeddingSeatingOptionThumbnail({
    tables: props.tables,
    result: props.result,
    fallbackTableLayout: props.fallbackTableLayout,
  });
  return <figure class="mt-2 overflow-hidden rounded-xl border border-sky-200 bg-white/80 p-2" aria-label={props.label}>
    <svg class="block h-auto w-full" viewBox="0 0 320 210" role="img" aria-label={`${props.label}: ${thumbnail().placedCount} placed, ${thumbnail().unplacedCount} unplaced`}>
      <rect x="1" y="1" width="318" height="208" rx="14" fill="#f8fafc" stroke="#bae6fd" />
      <For each={thumbnail().tables}>{(table) => <g>
        <title>{`${table.label}, ${table.occupants.length} of ${table.capacity} seats shown`}</title>
        <rect
          x={table.x - (table.shape === "head" ? 27 : table.shape === "rectangle" ? 23 : table.shape === "sweetheart" ? 17 : 18)}
          y={table.y - (table.shape === "head" ? 10 : table.shape === "rectangle" ? 14 : table.shape === "sweetheart" ? 8 : 18)}
          width={table.shape === "head" ? 54 : table.shape === "rectangle" ? 46 : table.shape === "sweetheart" ? 34 : 36}
          height={table.shape === "head" ? 20 : table.shape === "rectangle" ? 28 : table.shape === "sweetheart" ? 16 : 36}
          rx={table.shape === "round" ? 18 : table.shape === "square" ? 3 : 7}
          fill="#ffffff"
          stroke="#0f766e"
          stroke-width="1.5"
          class={tableBodyClass(table.shape)}
        />
        <For each={table.occupants}>{(occupant) => <g>
          <circle cx={occupant.x} cy={occupant.y} r="6.5" fill="#0f766e" stroke="#ffffff" stroke-width="1.2" />
          <text x={occupant.x} y={occupant.y + 2.3} text-anchor="middle" font-size="4.2" font-weight="700" fill="#ffffff">{occupant.initials}</text>
        </g>}</For>
      </g>}</For>
      <Show when={thumbnail().tables.length === 0}><text x="160" y="106" text-anchor="middle" font-size="11" font-weight="600" fill="#64748b">No table geometry yet</text></Show>
    </svg>
    <figcaption class="sr-only">This thumbnail is a read-only alternative preview. It does not save a seating plan.</figcaption>
  </figure>;
}
