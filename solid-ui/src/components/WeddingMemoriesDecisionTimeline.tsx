import { For, Show, createMemo } from "solid-js";
import type { WeddingResponseWorkspaceViewState } from "@/lib/weddingResponseWorkspaceViewState";
import { buildWeddingMemoriesDecisionTimeline } from "@/lib/weddingMemoriesDecisionTimelineState";

const DOT_CLASS: Record<string, string> = {
  engagement: "bg-rose-500 ring-rose-100",
  wedding: "bg-violet-600 ring-violet-100",
  venue: "bg-amber-500 ring-amber-100",
  guest: "bg-emerald-600 ring-emerald-100",
  decision: "bg-sky-600 ring-sky-100",
};

export function WeddingMemoriesDecisionTimeline(props: { state: WeddingResponseWorkspaceViewState }) {
  const items = createMemo(() => buildWeddingMemoriesDecisionTimeline({
    contextCards: props.state.contextCards,
    decisionRecords: props.state.decisionRecordCards,
    approvedFinalCount: props.state.guestTracking.approvedFinalCount,
  }));

  return <section class="relative overflow-hidden rounded-[28px] border border-violet-100 bg-gradient-to-br from-white via-rose-50/60 to-violet-50/70 p-4 shadow-card phone:rounded-none phone:border-x-0 phone:bg-transparent phone:px-0 phone:shadow-none" aria-labelledby="wedding-memories-timeline-title">
    <div aria-hidden="true" class="pointer-events-none absolute -right-8 -top-12 h-40 w-40 rounded-full bg-rose-200/35 blur-3xl" />
    <div class="relative flex flex-wrap items-start justify-between gap-3">
      <div>
        <p class="text-xs font-semibold uppercase tracking-[0.14em] text-violet-800/65">Our story, so far</p>
        <h3 id="wedding-memories-timeline-title" class="mt-1 text-lg font-semibold text-violet-950">Decisions becoming a day</h3>
        <p class="mt-1 max-w-2xl text-sm leading-6 text-violet-950/70">A living record of dates and choices you have actually saved. New milestones appear here as the plan takes shape.</p>
      </div>
      <span class="rounded-full border border-violet-100 bg-white/85 px-3 py-1 text-xs font-semibold text-violet-900">{items().length} moment{items().length === 1 ? "" : "s"}</span>
    </div>
    <Show when={items().length > 0} fallback={<div class="relative mt-4 rounded-2xl border border-dashed border-violet-200 bg-white/70 p-4 text-sm leading-6 text-violet-950/70">Your first saved date or decision will appear here as a moment in your story.</div>}>
      <ol class="relative mt-5 space-y-0 before:absolute before:bottom-4 before:left-[4.7rem] before:top-4 before:w-px before:bg-gradient-to-b before:from-rose-300 before:via-violet-300 before:to-teal-300 sm:before:left-1/2">
        <For each={items()}>{(item, index) => <li class="relative grid grid-cols-[4rem_minmax(0,1fr)] gap-4 py-3 sm:grid-cols-[minmax(0,1fr)_2rem_minmax(0,1fr)] sm:gap-5">
          <div class={`pt-2 text-right text-xs font-semibold tabular-nums text-violet-900/75 ${index() % 2 === 0 ? "sm:col-start-1" : "sm:col-start-3 sm:text-left"}`}><time datetime={item.date}>{item.dateLabel}</time></div>
          <span class={`absolute left-[4.35rem] top-5 z-10 h-3 w-3 rounded-full ring-4 ${DOT_CLASS[item.kind]} sm:left-1/2 sm:-translate-x-1/2`} aria-hidden="true" />
          <article class={`col-start-2 min-w-0 rounded-2xl border border-white/80 bg-white/85 p-3 shadow-sm backdrop-blur-sm sm:row-start-1 ${index() % 2 === 0 ? "sm:col-start-3" : "sm:col-start-1"}`}>
            <p class="text-sm font-semibold text-violet-950">{item.title}</p>
            <p class="mt-1 text-xs leading-5 text-violet-950/70">{item.detail}</p>
          </article>
        </li>}</For>
      </ol>
    </Show>
  </section>;
}
