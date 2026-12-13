import { createMemo, createSignal, For, Show } from "solid-js";

import {
  WEDDING_CELEBRANT_PRICES_AS_OF,
  WEDDING_CELEBRANT_SAMPLE_SIZE,
  WEDDING_CELEBRANT_SERVICES,
  buildWeddingCelebrantDistribution,
  buildWeddingCelebrantPriceVerdict,
  loadWeddingCelebrantPriceChoice,
  saveWeddingCelebrantPriceChoice,
  toggleWeddingCelebrantService,
  weddingCelebrantPriceGradient,
  weddingCelebrantPriceRange,
  weddingCelebrantServiceCounts,
  type WeddingCelebrantServiceId,
} from "@/lib/weddingCelebrantPriceState";

const SERVICE_COUNTS = weddingCelebrantServiceCounts();

function aud(amount: number): string {
  return amount.toLocaleString("en-AU", {
    style: "currency",
    currency: "AUD",
    maximumFractionDigits: 0,
  });
}

function shareLabel(share: number): string {
  const percent = Math.round(share * 100);
  if (percent < 1) return "Under 1%";
  return percent > 99 ? "Over 99%" : `About ${percent}%`;
}

export function WeddingCelebrantPriceCheck(props: {
  weddingPlanId?: string | null;
  onUseAmount?: (amount: number) => void;
}) {
  const saved = props.weddingPlanId ? loadWeddingCelebrantPriceChoice(props.weddingPlanId) : null;
  const [open, setOpen] = createSignal(false);
  const [services, setServices] = createSignal<WeddingCelebrantServiceId[]>(saved?.services ?? []);
  const [chosenPrice, setChosenPrice] = createSignal<number | null>(saved?.price ?? null);
  const distribution = createMemo(() => (open() ? buildWeddingCelebrantDistribution(services()) : null));
  const range = createMemo(() => {
    const current = distribution();
    return current ? weddingCelebrantPriceRange(current, chosenPrice()) : null;
  });
  const price = createMemo(() => chosenPrice() ?? range()?.median ?? 0);
  const verdict = createMemo(() => {
    const current = distribution();
    return current ? buildWeddingCelebrantPriceVerdict(current, price()) : null;
  });
  const gradient = createMemo(() => {
    const current = distribution();
    return current ? weddingCelebrantPriceGradient(current, chosenPrice()) : "";
  });
  const affordable = createMemo(() => (distribution()?.quotes ?? [])
    .filter((quote) => quote.price <= price()));

  function remember(nextServices: WeddingCelebrantServiceId[], nextPrice: number | null): void {
    if (!props.weddingPlanId) return;
    saveWeddingCelebrantPriceChoice(props.weddingPlanId, {
      services: nextServices,
      price: nextPrice,
    });
  }

  function toggle(id: WeddingCelebrantServiceId): void {
    const next = toggleWeddingCelebrantService(services(), id);
    setServices(next);
    remember(next, chosenPrice());
  }

  function choosePrice(value: number): void {
    setChosenPrice(value);
    remember(services(), value);
  }

  return (
    <div class="mt-2 rounded-xl border border-wedding-border bg-white">
      <button
        type="button"
        aria-expanded={open()}
        class="flex min-h-11 w-full items-center justify-between gap-2 px-3 text-left text-sm font-semibold text-wedding-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wedding-primary"
        onClick={() => setOpen((value) => !value)}
      >
        Celebrant price check
        <span aria-hidden="true">{open() ? "−" : "+"}</span>
      </button>
      <Show when={open()}>
        <div class="border-t border-wedding-border p-3">
          <p class="text-xs leading-5 text-wedding-ink/70">
            Tick what you want the celebrant to do, then slide to the price you hope to pay.
          </p>
          <fieldset class="mt-2 grid gap-2 sm:grid-cols-2">
            <legend class="sr-only">Celebrant services</legend>
            <For each={WEDDING_CELEBRANT_SERVICES}>
              {(service) => (
                <label class={`flex min-h-11 cursor-pointer items-start gap-2 rounded-lg border px-2.5 py-2 ${
                  services().includes(service.id)
                    ? "border-wedding-primary bg-wedding-primary/5"
                    : "border-wedding-border"
                }`}>
                  <input
                    type="checkbox"
                    class="mt-0.5 h-4 w-4 accent-wedding-primary"
                    checked={services().includes(service.id)}
                    onChange={() => toggle(service.id)}
                  />
                  <span class="min-w-0 text-xs leading-5 text-wedding-ink">
                    <span class="block font-semibold">{service.label}</span>
                    <span class="block text-wedding-ink/60">
                      {service.hint}. {SERVICE_COUNTS[service.id]} of {WEDDING_CELEBRANT_SAMPLE_SIZE} celebrants
                    </span>
                  </span>
                </label>
              )}
            </For>
          </fieldset>
          <Show
            when={distribution() && range() && verdict()}
            fallback={<p class="mt-3 text-xs text-wedding-ink/70">Tick at least one service to see prices.</p>}
          >
            <div class="mt-3">
              <div class="flex flex-wrap items-baseline justify-between gap-2">
                <span class="text-lg font-semibold text-wedding-ink">{aud(price())}</span>
                <span class="flex items-center gap-1.5 text-xs font-semibold text-wedding-ink" role="status">
                  <span class="h-3 w-3 rounded-full" style={{ background: verdict()!.color }} aria-hidden="true" />
                  {verdict()!.label}
                </span>
              </div>
              <input
                type="range"
                min={range()!.min}
                max={range()!.max}
                step="50"
                value={price()}
                aria-label="Ideal celebrant budget"
                aria-valuetext={`${aud(price())}, ${verdict()!.label}`}
                class="mt-3 h-6 w-full cursor-ew-resize touch-pan-y focus-visible:outline-2 focus-visible:outline-teal-800 appearance-none rounded-full [&::-moz-range-thumb]:h-6 [&::-moz-range-thumb]:w-6 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-wedding-ink [&::-moz-range-thumb]:bg-white [&::-webkit-slider-thumb]:h-6 [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-wedding-ink [&::-webkit-slider-thumb]:bg-white"
                style={{ background: verdict()!.color }}
                onInput={(event) => choosePrice(Number(event.currentTarget.value))}
              />
              <div class="mt-3 h-1.5 w-full rounded-full" style={{ background: gradient() }} aria-hidden="true" />
              <div class="mt-1 flex justify-between text-[11px] text-wedding-ink/60">
                <span>{aud(range()!.min)}</span>
                <span>{aud(range()!.max)}</span>
              </div>
              <p class="mt-2 text-xs leading-5 text-wedding-ink/75">
                Typically {aud(range()!.median)}, with most prices from {aud(range()!.commonLow)} to{" "}
                {aud(range()!.commonHigh)}. {shareLabel(verdict()!.shareAtOrBelow)} of the market is
                at or under {aud(price())}.
              </p>
              <p class="mt-1 text-xs leading-5 text-wedding-ink/60">
                {distribution()!.providerCount === 0
                  ? "No sampled provider publishes this exact mix, so this is an estimate added up from separate service prices."
                  : `${distribution()!.providerCount} sampled provider${distribution()!.providerCount === 1 ? " publishes" : "s publish"} this exact mix.`}
                <Show when={distribution()!.estimated && distribution()!.providerCount > 0}>
                  {" "}The sample is small, so separate service prices help fill the curve.
                </Show>
                <Show when={distribution()!.confidence === "rough"}>{" "}Treat it as a rough guide.</Show>
                {" "}Advertised Sydney prices checked {WEDDING_CELEBRANT_PRICES_AS_OF}, not quotes.
              </p>
              <Show when={distribution()!.quotes.length > 0}>
                <details class="mt-2">
                  <summary class="min-h-10 cursor-pointer py-2 text-xs font-semibold text-wedding-primary">
                    {affordable().length} of {distribution()!.quotes.length} start at or under {aud(price())}
                  </summary>
                  <ul class="space-y-1">
                    <For each={affordable()} fallback={
                      <li class="text-xs text-wedding-ink/70">
                        The lowest published price is {aud(distribution()!.quotes[0]!.price)}.
                      </li>
                    }>
                      {(quote) => (
                        <li class="flex items-baseline justify-between gap-2 text-xs leading-5 text-wedding-ink/80">
                          <a
                            class="min-w-0 break-words font-semibold text-wedding-primary underline underline-offset-2"
                            href={quote.url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {quote.name}
                          </a>
                          <span class="shrink-0">
                            {quote.kind === "coordinator" ? "coordinator only · " : ""}{aud(quote.price)}
                          </span>
                        </li>
                      )}
                    </For>
                  </ul>
                </details>
              </Show>
              <Show when={props.onUseAmount}>
                <button
                  type="button"
                  class="mt-2 min-h-11 w-full rounded-lg border border-wedding-primary bg-white px-3 text-xs font-semibold text-wedding-primary sm:w-auto"
                  onClick={() => props.onUseAmount?.(price())}
                >
                  Add {aud(price())} as a Celebrant budget line
                </button>
              </Show>
            </div>
          </Show>
        </div>
      </Show>
    </div>
  );
}
