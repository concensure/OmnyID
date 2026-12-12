import { createMemo, createSignal, For, onMount, Show } from "solid-js";

import { listWeddingPartnerActivity, type AfpMessage } from "@/lib/api";
import { weddingAccountScopedStorageKey } from "@/lib/weddingLocalAccountScope";
import { buildWeddingSharedActivity, weddingSharedActivitySince } from "@/lib/weddingSharedActivityState";
import type { WeddingWorkspaceMenuId } from "@/lib/weddingWorkspaceMenuState";

function cursorKey(workspaceId: string): string {
  return weddingAccountScopedStorageKey(`omnyid.wedding.shared-activity-cursor.v1:${workspaceId}`);
}

function loadCursor(workspaceId: string): string | null {
  if (typeof localStorage === "undefined") return null;
  const value = localStorage.getItem(cursorKey(workspaceId));
  return value && Number.isFinite(Date.parse(value)) ? value : null;
}

export function WeddingSharedActivityCard(props: {
  messages: readonly AfpMessage[];
  weddingPlanId: string;
  responseWorkspaceId: string;
  currentUserId?: string | null;
  onSelectMenu?: (menu: WeddingWorkspaceMenuId) => void;
}) {
  const [cursor, setCursor] = createSignal(loadCursor(props.responseWorkspaceId));
  const [partnerMessages, setPartnerMessages] = createSignal<AfpMessage[]>([]);
  onMount(() => {
    void listWeddingPartnerActivity(props.weddingPlanId, props.responseWorkspaceId)
      .then((result) => setPartnerMessages(result.activities))
      // An unavailable activity projection must never make us fall back to a
      // general dashboard feed.
      .catch(() => setPartnerMessages([]));
  });
  const activity = createMemo(() => buildWeddingSharedActivity({
    messages: [...props.messages, ...partnerMessages()],
    weddingPlanId: props.weddingPlanId,
    responseWorkspaceId: props.responseWorkspaceId,
    currentUserId: props.currentUserId,
  }));
  const since = createMemo(() => weddingSharedActivitySince(activity(), cursor()));
  const visible = createMemo(() => since().length > 0 ? since().slice(0, 5) : activity().slice(0, 3));

  function markCaughtUp() {
    const newest = activity()[0]?.timestamp ?? new Date().toISOString();
    localStorage.setItem(cursorKey(props.responseWorkspaceId), newest);
    setCursor(newest);
  }

  return (
    <section class="rounded-[24px] border border-teal-100 bg-white/80 p-3 shadow-card sm:rounded-[28px] sm:p-4" aria-labelledby="wedding-shared-activity-title">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p class="text-xs font-semibold uppercase tracking-[0.16em] text-teal-700">Together</p>
          <h2 id="wedding-shared-activity-title" class="mt-1 text-lg font-bold text-stone-950">Since you were last here</h2>
          <p class="mt-1 text-xs leading-5 text-stone-600">
            {since().length > 0 ? `${since().length} shared Wedding update${since().length === 1 ? "" : "s"} to catch up on.` : "You are caught up. Recent shared changes stay below for reference."}
          </p>
        </div>
        <Show when={since().length > 0}>
          <button type="button" class="rounded-full border border-teal-200 bg-white px-3 py-1.5 text-xs font-semibold text-teal-900" onClick={markCaughtUp}>Mark caught up</button>
        </Show>
      </div>
      <div class="mt-3 space-y-2">
        <For each={visible()}>{(item) => (
          <button type="button" class="flex w-full items-center justify-between gap-3 rounded-2xl border border-stone-100 bg-stone-50/70 px-3 py-2 text-left hover:bg-white" onClick={() => props.onSelectMenu?.(item.target)}>
            <span class="min-w-0 text-sm text-stone-800"><strong>{item.actorLabel}</strong> {item.actionLabel} {item.objectLabel}.</span>
            <span class="shrink-0 text-[11px] font-medium text-stone-500">{new Date(item.timestamp).toLocaleDateString("en-AU", { day: "numeric", month: "short" })}</span>
          </button>
        )}</For>
      </div>
      <p class="mt-3 text-[11px] leading-4 text-stone-500">This feed shows only shared event type, actor and time. Private notes and personal account content are not copied into it.</p>
    </section>
  );
}
