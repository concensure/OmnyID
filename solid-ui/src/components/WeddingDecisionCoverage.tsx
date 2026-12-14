import { createMemo, createSignal, For, Show } from "solid-js";
import { coverageCategories, categoryMatches } from "@/lib/weddingDecisionCoverage";
import { notApplicableDecisionIds } from "@/lib/decisionPlanEditState";
import { createWeddingDecisionPlanEditController, weddingCustomDecisionItem } from "@/lib/weddingDecisionPlanEditController";
import type { WeddingPersonalOsRankedItem } from "@/lib/weddingPersonalOsProjectionState";

export function WeddingDecisionCoverage(props: { editor: ReturnType<typeof createWeddingDecisionPlanEditController>; items: readonly WeddingPersonalOsRankedItem[] }) {
  const [query, setQuery] = createSignal("");
  const [filter, setFilter] = createSignal("all");
  const excluded = createMemo(() => notApplicableDecisionIds(props.editor.state(), props.items));
  const rows = createMemo(() => {
    const categories = coverageCategories.map(category => {
      const matches = props.items.filter(item => categoryMatches(item, category.categoryId));
      return { id: category.id, title: category.title, terms: category.terms.join(" "), item: matches[0], category: true,
        status: excluded().has(category.id) ? "not-needed" : matches.length ? "included" : "review" };
    });
    const decisions = props.items.map(item => ({ id: item.id, title: item.title, terms: item.explanation ?? "", item, category: false, status: excluded().has(item.id) ? "not-needed" : "included" }));
    const historic = props.editor.state().applicability.filter(item => item.state === "not_applicable" && ![...categories, ...decisions].some(row => row.id === item.decisionId)).map(item => ({ id: item.decisionId, title: item.title, terms: "", item: undefined, category: false, status: "not-needed" }));
    return [...categories, ...decisions.filter(item => !item.id.startsWith("coverage-category:")), ...historic];
  });
  const visible = () => rows().filter(row => (filter() === "all" || row.status === filter()) && `${row.title} ${row.terms}`.toLowerCase().includes(query().trim().toLowerCase()));
  const asItem = (row: ReturnType<typeof rows>[number]) => row.category || !row.item ? weddingCustomDecisionItem({ id: row.id, title: row.title, choices: [], dueAt: null, note: null, parentDecisionId: null, parentDecisionTitle: null, status: "open", createdAt: new Date().toISOString(), changedAt: new Date().toISOString() }) : row.item;
  return <details class="mt-3 rounded-xl border border-pink-100 bg-white p-3">
    <summary class="min-h-11 cursor-pointer py-3 text-sm font-semibold text-pink-950">All decisions & categories <span class="float-right text-[10px] font-normal uppercase">Experimental</span></summary>
    <p class="text-xs leading-5 text-slate-600">Browse known planning areas and your current cards. “Not needed” keeps saved work and can be reversed. This is a coverage review, not a promise that every possible decision is listed.</p>
    <div class="mt-3 grid gap-2 sm:grid-cols-2"><label class="text-xs font-semibold">Find a topic<input type="search" value={query()} placeholder="Flowers, songs, transport…" onInput={e => setQuery(e.currentTarget.value)} class="mt-1 min-h-11 w-full rounded-lg border px-3 text-base" /></label><label class="text-xs font-semibold">Show<select value={filter()} onChange={e => setFilter(e.currentTarget.value)} class="mt-1 min-h-11 w-full rounded-lg border bg-white px-3"><option value="all">All known topics</option><option value="included">Included</option><option value="review">To review</option><option value="not-needed">Not needed</option></select></label></div>
    <p role="status" class="my-3 text-xs text-slate-600">{visible().length} matching topics · {rows().filter(row => row.category && row.status === "review").length} categories to review</p>
    <div class="max-h-[60vh] space-y-2 overflow-y-auto"><For each={visible()}>{row => <details class="rounded-xl border border-slate-100 p-3"><summary class="min-h-11 cursor-pointer text-sm font-semibold">{row.title}<span class="mt-1 block text-xs font-normal text-slate-500">{row.category ? "Category" : "Decision"} · {row.status === "not-needed" ? "Not needed" : row.status === "review" ? "To review" : "Included"}</span></summary><p class="my-2 text-xs leading-5 text-slate-600">{row.category ? "This changes only this vendor category. Other styling, songs, bookings and recorded commitments remain. Review existing commitments before changing plans." : "Your recorded answers, notes and bookings are retained."}</p><div class="flex flex-wrap gap-2"><Show when={row.status !== "included"}><button type="button" class="min-h-11 rounded-lg bg-pink-800 px-3 text-xs font-semibold text-white" onClick={() => props.editor.includeCoverageTopic(row.id, row.title)}>{row.status === "not-needed" ? "Add back to our plan" : "Include in our plan"}</button></Show><Show when={row.status !== "not-needed"}><button type="button" class="min-h-11 rounded-lg border px-3 text-xs font-semibold" onClick={() => props.editor.setNotApplicableCandidate(asItem(row))}>Not needed</button></Show><button type="button" class="min-h-11 rounded-lg border px-3 text-xs font-semibold" onClick={() => props.editor.openEditor(asItem(row))}>Add a related decision</button></div></details>}</For></div>
    <Show when={!visible().length}><p class="my-3 text-xs">Nothing matched. A custom decision becomes part of your saved plan.</p><button type="button" class="min-h-11 rounded-lg bg-pink-800 px-3 text-xs font-semibold text-white" onClick={() => { props.editor.openEditor(); props.editor.setTitle(query()); }}>Create this decision</button></Show>
  </details>;
}
