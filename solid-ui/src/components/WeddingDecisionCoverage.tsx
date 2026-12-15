import { WeddingDecisionAiReview } from "./WeddingDecisionAiReview";
import type { DecisionReviewSource } from "@/lib/weddingDecisionAiReview";
import type { DecisionCoverageSuggestion } from "@/lib/weddingDecisionSuggestions";
import { createMemo, createSignal, For, Show } from "solid-js";
import { coverageCategories, categoryMatches } from "@/lib/weddingDecisionCoverage";
import { decisionTopics, decisionTopicGroups, topicMatches } from "@/lib/weddingDecisionTopics";
import { notApplicableDecisionIds } from "@/lib/decisionPlanEditState";
import { createWeddingDecisionPlanEditController, weddingCustomDecisionItem } from "@/lib/weddingDecisionPlanEditController";
import type { WeddingPersonalOsRankedItem } from "@/lib/weddingPersonalOsProjectionState";

type CoverageRow = { id: string; title: string; terms: string; group: string; description: string; category: boolean; item?: WeddingPersonalOsRankedItem; status: string; canComplete: boolean; completionNote?: string | null };
const labels: Record<string, string> = { "not-needed": "Not needed", review: "To review", included: "Included", sorted: "Already sorted" };
const button = "min-h-11 rounded-lg border px-3 text-xs font-semibold";

