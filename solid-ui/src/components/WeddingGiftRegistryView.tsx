import { WeddingExperimentalBadge } from "./WeddingExperimentalBadge";
import { createSignal, For, onMount, Show } from "solid-js";
import { loadWeddingRsvpInvitationSite, saveWeddingRsvpInvitationSite, type WeddingRsvpInvitationSiteReply } from "@/lib/weddingRsvpInvitationSiteApi";
import { applyGiftDraft, readGiftDraft, giftWording, GIFT_MODES, GIFT_LABELS, type GiftDraft, type GiftMode } from "@/lib/weddingGiftRegistryState";
import { WeddingRsvpTextLinksEditor } from "./WeddingRsvpTextLinksEditor";
import { friendlyErrorText } from "@/lib/visibleErrorText";

export function WeddingGiftRegistryView(props: { weddingPlanId: string; responseWorkspaceId: string; onOpenRsvp: () => void }) {
  const [reply, setReply] = createSignal<WeddingRsvpInvitationSiteReply | null>(null);
  const [draft, setDraft] = createSignal<GiftDraft>({ mode: "undecided", heading: "Gifts", message: "", links: [] });
  const [busy, setBusy] = createSignal(false), [loaded, setLoaded] = createSignal(false), [notice, setNotice] = createSignal("");
  const [dirty, setDirty] = createSignal(false);
  const patch = (value: Partial<GiftDraft>) => { setDraft(d => ({ ...d, ...value })); setDirty(true); };
  async function reload() {
    if (dirty() && !window.confirm("Discard your unsaved gift changes and reload the invitation?")) return;
    setBusy(true); setNotice("");
    try { const value = await loadWeddingRsvpInvitationSite(props.weddingPlanId, props.responseWorkspaceId); setReply(value); if (value) setDraft(readGiftDraft(value.site)); setDirty(false); setLoaded(true); }
    catch (error) { setNotice(friendlyErrorText(error)); }
    finally { setBusy(false); }
  }
  async function save() {
    const current = reply(); if (!current || busy()) return;
    setBusy(true); setNotice("");
    try {
      const site = applyGiftDraft(current.site, draft());
      const value = await saveWeddingRsvpInvitationSite({ weddingPlanId: props.weddingPlanId, responseWorkspaceId: props.responseWorkspaceId, expectedRevision: current.draft_revision, idempotencyKey: `gift-draft:${crypto.randomUUID()}`, site });
      setReply(value); setDraft(readGiftDraft(value.site)); setDirty(false); setNotice("Gift page saved to your invitation draft. Review and publish in RSVP when ready.");
    } catch (error) { setNotice(`${friendlyErrorText(error)} Your edits are still here. If the invitation changed elsewhere, reload before saving again.`); }
    finally { setBusy(false); }
  }
  onMount(reload);
  return <section class="min-w-0 rounded-2xl border border-rose-100 bg-white p-4 sm:p-6" aria-labelledby="gift-registry-title">
    <WeddingExperimentalBadge />
    <h3 id="gift-registry-title" class="text-xl font-semibold">Gift registry</h3>
    <p class="mt-2 text-sm text-slate-600">A thoughtful gift note on your invitation, with links to any provider you choose.</p>
    <Show when={notice()}><p role="status" class="my-3 rounded-xl bg-amber-50 p-3 text-sm">{notice()}</p></Show>
    <Show when={loaded()} fallback={<p class="mt-3">{busy() ? "Loading your invitation…" : "Your invitation could not be loaded."}</p>}>
      <Show when={reply()} fallback={<p class="my-4 text-sm">First create and save your invitation in RSVP. Then add your gift note here.</p>}>
        <fieldset disabled={busy()} class="mt-4 min-w-0 space-y-4">
          <label class="block text-sm font-semibold">What would you like guests to know?
            <select class="mt-1 min-h-11 w-full rounded-xl border p-3" value={draft().mode} onChange={e => { const mode = e.currentTarget.value as GiftMode; patch({ mode, message: giftWording(mode)[0] }); }}><For each={GIFT_MODES}>{mode => <option value={mode}>{GIFT_LABELS[mode]}</option>}</For></select>
          </label>
          <Show when={draft().mode !== "undecided"}>
            <label class="block text-sm">Heading<input class="mt-1 min-h-11 w-full rounded-xl border p-3" maxlength="140" value={draft().heading} onInput={e => patch({ heading: e.currentTarget.value })} /></label>
            <label class="block text-sm">Your message<textarea class="mt-1 w-full rounded-xl border p-3" rows="4" maxlength="6000" value={draft().message} onInput={e => patch({ message: e.currentTarget.value })} /></label>
            <details><summary class="cursor-pointer py-3 text-sm font-semibold">Wording ideas</summary><div class="space-y-2"><For each={giftWording(draft().mode)}>{words => <button type="button" class="min-h-11 w-full rounded-xl border p-3 text-left text-sm" onClick={() => patch({ message: words })}>{words}</button>}</For></div></details>
            <Show when={draft().mode !== "no_gifts"}><p class="text-xs text-slate-600">Add public provider links. Keep bank details and PayID off your public invitation.</p><WeddingRsvpTextLinksEditor links={draft().links} onChange={links => patch({ links })} /></Show>
            <details><summary class="cursor-pointer py-3 text-sm font-semibold">Preview gift note</summary><div class="rounded-xl bg-rose-50 p-4 break-words"><h4 class="font-semibold">{draft().heading}</h4><p class="mt-2 whitespace-pre-wrap text-sm">{draft().message}</p><Show when={draft().mode !== "no_gifts"}><For each={draft().links}>{link => <span class="mt-2 mr-2 inline-block rounded-lg border bg-white p-3 text-sm">{link.label || "Link button"}</span>}</For></Show></div></details>
          </Show>
          <Show when={draft().mode === "undecided"}><p class="text-sm">The gift section will be hidden when you next publish your invitation.</p></Show>
          <button type="button" class="min-h-11 rounded-xl bg-rose-800 px-4 text-sm font-semibold text-white disabled:opacity-50" disabled={!dirty()} onClick={save}>Save gift draft</button>
        </fieldset>
      </Show>
    </Show>
    <div class="mt-4 flex flex-wrap gap-2"><button type="button" class="min-h-11 rounded-xl border px-4 text-sm" disabled={busy()} onClick={reload}>Reload invitation</button><button type="button" class="min-h-11 rounded-xl border px-4 text-sm" onClick={() => { if (!dirty() || window.confirm("Leave without saving your gift changes?")) props.onOpenRsvp(); }}>Review and publish in RSVP</button></div>
  </section>;
}
