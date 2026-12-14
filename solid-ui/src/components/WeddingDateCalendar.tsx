import { createEffect, createMemo, createSignal, createUniqueId, For, Show } from "solid-js";
import { popularityBands, weddingDatePopularity } from "@/lib/weddingDatePopularity";

const key = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
export function WeddingDateCalendar(props: { value: string; onChange: (date: string) => void; min?: string; id?: string; label?: string }) {
  const id = props.id ?? createUniqueId();
  const [open, setOpen] = createSignal(false);
  const [month, setMonth] = createSignal(new Date());
  createEffect(() => { if (weddingDatePopularity(props.value)) setMonth(new Date(`${props.value}T12:00:00`)); });
  const days = createMemo(() => {
    const date = month(); const year = date.getFullYear(); const m = date.getMonth();
    return [...Array((new Date(year, m, 1).getDay() + 6) % 7).fill(null), ...Array.from({ length: new Date(year, m + 1, 0).getDate() }, (_, i) => key(new Date(year, m, i + 1)))];
  });
  const selected = () => weddingDatePopularity(props.value);
  const move = (n: number) => setMonth(new Date(month().getFullYear(), month().getMonth() + n, 1));
  return <div class="min-w-0 w-full text-sm font-normal">
    <label for={id} class="block text-xs font-semibold">{props.label ?? "Wedding date"}</label>
    <input id={id} type="date" min={props.min} value={props.value} onInput={e => props.onChange(e.currentTarget.value)} class="mt-1 min-h-11 w-full min-w-0 rounded-lg border border-wedding-border bg-white px-3 text-base text-wedding-ink" />
    <button type="button" aria-expanded={open()} class="mt-2 min-h-11 text-xs font-semibold text-wedding-primary underline underline-offset-4" onClick={() => setOpen(!open())}>{open() ? "Hide date inspiration" : "Explore date popularity"}</button>
    <Show when={open()}><section aria-label="Wedding date popularity calendar" class="mt-2 max-w-md rounded-2xl border border-wedding-border bg-white p-3 text-wedding-ink">
      <div class="flex items-center justify-between gap-1"><button type="button" aria-label="Previous month" class="min-h-11 min-w-11 rounded-lg border" onClick={() => move(-1)}>‹</button><label class="min-w-0 text-xs font-semibold">Month<input aria-label="Calendar month" type="month" class="block min-h-11 min-w-0 w-full bg-white text-sm" value={key(month()).slice(0, 7)} onInput={e => { if (/^\d{4}-\d{2}$/.test(e.currentTarget.value)) setMonth(new Date(`${e.currentTarget.value}-01T12:00:00`)); }} /></label><button type="button" aria-label="Next month" class="min-h-11 min-w-11 rounded-lg border" onClick={() => move(1)}>›</button></div>
      <div class="mt-3 grid grid-cols-7 gap-1 text-center"><For each={["M", "T", "W", "T", "F", "S", "S"]}>{day => <span aria-hidden="true" class="py-1 text-xs">{day}</span>}</For><For each={days()}>{date => <Show when={date} fallback={<span />} >{value => {
        const info = () => weddingDatePopularity(value())!;
        return <button type="button" disabled={Boolean(props.min && value() < props.min)} aria-pressed={props.value === value()} aria-label={`${value()}, ${info().band.label}${info().fallback ? ", last matching weekday used" : ""}`} title={`${info().count.toLocaleString()} marriages on ${info().date}`} class="min-h-11 rounded-lg text-sm font-semibold outline-offset-2 disabled:opacity-35 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-800" style={{ "background-color": info().band.color, color: info().band.ink, "box-shadow": props.value === value() ? "inset 0 0 0 3px #0f766e" : "none" }} onClick={() => props.onChange(value())}>{Number(value().slice(-2))}</button>;
      }}</Show>}</For></div>
      <Show when={selected()}>{info => <p role="status" class="mt-3 text-xs leading-5">{info().band.label}. Based on {info().count.toLocaleString()} marriages on {info().date}{info().fallback ? " (last matching weekday fallback)" : ""}.</p>}</Show>
      <details class="mt-3 text-xs leading-5"><summary class="min-h-11 cursor-pointer py-3 font-semibold">ⓘ What do these colours mean?</summary><p>Australian 2025 marriage counts, ranked by percentile. Future years match the month and weekday occurrence: 22 November 2025 was the fourth Saturday. If a fifth weekday has no match, we use the last matching weekday. These are historical patterns, not availability or price forecasts; holidays can move. Bands highlight the tails without assuming a bell-shaped distribution.</p><ul class="mt-2 space-y-1"><For each={popularityBands}>{band => <li class="flex items-center gap-2"><span aria-hidden="true" class="h-3 w-3 rounded-full" style={{ "background-color": band.color }} />{band.label}</li>}</For></ul></details>
    </section></Show>
  </div>;
}
