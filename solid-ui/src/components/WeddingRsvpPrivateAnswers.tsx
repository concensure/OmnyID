import { createEffect, createSignal, For, Show, onMount, onCleanup } from "solid-js";
import { readSession, SESSION_CHANGED_EVENT, SESSION_STORAGE_KEY, type AfpMessage } from "@/lib/api";
import { normalizeWeddingPlanningMetadata } from "@/lib/weddingPlanningTemplateState";
import { decryptWeddingRsvpResponse } from "@/lib/weddingRsvpCoupleKeys";
import type { WeddingGuestTrackingState } from "@/lib/weddingGuestTrackingState";

const object = (value: unknown): Record<string, unknown> => value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
function answerText(value: unknown): string {
  if (typeof value === "string") return value;
  const entry = object(value);
  return [entry.category, entry.detail].filter(value => typeof value === "string" && value).join(": ");
}
export function WeddingRsvpPrivateAnswers(props: { metadata?: unknown; messages?: readonly AfpMessage[] | null; guests: WeddingGuestTrackingState; eventId: string }) {
  const [rows, setRows] = createSignal<Array<{ name: string; answers: Array<[string, string]> }>>([]);
  const [notice, setNotice] = createSignal(""); const [busy, setBusy] = createSignal(false); let generation = 0;
  const clear = () => { generation++; setRows([]); setNotice(""); setBusy(false); };
  createEffect(() => { props.metadata; props.messages; props.eventId; clear(); });
  onMount(() => {
    const storage = (event: StorageEvent) => { if (event.key === null || event.key === SESSION_STORAGE_KEY) clear(); };
    const hidden = () => { if (document.visibilityState === "hidden") clear(); };
    window.addEventListener(SESSION_CHANGED_EVENT, clear); window.addEventListener("storage", storage); document.addEventListener("visibilitychange", hidden);
    onCleanup(() => { clear(); window.removeEventListener(SESSION_CHANGED_EVENT, clear); window.removeEventListener("storage", storage); document.removeEventListener("visibilitychange", hidden); });
  });
  async function open() {
    clear(); const ticket = generation; const account = readSession()?.user.id; if (!account) return;
    setBusy(true);
    try {
      const scope = normalizeWeddingPlanningMetadata(props.metadata); const latest = new Map<string, Record<string, unknown>>();
      for (const message of props.messages ?? []) {
        const content = object(message.content), metadata = object(message.metadata);
        if ((message.subtype ?? message.kind ?? content.kind) !== "wedding_rsvp_response" || (metadata.responseWorkspaceId ?? metadata.response_workspace_id) !== scope.responseWorkspaceId || (metadata.weddingPlanId ?? metadata.wedding_plan_id) !== scope.weddingPlanId || content.event_id !== props.eventId || typeof content.invitation_id !== "string") continue;
        const prior = latest.get(content.invitation_id);
        if (!prior || Number(content.revision) > Number(prior.revision)) latest.set(content.invitation_id, content);
      }
      const result: Array<{ name: string; answers: Array<[string, string]> }> = [];
      for (const content of latest.values()) {
        if (typeof content.encrypted_response_envelope !== "string") continue;
        const value = await decryptWeddingRsvpResponse(scope.responseWorkspaceId, content);
        const answers = Object.entries(object(value.private_answers)).map(([key, value]): [string, string] => [key.replaceAll("_", " "), answerText(value)]).filter(([, value]) => value);
        if (answers.length) result.push({ name: props.guests.guestRows?.find(guest => guest.personId === content.person_id)?.displayName ?? "Invited guest", answers });
      }
      if (ticket !== generation || readSession()?.user.id !== account) return;
      setRows(result); setNotice(result.length ? "Opened on this device only. These answers have not been sent to vendors." : "No encrypted private answers were found for this event. Refresh the workspace if a guest has just replied.");
    } catch (error) { if (ticket === generation) setNotice(error instanceof Error ? error.message : "Private answers could not be opened."); }
    finally { if (ticket === generation) setBusy(false); }
  }
  return <details class="mt-3 rounded-xl border border-teal-200 p-3" onToggle={event => { if (!event.currentTarget.open) clear(); }}>
    <summary class="min-h-11 cursor-pointer font-semibold text-teal-950">Private guest answers</summary>
    <p class="mt-2 text-sm leading-6">Open dietary, allergy and other private answers with this wedding’s encryption key. On a new device, restore the key in the invitation editor first.</p>
    <button type="button" disabled={busy()} class="mt-2 min-h-11 rounded-xl bg-teal-800 px-4 text-sm font-semibold text-white disabled:opacity-50" onClick={() => void open()}>{busy() ? "Opening…" : "Read guest answers"}</button>
    <Show when={notice()}><p role="status" class="mt-2 text-sm">{notice()}</p></Show>
    <For each={rows()}>{row => <article class="mt-3 rounded-xl bg-teal-50 p-3"><h4 class="font-semibold">{row.name}</h4><For each={row.answers}>{([label, answer]) => <p class="mt-2 break-words text-sm"><strong class="capitalize">{label}:</strong> {answer}</p>}</For></article>}</For>
  </details>;
}
