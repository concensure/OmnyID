import type { DecisionReviewSource } from "@/lib/weddingDecisionAiReview";
import type { DecisionCoverageSuggestion } from "@/lib/weddingDecisionSuggestions";
import { For, Show } from "solid-js";
import { WeddingDecisionCoverage } from "./WeddingDecisionCoverage";
import { categoryDecisionFollowUps } from "@/lib/weddingDecisionCoverage";
import type { WeddingPersonalOsRankedItem } from "@/lib/weddingPersonalOsProjectionState";
import { directCausalDecisionFollowUps, notApplicableDecisions } from "@/lib/decisionPlanEditState";
import { createWeddingDecisionPlanEditController, weddingCustomDecisionItem } from "@/lib/weddingDecisionPlanEditController";

export function WeddingDecisionPlanControls(props: {
  editor: ReturnType<typeof createWeddingDecisionPlanEditController>;
  items: readonly WeddingPersonalOsRankedItem[];
  reviewSources?: readonly DecisionReviewSource[];
  suggestions?: readonly DecisionCoverageSuggestion[];
}) {
  const editor = props.editor;
  return <>
    <section class="mt-3 rounded-2xl border border-pink-100 bg-white/75 p-3" aria-label="Editable wedding decision plan">
      <div class="flex flex-wrap items-center justify-between gap-2"><div><p class="text-xs font-semibold text-pink-950">Your decision plan</p><p class="mt-0.5 text-xs leading-5 text-pink-950/70">Add your own choices or restore one that did not apply before.</p></div><button type="button" class="min-h-10 rounded-full bg-pink-700 px-3 text-xs font-semibold text-white" onClick={() => editor.openEditor()}>+ Add a decision</button></div>
      <Show when={editor.notice()}>{(notice) => <div role="status" class="mt-2 flex flex-wrap items-center gap-2 rounded-xl bg-pink-50 px-3 py-2 text-xs text-pink-950"><span class="flex-1">{notice()}</span><Show when={editor.undoItem()}>{(item) => <button type="button" class="font-bold underline" onClick={() => editor.saveApplicability(item(), "restored")}>Undo</button>}</Show></div>}</Show>
      <Show when={notApplicableDecisions(editor.state()).length > 0}><div class="mt-2 space-y-1"><For each={notApplicableDecisions(editor.state())}>{(removed) => {
        const source = () => props.items.find((item) => item.id === removed.decisionId) ?? weddingCustomDecisionItem({ id: removed.decisionId, title: removed.title, choices: [], dueAt: null, note: null, parentDecisionId: null, parentDecisionTitle: null, status: "open", createdAt: removed.changedAt, changedAt: removed.changedAt });
        return <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-pink-100 bg-white px-3 py-2"><div><p class="text-xs font-semibold text-pink-950">{removed.title}</p><p class="text-[11px] text-pink-950/65">Still out of Today; saved work is retained. Restore if new plan details make it relevant.</p></div><div class="flex gap-2"><button type="button" class="text-xs font-bold text-pink-800 underline" onClick={() => editor.saveApplicability(source(), "restored")}>Restore now?</button><button type="button" class="text-xs font-bold text-pink-800 underline" onClick={() => editor.openEditor(source())}>Add follow-up</button></div></div>;
      }}</For></div></Show>
      <WeddingDecisionCoverage reviewSources={props.reviewSources} editor={editor} items={props.items} suggestions={props.suggestions} />
    </section>
    <Show when={editor.notApplicableCandidate()}>{(candidate) => {
      const affected = () => [...directCausalDecisionFollowUps(props.items, candidate().id), ...categoryDecisionFollowUps(props.items, candidate().id)];
      return <div class="fixed inset-0 z-[90] flex items-end bg-black/35 p-3 sm:items-center sm:justify-center" onClick={() => editor.setNotApplicableCandidate(null)}><section class="wedding-mobile-dialog w-full max-w-lg rounded-2xl bg-white p-4 shadow-xl" role="dialog" aria-modal="true" aria-labelledby="wedding-not-applicable-title" onClick={(event) => event.stopPropagation()}>
        <h3 id="wedding-not-applicable-title" class="text-base font-semibold text-wedding-ink">Doesn't apply to your wedding?</h3><p class="mt-1 text-sm leading-6 text-wedding-ink/70">“{candidate().title}” will leave Today and will not be brought back automatically. Use Decide later instead if you still intend to make it.</p>
        <Show when={affected().length > 0} fallback={<p class="mt-3 rounded-xl bg-wedding-slate px-3 py-2 text-xs leading-5 text-wedding-ink/75">No independent decisions will be removed. Notes, quotes, bookings and completed work stay saved.</p>}><div class="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-950"><p class="font-semibold">You also won't see these causal follow-ups:</p><ul class="mt-1 list-disc pl-4"><For each={affected()}>{(item) => <li>{item.title}</li>}</For></ul><p class="mt-2">Independent timing and coordination decisions remain.</p></div></Show>
        <div class="mt-4 grid grid-cols-2 gap-2"><button type="button" class="min-h-12 rounded-lg border border-wedding-border text-sm font-semibold text-wedding-ink" onClick={() => editor.setNotApplicableCandidate(null)}>Keep it</button><button type="button" class="min-h-12 rounded-lg bg-red-700 text-sm font-bold text-white" onClick={() => editor.saveApplicability(candidate(), "not_applicable")}>Doesn't apply</button></div>
      </section></div>;
    }}</Show>
    <Show when={editor.showEditor()}><div class="fixed inset-0 z-[90] flex items-end bg-black/35 p-3 sm:items-center sm:justify-center" onClick={() => editor.setShowEditor(false)}><section class="wedding-mobile-dialog w-full max-w-lg rounded-2xl bg-white p-4 shadow-xl" role="dialog" aria-modal="true" aria-labelledby="wedding-add-decision-title" onClick={(event) => event.stopPropagation()}>
      <h3 id="wedding-add-decision-title" class="text-base font-semibold text-wedding-ink">{editor.editorParent() ? "Add a follow-up decision" : "Add a decision"}</h3><Show when={editor.editorParent()}>{(parent) => <p class="mt-1 text-xs text-wedding-ink/70">Linked to “{parent().title}” so both partners can see why it came up.</p>}</Show>
      <label class="mt-4 block text-xs font-semibold text-wedding-ink">What do you need to decide? <span class="text-red-700">*</span><input autofocus value={editor.title()} onInput={(event) => editor.setTitle(event.currentTarget.value)} class="mt-1 min-h-12 w-full rounded-lg border border-wedding-border px-3 text-base" /></label>
      <label class="mt-3 block text-xs font-semibold text-wedding-ink">Choices <span class="font-normal text-wedding-ink/60">(optional, separate with commas)</span><input value={editor.choices()} onInput={(event) => editor.setChoices(event.currentTarget.value)} placeholder="A friend, Venue coordinator" class="mt-1 min-h-12 w-full rounded-lg border border-wedding-border px-3 text-base" /></label>
      <div class="mt-3 grid gap-3 sm:grid-cols-2"><label class="text-xs font-semibold text-wedding-ink">Due date <span class="font-normal text-wedding-ink/60">(optional)</span><input type="date" value={editor.dueAt()} onInput={(event) => editor.setDueAt(event.currentTarget.value)} class="mt-1 min-h-12 w-full rounded-lg border border-wedding-border px-3 text-base" /></label><label class="text-xs font-semibold text-wedding-ink">Note <span class="font-normal text-wedding-ink/60">(optional)</span><input value={editor.note()} onInput={(event) => editor.setNote(event.currentTarget.value)} class="mt-1 min-h-12 w-full rounded-lg border border-wedding-border px-3 text-base" /></label></div>
      <p class="mt-3 text-xs leading-5 text-wedding-ink/65">A suggested next task will still need your approval. Nothing is sent to a vendor or guest from this form.</p><div class="mt-4 grid grid-cols-2 gap-2"><button type="button" class="min-h-12 rounded-lg border border-wedding-border text-sm font-semibold text-wedding-ink" onClick={() => editor.setShowEditor(false)}>Cancel</button><button type="button" disabled={!editor.title().trim()} class="min-h-12 rounded-lg bg-wedding-primary text-sm font-bold text-wedding-page disabled:opacity-45" onClick={editor.saveDecision}>Add to plan</button></div>
    </section></div></Show>
  </>;
}
