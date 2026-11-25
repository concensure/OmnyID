// @locs-version: 1.0
import { createMemo, For, Show } from "solid-js";

import { WeddingDashboardIcon } from "@/components/WeddingDashboardIcons";
import { weddingEstimatedCostPerGuest } from "@/lib/weddingGuestBudgetImpactState";
import { buildWeddingPlanConvergenceState } from "@/lib/weddingPlanConvergenceState";
import type { WeddingResponseWorkspaceViewState } from "@/lib/weddingResponseWorkspaceViewState";
import type { WeddingWorkspaceMenuId } from "@/lib/weddingWorkspaceMenuState";

export function WeddingPlanConnectionsCard(props: {
  state: WeddingResponseWorkspaceViewState;
  onSelectMenu?: (menu: WeddingWorkspaceMenuId) => void;
}) {
  const projection = createMemo(() => buildWeddingPlanConvergenceState({
    guestTracking: props.state.guestTracking,
    seatingPlan: props.state.seatingPlan,
    budgetTracking: props.state.budgetTracking,
    ganttTimeline: props.state.ganttTimeline,
    collaboration: props.state.collaboration,
    estimatedCostPerGuest: weddingEstimatedCostPerGuest({
      budgetTracking: props.state.budgetTracking,
      guestTracking: props.state.guestTracking,
    }),
  }));
  const toneClass = (tone: "urgent" | "attention" | "ready") => tone === "urgent"
    ? "border-wedding-status-action-ink/20 bg-wedding-status-action-bg"
    : tone === "attention"
      ? "border-amber-200 bg-amber-50/80"
      : "border-emerald-200 bg-emerald-50/70";

  return (
    <article class="min-w-0 rounded-xl border border-wedding-border bg-wedding-card p-4 text-wedding-ink shadow-wedding-card sm:col-span-2 sm:p-5 lg:col-span-12" aria-labelledby="wedding-plan-connections-title">
      <div class="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div class="min-w-0">
          <p class="text-xs font-semibold uppercase tracking-[0.08em] text-wedding-primary">One connected plan</p>
          <h2 id="wedding-plan-connections-title" class="mt-1 text-lg font-bold">What changed elsewhere</h2>
          <p class="mt-1 max-w-3xl text-sm leading-6 text-wedding-ink/70">{projection().summaryLabel}</p>
        </div>
        <span class={`inline-flex w-fit shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${projection().attentionCount > 0 ? "bg-amber-100 text-amber-950" : "bg-emerald-100 text-emerald-950"}`}>
          <WeddingDashboardIcon id={projection().attentionCount > 0 ? "alert-circle" : "check-circle"} class="h-4 w-4" />
          {projection().statusLabel}
        </span>
      </div>

      <Show when={projection().items.length > 0} fallback={
        <div class="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm leading-6 text-emerald-950">
          No connected recovery action is needed from the saved plan right now.
        </div>
      }>
        <ol class="mt-4 grid gap-3 lg:grid-cols-2">
          <For each={projection().items}>{(item) => (
            <li class={`flex min-w-0 flex-col rounded-xl border p-4 ${toneClass(item.tone)}`}>
              <div class="flex items-start justify-between gap-3">
                <div class="min-w-0">
                  <p class="text-sm font-bold leading-5">{item.title}</p>
                  <p class="mt-1 text-xs leading-5 text-wedding-ink/75">{item.factLabel}</p>
                </div>
                <span class="shrink-0 rounded-md bg-white/70 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-wedding-primary">{item.domains.join(" + ")}</span>
              </div>
              <p class="mt-2 text-xs leading-5 text-wedding-ink/65">{item.consequenceLabel}</p>
              <button
                type="button"
                class="mt-3 flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border border-wedding-secondary bg-white px-3 text-left text-xs font-semibold text-wedding-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wedding-primary"
                onClick={() => props.onSelectMenu?.(item.menuId)}
              >
                {item.actionLabel}<WeddingDashboardIcon id="arrow-right" class="h-4 w-4 shrink-0" />
              </button>
            </li>
          )}</For>
        </ol>
      </Show>

      <Show when={projection().connectedFactLabels.length > 0}>
        <details class="mt-4 rounded-lg border border-wedding-border bg-wedding-page px-3 py-2">
          <summary class="min-h-9 cursor-pointer py-2 text-xs font-semibold text-wedding-secondary">How the saved views are connected</summary>
          <ul class="mt-1 list-disc space-y-1.5 pb-2 pl-5 text-xs leading-5 text-wedding-ink/70">
            <For each={projection().connectedFactLabels}>{(label) => <li>{label}</li>}</For>
          </ul>
        </details>
      </Show>
    </article>
  );
}
