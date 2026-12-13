import { createMemo, createSignal, For, Show } from "solid-js";
import type { WeddingBudgetCategoryId } from "@/lib/weddingBudgetAllocationState";
import {
  WEDDING_BUDGET_MARKET_GUIDES, loadWeddingBudgetMarketChoice, saveWeddingBudgetMarketChoice,
  toggleWeddingBudgetMarketService, weddingBudgetMarketRange, weddingBudgetMarketVerdict,
} from "@/lib/weddingBudgetMarketPriceState";

function aud(amount: number): string { return amount.toLocaleString("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: 0 }); }

export function WeddingBudgetMarketPriceCheck(props: { categoryId: WeddingBudgetCategoryId; weddingPlanId?: string | null; onUseAmount: (amount: number) => void }) {
  const guide = WEDDING_BUDGET_MARKET_GUIDES[props.categoryId];
  const saved = props.weddingPlanId ? loadWeddingBudgetMarketChoice(props.weddingPlanId, props.categoryId) : null;
  const [open, setOpen] = createSignal(false);
  const [services, setServices] = createSignal<string[]>(saved?.services ?? []);
  const [price, setPrice] = createSignal<number | null>(saved?.price ?? null);
  const range = createMemo(() => open() ? weddingBudgetMarketRange(props.categoryId, services(), price()) : null);
  const currentPrice = createMemo(() => price() ?? range()?.typical ?? 0);
  const verdict = createMemo(() => range() ? weddingBudgetMarketVerdict(range()!, currentPrice()) : null);
  function remember(nextServices = services(), nextPrice = price()) { if (props.weddingPlanId) saveWeddingBudgetMarketChoice(props.weddingPlanId, props.categoryId, { services: nextServices, price: nextPrice }); }
  function toggle(id: string) { const next = toggleWeddingBudgetMarketService(props.categoryId, services(), id); setServices(next); remember(next); }
  function choose(value: number) { setPrice(value); remember(services(), value); }
  if (!guide) return null;
  return <div class="mt-2 rounded-xl border border-wedding-border bg-white">
    <button type="button" aria-expanded={open()} class="flex min-h-11 w-full items-center justify-between gap-2 px-3 text-left text-sm font-semibold text-wedding-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wedding-primary" onClick={() => setOpen((value) => !value)}>
      Price check for selected services <span aria-hidden="true">{open() ? "−" : "+"}</span>
    </button>
    <Show when={open()}><div class="border-t border-wedding-border p-3">
      <p class="text-xs leading-5 text-wedding-ink/70">Choose the parts you expect to book. This is a public Australian planning benchmark, not a quote; use it to notice a rare low or high figure before comparing inclusions.</p>
      <fieldset class="mt-2 grid gap-2 sm:grid-cols-2"><legend class="sr-only">Services to include in this category</legend><For each={guide.services}>{(service) => <label class={`flex min-h-11 cursor-pointer items-start gap-2 rounded-lg border px-2.5 py-2 ${services().includes(service.id) ? "border-wedding-primary bg-wedding-primary/5" : "border-wedding-border"}`}>
        <input type="checkbox" class="mt-0.5 h-4 w-4 accent-wedding-primary" checked={services().includes(service.id)} onChange={() => toggle(service.id)} />
        <span class="text-xs leading-5 text-wedding-ink"><span class="block font-semibold">{service.label}</span><span class="block text-wedding-ink/60">{service.hint}</span></span>
      </label>}</For></fieldset>
      <Show when={range() && verdict()} fallback={<p class="mt-3 text-xs text-wedding-ink/70">Choose at least one service to see a planning range.</p>}>
        <div class="mt-3"><div class="flex flex-wrap items-baseline justify-between gap-2"><span class="text-lg font-semibold text-wedding-ink">{aud(currentPrice())}</span><span class="flex items-center gap-1.5 text-xs font-semibold text-wedding-ink" role="status"><span class="h-3 w-3 rounded-full" style={{ background: verdict()!.color }} />{verdict()!.label}</span></div>
          <input type="range" min={range()!.min} max={range()!.max} step="50" value={currentPrice()} aria-label="Selected-service budget" aria-valuetext={`${aud(currentPrice())}, ${verdict()!.label}`} class="mt-3 h-8 w-full cursor-ew-resize touch-pan-y accent-wedding-primary focus-visible:outline-2 focus-visible:outline-teal-800" onInput={(event) => choose(Number(event.currentTarget.value))} />
          <p class="mt-2 text-xs leading-5 text-wedding-ink/75">Typical planning total {aud(range()!.typical)}. Usual broad range {aud(range()!.low)}–{aud(range()!.high)}; the colour shows when your selection is uncommon at either end.</p>
          <p class="mt-1 text-xs leading-5 text-wedding-ink/60">{guide.sourceLabel}, checked {guide.asOf}. <a class="font-semibold text-wedding-primary underline underline-offset-2" href={guide.sourceUrl} target="_blank" rel="noopener noreferrer">View source</a>.</p>
          <button type="button" class="mt-2 min-h-11 rounded-lg border border-wedding-primary bg-white px-3 text-xs font-semibold text-wedding-primary" onClick={() => props.onUseAmount(currentPrice())}>Use {aud(currentPrice())} for this category</button>
        </div>
      </Show>
    </div></Show>
  </div>;
}
