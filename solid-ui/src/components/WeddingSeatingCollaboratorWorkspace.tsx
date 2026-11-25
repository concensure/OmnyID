import { createMemo, createSignal, For, onMount, Show } from "solid-js";

import { WeddingSeatingCanvas } from "@/components/WeddingSeatingCanvas";
import type { AfpMessage, WeddingPartnerMembershipRole } from "@/lib/api";
import {
  weddingSeatingOptimizationResultFromAfpMessage,
  weddingSeatingOptimizationResultToAfpSendInput,
  type WeddingSeatingOptimizationResult,
  type WeddingSeatingPersonNode,
  type WeddingSeatingTableNode,
} from "@/lib/weddingSeatingOptimizationState";
import {
  fetchWeddingSeatingProjectionMessages,
  sendWeddingSeatingProjection,
  weddingSeatingProjectionExpectedRevision,
} from "@/lib/weddingSeatingProjectionApi";

export type WeddingSeatingCollaboratorClaim = {
  weddingPlanId: string;
  responseWorkspaceId: string;
  role: Extract<WeddingPartnerMembershipRole, "seating_editor" | "seating_viewer">;
};

function revision(message: AfpMessage): number {
  const value = message.metadata?.seatingRevision ?? message.metadata?.seating_revision;
  return typeof value === "number" && Number.isSafeInteger(value) ? value : 0;
}

export function WeddingSeatingCollaboratorWorkspace(props: { claim: WeddingSeatingCollaboratorClaim; onExit: () => void }) {
  const [result, setResult] = createSignal<WeddingSeatingOptimizationResult | null>(null);
  const [messages, setMessages] = createSignal<AfpMessage[]>([]);
  const [loading, setLoading] = createSignal(true);
  const [saving, setSaving] = createSignal(false);
  const [notice, setNotice] = createSignal<string | null>(null);

  const people = createMemo<WeddingSeatingPersonNode[]>(() => {
    const seen = new Set<string>();
    return (result()?.assignments ?? []).flatMap((assignment) => {
      if (seen.has(assignment.personId)) return [];
      seen.add(assignment.personId);
      return [{ id: assignment.personId, label: assignment.personLabel }];
    });
  });
  const tables = createMemo<WeddingSeatingTableNode[]>(() => {
    const layout = result()?.tableLayout ?? [];
    if (layout.length > 0) return layout.map((table) => ({ id: table.tableId, label: table.label, capacity: table.capacity }));
    const byId = new Map<string, WeddingSeatingTableNode>();
    for (const assignment of result()?.assignments ?? []) {
      const count = (result()?.assignments ?? []).filter((item) => item.tableId === assignment.tableId).length;
      byId.set(assignment.tableId, { id: assignment.tableId, label: assignment.tableLabel, capacity: Math.max(1, count) });
    }
    return [...byId.values()];
  });

  async function refresh(): Promise<void> {
    setLoading(true);
    try {
      const response = await fetchWeddingSeatingProjectionMessages(props.claim);
      const ordered = [...response.messages].sort((left, right) => revision(left) - revision(right));
      setMessages(ordered);
      setResult(ordered.map(weddingSeatingOptimizationResultFromAfpMessage).filter((item): item is WeddingSeatingOptimizationResult => item !== null).at(-1) ?? null);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "The shared seating plan could not be opened.");
    } finally {
      setLoading(false);
    }
  }

  onMount(() => void refresh());

  async function save(next: WeddingSeatingOptimizationResult): Promise<void> {
    if (props.claim.role !== "seating_editor") return;
    setSaving(true);
    try {
      const input = weddingSeatingOptimizationResultToAfpSendInput({ result: next, metadata: props.claim });
      await sendWeddingSeatingProjection(props.claim, input, weddingSeatingProjectionExpectedRevision(messages(), input));
      await refresh();
      setNotice("Seating changes saved to the couple's current account-scoped seating projection.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "The seating changes could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  return <main id="main-content" class="min-h-screen bg-slate-50 p-4 text-slate-950 sm:p-6">
    <div class="mx-auto max-w-6xl">
      <header class="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div><p class="text-xs font-semibold uppercase tracking-[0.16em] text-teal-800">OmnyID Wedding</p><h1 class="mt-1 text-2xl font-semibold">Shared seating plan</h1><p class="mt-1 text-sm text-slate-600">{props.claim.role === "seating_editor" ? "You can edit table and chair placement only." : "You have read-only access to this seating projection."} Other wedding and account data stays private.</p></div>
        <button type="button" onClick={props.onExit} class="min-h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold">Leave shared seating</button>
      </header>
      <Show when={notice()}><p class="mt-3 rounded-lg border border-slate-200 bg-white p-3 text-sm" role="status">{notice()}</p></Show>
      <Show when={!loading()} fallback={<p class="mt-4 text-sm">Loading the shared seating projection…</p>}>
        <Show when={result()} fallback={<section class="mt-4 rounded-2xl border border-slate-200 bg-white p-5"><h2 class="font-semibold">No saved seating plan yet</h2><p class="mt-1 text-sm text-slate-600">Ask the couple to save the first seating revision before sharing it.</p></section>}>
          {(current) => <Show when={props.claim.role === "seating_editor"} fallback={<section class="mt-4 rounded-2xl border border-slate-200 bg-white p-4"><h2 class="font-semibold">Current placements</h2><ul class="mt-3 grid gap-2 sm:grid-cols-2"><For each={current().assignments}>{(assignment) => <li class="rounded-lg border border-slate-100 p-3 text-sm"><strong>{assignment.personLabel}</strong><span class="block text-slate-600">{assignment.tableLabel}{assignment.seatId ? ` · ${assignment.seatId}` : ""}</span></li>}</For></ul></section>}>
            <WeddingSeatingCanvas workspaceId={props.claim.responseWorkspaceId} people={people()} tables={tables()} result={current()} saving={saving()} allowVenuePlanEditing={false} onApply={(next) => void save(next)} />
          </Show>}
        </Show>
      </Show>
    </div>
  </main>;
}
