// @locs-version: 1.0
import { createMemo, createSignal, For, Show } from "solid-js";

import {
  buildWeddingSeatingConstraintAction,
  type WeddingSeatingConstraintAction,
  type WeddingSeatingConstraintKind,
} from "@/lib/weddingSeatingConstraintActionState";
import type { WeddingSeatingPersonNode } from "@/lib/weddingSeatingOptimizationState";

export function WeddingSeatingConstraintEditor(props: {
  people: readonly WeddingSeatingPersonNode[];
  constraints: readonly WeddingSeatingConstraintAction[];
  saving: boolean;
  notice?: string | null;
  onPreview: (action: WeddingSeatingConstraintAction) => void;
  onSave: (action: WeddingSeatingConstraintAction) => void;
  onStatus: (action: WeddingSeatingConstraintAction, status: "active" | "retired") => void;
  onDescribePreview: (instruction: string) => void;
  onDescribeSave: (instruction: string) => void;
}) {
  const [kind, setKind] = createSignal<WeddingSeatingConstraintKind>("sit_together");
  const [strength, setStrength] = createSignal<"required" | "preferred">("required");
  const [primaryPersonId, setPrimaryPersonId] = createSignal("");
  const [relatedPersonId, setRelatedPersonId] = createSignal("");
  const [privateNote, setPrivateNote] = createSignal("");
  const [instruction, setInstruction] = createSignal("");
  const needsRelatedPerson = createMemo(() => ["keep_apart", "sit_together", "prefer_near"].includes(kind()));
  const action = createMemo(() => buildWeddingSeatingConstraintAction({
    kind: kind(),
    people: props.people,
    primaryPersonId: primaryPersonId(),
    relatedPersonId: needsRelatedPerson() ? relatedPersonId() : null,
    strength: strength(),
    privateNote: privateNote(),
  }));
  const actionReady = createMemo(() => Boolean(action()));

  return (
    <div class="mt-3 rounded-2xl border border-sky-100 bg-sky-50/70 p-3">
      <p class="text-sm font-semibold text-sky-950">Private seating rules</p>
      <p class="mt-1 text-xs leading-5 text-sky-950/65">Choose a precise rule. Required rules block an unsafe preview; preferences guide suggestions. Saving a rule never moves a guest by itself.</p>
      <div class="mt-3 grid gap-2 sm:grid-cols-2">
        <label class="text-xs font-semibold text-sky-950/75">
          Rule
          <select class="mt-1 w-full rounded-xl border border-sky-100 bg-white px-3 py-2 text-sm text-sky-950" value={kind()} onChange={(event) => setKind(event.currentTarget.value as WeddingSeatingConstraintKind)}>
            <option value="sit_together">Seat two guests together</option>
            <option value="prefer_near">Prefer two guests together</option>
            <option value="keep_apart">Keep two guests apart</option>
            <option value="near_accessible_route">Near an accessible route</option>
            <option value="away_from_speakers">Away from speakers</option>
            <option value="near_exit">Near an exit</option>
          </select>
        </label>
        <label class="text-xs font-semibold text-sky-950/75">
          Importance
          <select class="mt-1 w-full rounded-xl border border-sky-100 bg-white px-3 py-2 text-sm text-sky-950" value={strength()} onChange={(event) => setStrength(event.currentTarget.value as "required" | "preferred")}>
            <option value="required">Required</option>
            <option value="preferred">Preferred if possible</option>
          </select>
        </label>
        <label class="text-xs font-semibold text-sky-950/75">
          Guest
          <select class="mt-1 w-full rounded-xl border border-sky-100 bg-white px-3 py-2 text-sm text-sky-950" value={primaryPersonId()} onChange={(event) => setPrimaryPersonId(event.currentTarget.value)}>
            <option value="">Choose a guest</option>
            <For each={props.people}>{(person) => <option value={person.id}>{person.label}</option>}</For>
          </select>
        </label>
        <Show when={needsRelatedPerson()}>
          <label class="text-xs font-semibold text-sky-950/75">
            Other guest
            <select class="mt-1 w-full rounded-xl border border-sky-100 bg-white px-3 py-2 text-sm text-sky-950" value={relatedPersonId()} onChange={(event) => setRelatedPersonId(event.currentTarget.value)}>
              <option value="">Choose the other guest</option>
              <For each={props.people.filter((person) => person.id !== primaryPersonId())}>{(person) => <option value={person.id}>{person.label}</option>}</For>
            </select>
          </label>
        </Show>
      </div>
      <label class="mt-2 block text-xs font-semibold text-sky-950/75">
        Private note (optional)
        <input
          class="mt-1 w-full rounded-xl border border-sky-100 bg-white px-3 py-2 text-sm text-sky-950"
          maxlength="500"
          value={privateNote()}
          onInput={(event) => setPrivateNote(event.currentTarget.value)}
          placeholder="For the couple only; omitted from place cards and vendor outputs"
        />
      </label>
      <div class="mt-2 flex flex-wrap gap-2">
        <button type="button" disabled={!actionReady() || props.saving} class="rounded-full border border-sky-200 bg-white px-3 py-1.5 text-xs font-semibold text-sky-950 disabled:opacity-50" onClick={() => action() && props.onPreview(action()!)}>Preview rule</button>
        <button type="button" disabled={!actionReady() || props.saving} class="rounded-full bg-sky-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50" onClick={() => action() && props.onSave(action()!)}>{props.saving ? "Saving..." : "Save private rule"}</button>
      </div>
      <Show when={props.constraints.length > 0}>
        <div class="mt-3 space-y-2" aria-label="Saved private seating rules">
          <For each={props.constraints}>
            {(constraint) => (
              <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-100 bg-white/80 p-2">
                <div class="min-w-0">
                  <p class="text-xs font-semibold text-sky-950">{constraint.instruction}</p>
                  <p class="text-[11px] text-sky-950/75">{constraint.status === "retired" ? "Retired" : constraint.strength === "required" ? "Required" : "Preferred"}</p>
                </div>
                <button type="button" disabled={props.saving} class="rounded-full border border-sky-200 bg-white px-3 py-1 text-xs font-semibold text-sky-950 disabled:opacity-50" onClick={() => props.onStatus(constraint, constraint.status === "retired" ? "active" : "retired")}>
                  {constraint.status === "retired" ? "Restore" : "Retire"}
                </button>
              </div>
            )}
          </For>
        </div>
      </Show>
      <details class="mt-3">
        <summary class="cursor-pointer text-xs font-semibold text-sky-950/70">Describe another seating preference</summary>
        <textarea class="mt-2 min-h-[72px] w-full resize-y rounded-2xl border border-sky-100 bg-white/90 px-3 py-2 text-sm leading-6 text-sky-950" placeholder="Example: Move Uncle David away from Mum." value={instruction()} onInput={(event) => setInstruction(event.currentTarget.value)} />
        <div class="mt-2 flex flex-wrap gap-2">
          <button type="button" disabled={!instruction().trim() || props.saving} class="rounded-full border border-sky-200 bg-white px-3 py-1.5 text-xs font-semibold text-sky-950 disabled:opacity-50" onClick={() => props.onDescribePreview(instruction())}>Preview change</button>
          <button type="button" disabled={!instruction().trim() || props.saving} class="rounded-full bg-sky-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50" onClick={() => props.onDescribeSave(instruction())}>{props.saving ? "Saving..." : "Save private rule"}</button>
        </div>
      </details>
      <Show when={props.notice}>{(notice) => <p class="mt-2 text-xs leading-5 text-sky-950/65" role="status">{notice()}</p>}</Show>
    </div>
  );
}
