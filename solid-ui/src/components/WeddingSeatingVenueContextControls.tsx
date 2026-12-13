import { createEffect, createSignal } from "solid-js";
import type { WeddingSeatingVenueContext } from "@/lib/weddingSeatingOptimizationState";

const ARRANGEMENTS = [
  "Banquet / seated dining", "Banquet with dance floor", "Cocktail / standing",
  "Theatre", "Classroom", "Cabaret", "Boardroom", "U-shape", "Hollow square",
  "Other setup / limit",
] as const;

const EVENTS = ["Reception", "Ceremony", "Cocktail reception", "After-party", "Welcome event", "Other"] as const;

function base(value: WeddingSeatingVenueContext | null): WeddingSeatingVenueContext {
  return value ?? {
    eventName: "Reception", locationName: "", venueName: null, vendorId: null, roomName: null,
    arrangementName: "Banquet / seated dining", arrangementCapacity: null, roomDimensionsMeters: null,
  };
}

function clean(value: string): string | null { const text = value.trim(); return text || null; }

export function WeddingSeatingVenueContextControls(props: {
  value: WeddingSeatingVenueContext | null;
  onChange: (value: WeddingSeatingVenueContext | null) => void;
}) {
  const update = (patch: Partial<WeddingSeatingVenueContext>) => props.onChange({ ...base(props.value), ...patch });
  const [unit, setUnit] = createSignal<"m" | "ft">("m");
  const dimensions = () => base(props.value).roomDimensionsMeters;
  const [draftDimensions, setDraftDimensions] = createSignal({ width: 0, length: 0 });
  createEffect(() => { if (dimensions()) setDraftDimensions(dimensions()!); });
  const setDimension = (key: "width" | "length", raw: string) => {
    const current = draftDimensions();
    const next = { ...current, [key]: Number(raw) * (unit() === "ft" ? 0.3048 : 1) };
    setDraftDimensions(next);
    update({ roomDimensionsMeters: Number.isFinite(next.width) && Number.isFinite(next.length) && next.width >= 0.5 && next.length >= 0.5 && next.width <= 500 && next.length <= 500 ? next : null });
  };
  return <section class="mb-3 rounded-xl border border-violet-200 bg-violet-50/70 p-3" aria-label="Seating event and venue">
    <div><p class="text-sm font-semibold text-violet-950">Event and room</p><p class="mt-1 text-xs leading-5 text-violet-950/75">Save where this seating plan applies. It updates the private run sheet location; it does not confirm a booking or capacity.</p></div>
    <div class="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
      <label class="text-xs font-semibold text-violet-950">Event<select value={base(props.value).eventName} onChange={(event) => update({ eventName: event.currentTarget.value })} class="mt-1 min-h-10 w-full rounded-lg border border-violet-200 bg-white px-3 text-sm"><option value="">Choose event</option>{EVENTS.map((eventName) => <option value={eventName}>{eventName}</option>)}</select></label>
      <label class="text-xs font-semibold text-violet-950">Location <span class="font-normal">(for the run sheet)</span><input value={base(props.value).locationName} onInput={(event) => update({ locationName: event.currentTarget.value })} placeholder="Venue, bar or address" class="mt-1 min-h-10 w-full rounded-lg border border-violet-200 bg-white px-3 text-sm" /></label>
      <label class="text-xs font-semibold text-violet-950">Booked venue <span class="font-normal">(optional)</span><input value={base(props.value).venueName ?? ""} onInput={(event) => update({ venueName: clean(event.currentTarget.value) })} placeholder="Venue name" class="mt-1 min-h-10 w-full rounded-lg border border-violet-200 bg-white px-3 text-sm" /></label>
      <label class="text-xs font-semibold text-violet-950">Room or space <span class="font-normal">(optional)</span><input value={base(props.value).roomName ?? ""} onInput={(event) => update({ roomName: clean(event.currentTarget.value) })} placeholder="Grand Ballroom" class="mt-1 min-h-10 w-full rounded-lg border border-violet-200 bg-white px-3 text-sm" /></label>
    </div>
    <label class="mt-2 block text-xs font-semibold">Room units<select class="ml-2 min-h-11 rounded border px-2" value={unit()} onChange={e => setUnit(e.currentTarget.value as "m" | "ft")}><option value="m">Metres</option><option value="ft">Feet</option></select></label>
    <div class="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
      <label class="text-xs font-semibold text-violet-950">Preferred arrangement<select value={base(props.value).arrangementName ?? ""} onChange={(event) => update({ arrangementName: clean(event.currentTarget.value) })} class="mt-1 min-h-10 w-full rounded-lg border border-violet-200 bg-white px-3 text-sm"><option value="">Not specified</option>{ARRANGEMENTS.map((arrangement) => <option value={arrangement}>{arrangement}</option>)}</select></label>
      <label class="text-xs font-semibold text-violet-950">Capacity <span class="font-normal">(optional)</span><input type="number" min="1" max="100000" value={base(props.value).arrangementCapacity ?? ""} onInput={(event) => { const capacity = Number(event.currentTarget.value); update({ arrangementCapacity: Number.isInteger(capacity) && capacity > 0 && capacity <= 100000 ? capacity : null }); }} placeholder="e.g. 90" class="mt-1 min-h-10 w-full rounded-lg border border-violet-200 bg-white px-3 text-sm" /></label>
      <label class="text-xs font-semibold text-violet-950">Room width {unit()} <span class="font-normal">(optional)</span><input type="number" min={unit() === "ft" ? 1.64 : 0.5} max={unit() === "ft" ? 1640 : 500} step="0.1" value={draftDimensions().width ? Number((draftDimensions().width / (unit() === "ft" ? 0.3048 : 1)).toFixed(2)) : ""} onInput={(event) => setDimension("width", event.currentTarget.value)} class="mt-1 min-h-10 w-full rounded-lg border border-violet-200 bg-white px-3 text-sm" /></label>
      <label class="text-xs font-semibold text-violet-950">Room length {unit()} <span class="font-normal">(optional)</span><input type="number" min={unit() === "ft" ? 1.64 : 0.5} max={unit() === "ft" ? 1640 : 500} step="0.1" value={draftDimensions().length ? Number((draftDimensions().length / (unit() === "ft" ? 0.3048 : 1)).toFixed(2)) : ""} onInput={(event) => setDimension("length", event.currentTarget.value)} class="mt-1 min-h-10 w-full rounded-lg border border-violet-200 bg-white px-3 text-sm" /></label>
    </div>
  </section>;
}