export function WeddingDecisionCoverage(props: { editor: ReturnType<typeof createWeddingDecisionPlanEditController>; items: readonly WeddingPersonalOsRankedItem[]; suggestions?: readonly DecisionCoverageSuggestion[]; reviewSources?: readonly DecisionReviewSource[] }) {
  const [aiSuggestions,setAiSuggestions]=createSignal<DecisionCoverageSuggestion[]>([]);
  let coverageElement: HTMLDetailsElement | undefined;
  const [reviewed, setReviewed] = createSignal<DecisionCoverageSuggestion | null>(null);
  const [query, setQuery] = createSignal("");
  const [filter, setFilter] = createSignal("all");
  const [group, setGroup] = createSignal("all");
  const [sorting, setSorting] = createSignal<string | null>(null);
  const [completionNote, setCompletionNote] = createSignal("");
  const excluded = createMemo(() => notApplicableDecisionIds(props.editor.state(), props.items));
  const rows = createMemo<CoverageRow[]>(() => {
    const customs = props.editor.state().customDecisions;
    const items = [...props.items, ...customs.filter(custom => !props.items.some(item => item.id === custom.id)).map(weddingCustomDecisionItem)];
    const status = (id: string, matches: readonly WeddingPersonalOsRankedItem[]) => excluded().has(id) ? "not-needed" : matches.length && matches.every(item => customs.find(custom => custom.id === item.id)?.status === "completed") ? "sorted" : matches.length ? "included" : "review";
    const categories: CoverageRow[] = coverageCategories.map(category => {
      const matches = items.filter(item => categoryMatches(item, category.categoryId));
      return { id: category.id, title: category.title, terms: category.terms.join(" "), item: matches[0], category: true, group: "Vendors", canComplete: matches.length === 1 && matches[0].id === category.id && customs.some(custom => custom.id === category.id), completionNote: customs.find(custom => custom.id === category.id)?.completionNote,
        description: "This changes only this vendor category. Other styling, songs, bookings and recorded commitments remain. Review existing commitments before changing plans.", status: status(category.id, matches) };
    });
    const topics: CoverageRow[] = decisionTopics.map(topic => {
      const matches = items.filter(item => topicMatches(item, topic.id));
      const custom = customs.find(custom => custom.id === topic.id);
      return { ...topic, terms: topic.terms.join(" "), description: topic.prompt, category: false, item: matches[0], status: status(topic.id, matches),
        canComplete: !matches.some(item => !customs.some(custom => custom.id === item.id)), completionNote: custom?.completionNote };
    });
    const decisions: CoverageRow[] = items.filter(item => !item.id.startsWith("coverage-category:") && !topics.some(topic => topicMatches(item, topic.id))).map(item => {
      const custom = customs.find(custom => custom.id === item.id);
      return { id: item.id, title: item.title, terms: item.explanation ?? "", item, category: false, group: "Your decisions", description: item.explanation || "Your recorded answers, notes and bookings are retained.", status: status(item.id, [item]), canComplete: Boolean(custom), completionNote: custom?.completionNote };
    });
    const historic: CoverageRow[] = props.editor.state().applicability.filter(item => item.state === "not_applicable" && ![...categories, ...topics, ...decisions].some(row => row.id === item.decisionId)).map(item => ({ id: item.decisionId, title: item.title, terms: "", category: false, group: "Your decisions", description: "Saved work is retained.", status: "not-needed", canComplete: false }));
    return [...topics, ...categories, ...decisions, ...historic];
  });
  const suggestions = () => [...(props.suggestions ?? []),...aiSuggestions()].filter(suggestion => rows().some(row => row.id === suggestion.topicId && row.status === "review"));
  const visible = () => rows().filter(row => (group() === "all" || row.group === group()) && (filter() === "all" || row.status === filter()) && `${row.title} ${row.terms}`.toLowerCase().includes(query().trim().toLowerCase()));
  const asItem = (row: CoverageRow) => row.category || row.id.startsWith("coverage-topic:") || !row.item ? weddingCustomDecisionItem({ id: row.id, title: row.title, choices: [], dueAt: null, note: null, parentDecisionId: null, parentDecisionTitle: null, status: "open", createdAt: new Date().toISOString(), changedAt: new Date().toISOString() }) : row.item;
  return <details ref={coverageElement} class="mt-3 rounded-xl border border-pink-100 bg-white p-3">
    <summary class="min-h-11 cursor-pointer py-3 text-sm font-semibold text-pink-950">All decisions & categories <span class="float-right text-[10px] font-normal uppercase">Experimental</span></summary>
    <p class="text-xs leading-5 text-slate-600">Review one area at a time. Topics are optional prompts until you include them; “Not needed” can be reversed. This is not a promise that every possible decision is listed.</p>
    <WeddingDecisionAiReview sources={props.reviewSources ?? []} onResult={setAiSuggestions}/>
    <Show when={suggestions().length > 0}><details class="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
      <summary class="min-h-11 cursor-pointer text-sm font-semibold">Suggested checks from your plan ({suggestions().length})</summary>
      <p class="mb-3 text-xs leading-5 text-slate-600">These checks come from your saved intake, quote terms or selected planning excerpts and may already be handled elsewhere. Nothing is added automatically. Excluded and sorted topics stay as you left them.</p>
      <For each={suggestions()}>{suggestion => <div class="mb-2 rounded-lg bg-white p-3">
        <p class="text-sm font-semibold">{rows().find(row => row.id === suggestion.topicId)?.title}</p>
        <p class="mt-1 text-xs leading-5 text-slate-600">{suggestion.reason}</p>
        <p class="mt-1 break-words text-xs text-slate-500">Source: {suggestion.sourceLabel}{suggestion.observedAt ? ` · ${new Date(suggestion.observedAt).toLocaleDateString("en-AU")}` : ""}</p>
        <button type="button" class={`${button} mt-2`} onClick={event => { event.currentTarget.closest("details")?.removeAttribute("open"); setReviewed(suggestion); setGroup("all"); setFilter("all"); setQuery(rows().find(row => row.id === suggestion.topicId)?.title ?? ""); queueMicrotask(() => coverageElement?.querySelector<HTMLElement>(`[data-coverage-id="${suggestion.topicId}"] summary`)?.focus()); }}>Review this topic</button>
      </div>}</For>
    </details></Show>
    <div class="mt-3 grid gap-2 sm:grid-cols-3">
      <label class="text-xs font-semibold">Find a topic<input type="search" value={query()} placeholder="Flowers, songs, transport…" onInput={e => setQuery(e.currentTarget.value)} class="mt-1 min-h-11 w-full rounded-lg border px-3 text-base" /></label>
      <label class="text-xs font-semibold">Planning area<select aria-label="Planning area" value={group()} onChange={e => setGroup(e.currentTarget.value)} class="mt-1 min-h-11 w-full rounded-lg border bg-white px-3"><option value="all">All areas</option><For each={[...decisionTopicGroups, "Vendors", "Your decisions"]}>{name => <option value={name}>{name}</option>}</For></select></label>
      <label class="text-xs font-semibold">Show<select aria-label="Show" value={filter()} onChange={e => setFilter(e.currentTarget.value)} class="mt-1 min-h-11 w-full rounded-lg border bg-white px-3"><option value="all">All known topics</option><option value="included">Included</option><option value="review">To review</option><option value="sorted">Already sorted</option><option value="not-needed">Not needed</option></select></label>
    </div>
    <p role="status" class="my-3 text-xs text-slate-600">{visible().length} matching topics · {rows().filter(row => row.status === "review").length} known topics await your preference, not necessarily action</p>
    <div class="max-h-[60vh] space-y-2 overflow-y-auto"><For each={visible()}>{row => <details class="rounded-xl border border-slate-100 p-3" data-coverage-id={row.id} open={reviewed()?.topicId === row.id}>
      <summary class="min-h-11 cursor-pointer text-sm font-semibold">{row.title}<span class="mt-1 block text-xs font-normal text-slate-500">{row.group} · {labels[row.status]}</span></summary>
      <p class="my-2 text-xs leading-5 text-slate-600">{row.description}</p>
      <Show when={reviewed()?.topicId === row.id}><p class="mb-3 break-words rounded-lg bg-amber-50 p-3 text-xs leading-5">Suggested from {reviewed()?.sourceLabel}. {reviewed()?.reason} This may already be handled elsewhere.</p></Show>
      <Show when={row.completionNote}><p class="mb-3 whitespace-pre-wrap rounded-lg bg-emerald-50 p-3 text-xs leading-5 text-emerald-950">Previous completion note: {row.completionNote}</p></Show>
      <Show when={sorting() === row.id} fallback={<div class="flex flex-wrap gap-2">
        <Show when={row.status === "review" || row.status === "not-needed"}><button type="button" class={`${button} bg-pink-800 text-white`} onClick={() => props.editor.includeCoverageTopic(row.id, row.title, reviewed()?.topicId === row.id ? `Reviewed suggestion from ${reviewed()!.sourceLabel} (${reviewed()!.sourceId}). ${reviewed()!.reason}` : undefined)}>{row.status === "not-needed" ? "Add back to our plan" : "Include in our plan"}</button></Show>
        <Show when={row.status === "sorted" && row.canComplete}><button type="button" class={`${button} bg-pink-800 text-white`} onClick={() => props.editor.setCoverageCompletion(row.id, false)}>Reopen decision</button></Show>
        <Show when={row.canComplete && row.status !== "sorted" && row.status !== "not-needed"}><button type="button" class={button} onClick={() => { setCompletionNote(row.completionNote ?? ""); setSorting(row.id); }}>Already sorted</button></Show>
        <Show when={row.status !== "not-needed" && row.status !== "sorted"}><button type="button" class={button} onClick={() => props.editor.setNotApplicableCandidate(asItem(row))}>Not needed</button></Show>
        <button type="button" class={button} onClick={() => props.editor.openEditor(asItem(row))}>Add a related decision</button>
      </div>}>
        <form class="space-y-3 rounded-xl bg-pink-50 p-3" onSubmit={event => { event.preventDefault(); props.editor.setCoverageCompletion(row.id, true, completionNote()); setSorting(null); }}>
          <label class="block text-xs font-semibold">What has been sorted?<textarea required maxLength={2000} value={completionNote()} onInput={event => setCompletionNote(event.currentTarget.value)} class="mt-1 min-h-24 w-full rounded-lg border p-3 text-base" placeholder="Our entrance song is chosen; Alex will cue it. Confirmed with the venue on 15 December." /></label>
          <p class="text-xs leading-5 text-slate-600">Record the outcome and any confirmation you rely on. This is your note, not verification of a booking, payment or legal requirement. Reopening keeps it.</p>
          <div class="flex flex-wrap gap-2"><button type="submit" disabled={!completionNote().trim()} class={`${button} bg-pink-800 text-white disabled:opacity-40`}>Save as sorted</button><button type="button" class={button} onClick={() => setSorting(null)}>Cancel</button></div>
        </form>
      </Show>
    </details>}</For></div>
    <Show when={!visible().length}><p class="my-3 text-xs">Nothing matched these filters. A custom decision becomes part of your saved plan.</p><button type="button" class={`${button} bg-pink-800 text-white`} onClick={() => { props.editor.openEditor(); props.editor.setTitle(query()); }}>Create this decision</button></Show>
  </details>;
}
