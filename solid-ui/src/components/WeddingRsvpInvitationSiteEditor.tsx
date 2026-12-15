import { WeddingExperimentalBadge } from "./WeddingExperimentalBadge";
import { WeddingRsvpInvitationPreview } from "./WeddingRsvpInvitationPreview";
import { WeddingRsvpInvitationTemplateGallery } from "./WeddingRsvpInvitationTemplateGallery";
import { WeddingRsvpTextLinksEditor } from "./WeddingRsvpTextLinksEditor";
import { For, Show, createMemo, createSignal, onMount } from "solid-js";
import type { SendAfpMessageInput } from "@/lib/api";
import {
  applyWeddingRsvpInvitationSiteCommand,
  createWeddingRsvpInvitationSiteDraft,
  WEDDING_RSVP_INVITATION_TEMPLATE_CATALOG,
  type WeddingRsvpInvitationBlock,
  type WeddingRsvpInvitationBindingField,
  type WeddingRsvpInvitationSiteState,
  type WeddingRsvpInvitationTemplateId,
} from "@/lib/weddingRsvpInvitationSiteState";
import {
  loadWeddingRsvpInvitationSite,
  loadWeddingRsvpKeyRecovery,
  publishWeddingRsvpInvitationSite,
  saveWeddingRsvpInvitationSite,
  unpublishWeddingRsvpInvitationSite,
  uploadWeddingRsvpInvitationSiteAsset,
  weddingRsvpInvitationSiteStatus,
  weddingRsvpInvitationSiteUrl,
} from "@/lib/weddingRsvpInvitationSiteApi";
import {
  createRecoverableWeddingRsvpCoupleKey,
  normalizeWeddingRsvpKeyRecovery,
  restoreWeddingRsvpCoupleKey,
  weddingRsvpKeyRecoveryToAfpSendInput,
  type WeddingRsvpCoupleKey,
  type WeddingRsvpKeyRecoveryRecord,
} from "@/lib/weddingRsvpCoupleKeys";
import type { WeddingRsvpSetupState } from "@/lib/weddingRsvpSetupState";
import { friendlyErrorText } from "@/lib/visibleErrorText";

const BLOCK_LABEL: Record<string, string> = { hero: "Welcome", details: "Wedding details", schedule: "Schedule", map: "Getting there", rsvp: "RSVP", photo: "Photo", gallery: "Photo gallery", text: "Text" };

function facts(setup: WeddingRsvpSetupState) {
  return {
    setupId: setup.setupId, setupRevision: setup.revision, coupleNames: setup.hostLabel,
    eventDate: setup.eventDate, eventTime: setup.eventLocalTime, eventTimeZone: setup.eventTimeZone,
    venueName: setup.venueName, venueAddress: setup.venueAddress, rsvpDeadline: setup.responseDeadline,
  };
}
function editableHeading(block: WeddingRsvpInvitationBlock): string {
  if (block.type === "hero" || block.type === "schedule" || block.type === "map" || block.type === "rsvp") return block.content.heading;
  if (block.type === "text") return block.content.heading ?? "";
  return "";
}
function updateHeading(block: WeddingRsvpInvitationBlock, value: string): WeddingRsvpInvitationBlock {
  if (block.type === "hero" || block.type === "schedule" || block.type === "map" || block.type === "rsvp" || block.type === "text") return { ...block, content: { ...block.content, heading: value.slice(0, 140) } } as WeddingRsvpInvitationBlock;
  return block;
}
function idempotency(action: string): string { return `rsvp-site:${action}:${crypto.randomUUID()}`; }
function freshBlock(type: "text" | "photo" | "gallery" | "schedule" | "map"): WeddingRsvpInvitationBlock {
  const id = `wedding-rsvp-site:block:${type}:${crypto.randomUUID()}`;
  const base = { id, enabled: true, bindings: [], presentation: { align: "left" as const, tone: "plain" as const } };
  if (type === "photo") return { ...base, type, content: { assetRef: null, altText: null, decorative: false, caption: null } };
  if (type === "gallery") return { ...base, type, content: { heading: "Photos", images: [] } };
  if (type === "schedule") return { ...base, type, content: { heading: "The day", events: [] } };
  if (type === "map") return { ...base, type, content: { heading: "Getting there", venueName: null, address: null, directionsUrl: null } };
  return { ...base, type: "text", content: { heading: "A note from us", paragraphs: ["Add the detail you want people to know."], presentation: "paragraphs", links: [] } };
}

export function WeddingRsvpInvitationSiteEditor(props: {
  purpose?: "announcement";
  setup: WeddingRsvpSetupState;
  weddingPlanId: string;
  responseWorkspaceId: string;
  saveProjection?: ((input: SendAfpMessageInput) => Promise<unknown>) | null;
  onUseEncryptionKey: (key: WeddingRsvpCoupleKey) => Promise<void>;
}) {
  function initialDraft(id: WeddingRsvpInvitationTemplateId) {
    const draft = createWeddingRsvpInvitationSiteDraft(id, { weddingPlanId: props.weddingPlanId, responseWorkspaceId: props.responseWorkspaceId }, facts(props.setup));
    if (props.purpose === "announcement") {
      draft.rsvpCollectionEnabled = false;
      draft.blocks = draft.blocks.filter(b => ["hero", "text", "photo", "gallery"].includes(b.type));
      for (const b of draft.blocks) if (b.type === "hero") { b.content.introduction = "We’re engaged! A new chapter, and we wanted you to be part of it."; }
    }
    return draft;
  }
  const [enabled, setEnabled] = createSignal(false);
  const [loaded, setLoaded] = createSignal(false);
  const [persistedRevision, setPersistedRevision] = createSignal(0);
  const [site, setSite] = createSignal<WeddingRsvpInvitationSiteState>(initialDraft("eucalyptus"));
  const [savedSite, setSavedSite] = createSignal<WeddingRsvpInvitationSiteState | null>(null);
  const [publicationStatus, setPublicationStatus] = createSignal<"draft" | "published" | "unpublished">("draft");
  const [busy, setBusy] = createSignal(false);
  const [notice, setNotice] = createSignal("");
  const [showPreview, setShowPreview] = createSignal(false);
  const [recoveryPassword, setRecoveryPassword] = createSignal("");
  const [recoveryConfirmed, setRecoveryConfirmed] = createSignal(false);
  const [savedRecovery, setSavedRecovery] = createSignal<WeddingRsvpKeyRecoveryRecord | null>(null);
  const [draggedBlockId, setDraggedBlockId] = createSignal<string | null>(null);
  const dirty = createMemo(() => JSON.stringify(site()) !== JSON.stringify(savedSite()));
  const publicUrl = createMemo(() => site().publicId ? weddingRsvpInvitationSiteUrl(site().publicId!) : "");

  onMount(async () => {
    try {
      const status = await weddingRsvpInvitationSiteStatus(props.weddingPlanId, props.responseWorkspaceId);
      setEnabled(status.enabled);
      if (status.enabled) {
        const [current, recovery] = await Promise.all([
          loadWeddingRsvpInvitationSite(props.weddingPlanId, props.responseWorkspaceId),
          loadWeddingRsvpKeyRecovery(props.weddingPlanId, props.responseWorkspaceId),
        ]);
        setSavedRecovery(normalizeWeddingRsvpKeyRecovery(recovery));
        if (current) {
          setSite(current.site); setSavedSite(current.site); setPersistedRevision(current.draft_revision);
          setPublicationStatus(current.publication_status);
        }
      }
    } catch (error) { setNotice(friendlyErrorText(error, "Invitation website availability could not be checked.")); }
    finally { setLoaded(true); }
  });

  function template(id: WeddingRsvpInvitationTemplateId) {
    if (!window.confirm("Use this starter? It replaces the current section layout, including gift notes and custom sections. Your published website stays unchanged until you save and publish.")) return;
    const next = initialDraft(id);
    next.accessMode = site().accessMode; next.revision = site().revision; next.publicId = site().publicId; next.publishedRevision = site().publishedRevision;
    setSite(next); setNotice(`${WEDDING_RSVP_INVITATION_TEMPLATE_CATALOG.find((item) => item.id === id)?.label} starter applied. Review and save it before publishing.`);
  }
  function command(commandInput: Parameters<typeof applyWeddingRsvpInvitationSiteCommand>[1]) {
    const result = applyWeddingRsvpInvitationSiteCommand(site(), commandInput);
    setSite(result.site); if (result.notice) setNotice(result.notice);
  }
  function changeHeading(block: WeddingRsvpInvitationBlock, value: string) {
    setSite((current) => ({ ...current, blocks: current.blocks.map((item) => item.id === block.id ? updateHeading(block, value) : item) }));
  }
  function patchContent(blockId: string, patch: Record<string, unknown>, overrideFields: WeddingRsvpInvitationBindingField[] = []) {
    setSite((current) => ({ ...current, blocks: current.blocks.map((item) => item.id === blockId && "content" in item
      ? { ...item, content: { ...item.content, ...patch }, bindings: item.bindings.map((binding) => overrideFields.includes(binding.field) ? { ...binding, mode: "override", reviewState: "current" } : binding) } as WeddingRsvpInvitationBlock
      : item) }));
  }
  async function uploadPhoto(block: WeddingRsvpInvitationBlock, file: File | undefined) {
    if (block.type !== "photo" || !file || busy()) return;
    setBusy(true); setNotice("Preparing the photo and removing its embedded metadata…");
    try {
      const uploaded = await uploadWeddingRsvpInvitationSiteAsset({ weddingPlanId: props.weddingPlanId, responseWorkspaceId: props.responseWorkspaceId, file, altText: block.content.altText ?? "" });
      patchContent(block.id, { assetRef: uploaded.asset_ref });
      setNotice("Photo added to this draft. Add useful alt text or mark it decorative, then save.");
    } catch (error) { setNotice(friendlyErrorText(error, "The invitation photo could not be added.")); }
    finally { setBusy(false); }
  }
  async function uploadGalleryPhotos(block: Extract<WeddingRsvpInvitationBlock, { type: "gallery" }>, files: FileList | null) {
    const pending = Array.from(files ?? []).slice(0, Math.max(0, 8 - block.content.images.length));
    if (!pending.length || busy()) return;
    setBusy(true); setNotice("Preparing gallery photos and removing embedded metadata…");
    try {
      const uploaded = [] as Array<{ assetRef: string; altText: string | null; decorative: boolean; caption: string | null }>;
      for (const file of pending) {
        const asset = await uploadWeddingRsvpInvitationSiteAsset({ weddingPlanId: props.weddingPlanId, responseWorkspaceId: props.responseWorkspaceId, file, altText: "" });
        uploaded.push({ assetRef: asset.asset_ref, altText: null, decorative: false, caption: null });
      }
      patchContent(block.id, { images: [...block.content.images, ...uploaded] });
      setNotice(`${uploaded.length} gallery photo${uploaded.length === 1 ? "" : "s"} added. Describe each or mark it decorative before publishing.`);
    } catch (error) { setNotice(friendlyErrorText(error, "The gallery photos could not be added.")); }
    finally { setBusy(false); }
  }
  function reorderDrop(targetId: string) {
    const sourceId = draggedBlockId(); setDraggedBlockId(null);
    if (!sourceId || sourceId === targetId) return;
    const ids = site().blocks.map((block) => block.id);
    const from = ids.indexOf(sourceId); const to = ids.indexOf(targetId);
    if (from < 0 || to < 0) return;
    ids.splice(to, 0, ids.splice(from, 1)[0]!);
    command({ type: "reorder", blockIds: ids });
    setNotice("Section order updated. Save the draft to keep this order.");
  }
  async function save() {
    if (!enabled() || busy()) return;
    setBusy(true); setNotice("");
    try {
      const reply = await saveWeddingRsvpInvitationSite({ weddingPlanId: props.weddingPlanId, responseWorkspaceId: props.responseWorkspaceId, expectedRevision: persistedRevision(), site: site(), idempotencyKey: idempotency("save") });
      setSite(reply.site); setSavedSite(reply.site); setPersistedRevision(reply.draft_revision); setPublicationStatus(reply.publication_status);
      setNotice("Invitation website draft saved. It is not public yet.");
    } catch (error) { setNotice(friendlyErrorText(error, "The invitation website draft could not be saved.")); }
    finally { setBusy(false); }
  }
  async function ensureRecoverableKey(): Promise<WeddingRsvpCoupleKey> {
    if (!props.saveProjection) throw new Error("Reconnect the Wedding workspace before creating key recovery.");
    if (recoveryPassword().length < 12 || !recoveryConfirmed()) throw new Error("Choose and confirm a recovery password of at least 12 characters.");
    const existing = savedRecovery();
    if (existing) {
      const restored = await restoreWeddingRsvpCoupleKey(existing, recoveryPassword());
      await props.onUseEncryptionKey(restored);
      setRecoveryPassword(""); setRecoveryConfirmed(false);
      return restored;
    }
    const result = await createRecoverableWeddingRsvpCoupleKey(props.responseWorkspaceId, recoveryPassword());
    await props.saveProjection(weddingRsvpKeyRecoveryToAfpSendInput(result.recovery, props.weddingPlanId));
    await props.onUseEncryptionKey(result.key);
    setSavedRecovery(result.recovery);
    setRecoveryPassword(""); setRecoveryConfirmed(false);
    return result.key;
  }
  async function publish() {
    if (!enabled() || busy() || dirty()) { setNotice("Save the current draft before publishing."); return; }
    setBusy(true); setNotice("");
    try {
      const key = await ensureRecoverableKey();
      const reply = await publishWeddingRsvpInvitationSite({ weddingPlanId: props.weddingPlanId, responseWorkspaceId: props.responseWorkspaceId, expectedRevision: persistedRevision(), encryptionKeyId: key.keyId, idempotencyKey: idempotency("publish") });
      setPublicationStatus(reply.publication_status); setNotice("Invitation website published. Creating a website does not send it to guests.");
    } catch (error) { setNotice(friendlyErrorText(error, "The invitation website could not be published.")); }
    finally { setBusy(false); }
  }
  async function restoreRecovery() {
    const recovery = savedRecovery();
    if (!recovery || busy()) return;
    setBusy(true); setNotice("");
    try {
      const key = await restoreWeddingRsvpCoupleKey(recovery, recoveryPassword());
      await props.onUseEncryptionKey(key);
      setRecoveryPassword(""); setRecoveryConfirmed(false);
      setNotice("RSVP decryption restored on this device. No private key or password was sent to OmnyID.");
    } catch (error) { setNotice(friendlyErrorText(error, "The RSVP key could not be restored.")); }
    finally { setBusy(false); }
  }
  async function unpublish() {
    if (!enabled() || busy()) return;
    setBusy(true); setNotice("");
    try {
      const reply = await unpublishWeddingRsvpInvitationSite({ weddingPlanId: props.weddingPlanId, responseWorkspaceId: props.responseWorkspaceId, expectedRevision: persistedRevision(), idempotencyKey: idempotency("unpublish") });
      setPublicationStatus(reply.publication_status); setNotice("Invitation website unpublished. Existing guest capability links are separate and remain revocable in Protected household links.");
    } catch (error) { setNotice(friendlyErrorText(error, "The invitation website could not be unpublished.")); }
    finally { setBusy(false); }
  }
  async function copyUrl() {
    if (!publicUrl()) return;
    try { await navigator.clipboard.writeText(publicUrl()); setNotice("Website link copied."); }
    catch { setNotice("Copy was blocked. Select the website address and copy it manually."); }
  }
  async function shareUrl() {
    if (!publicUrl()) return;
    if (!navigator.share) { await copyUrl(); return; }
    try {
      await navigator.share({ title: "Our wedding invitation", text: "Wedding details and RSVP", url: publicUrl() });
      setNotice("Share sheet opened. OmnyID has not marked the invitation as sent.");
    } catch { setNotice("Sharing was cancelled. The invitation was not sent."); }
  }

  return <section id="wedding-rsvp-invitation-site" class="mt-4 rounded-2xl border border-teal-200 bg-white p-3" aria-labelledby="rsvp-site-editor-title">
    <WeddingExperimentalBadge />
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div><h4 id="rsvp-site-editor-title" class="text-sm font-semibold text-teal-950">Invitation website</h4><p class="mt-1 text-xs leading-5 text-teal-900/70">Build one guest-friendly invitation site from the same RSVP setup. Publishing never sends a message or grants RSVP access; create household-specific protected RSVP links in the section above when you are ready for guest updates.</p></div>
      <span class="rounded-full bg-teal-50 px-2 py-1 text-xs font-semibold text-teal-900">{publicationStatus()}</span>
    </div>
    <Show when={loaded()} fallback={<p role="status" class="mt-3 text-sm">Checking website publishing…</p>}>
      <Show when={!enabled()}><p class="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">Invitation website publishing is switched off in this environment. Existing RSVP setup remains available.</p></Show>
      <Show when={enabled()}>
        <details class="mt-3 rounded-xl border border-teal-100 p-3"><summary class="min-h-11 cursor-pointer text-sm font-semibold">Who can open this website?</summary><label class="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" checked={site().accessMode === "recipient_only"} onChange={e => setSite({...site(), accessMode: e.currentTarget.checked ? "recipient_only" : "link"})}/>Only invited, verified email accounts</label><p class="text-xs leading-5">Create a protected household link with the invited contact's email. They must sign in and verify that email to see the website, photos or RSVP. Forwarding the URL alone will not give another account access. Guests can still copy visible details or screenshots. Save and publish to apply this choice; previously public copies cannot be recalled.</p></details>
        <WeddingRsvpInvitationTemplateGallery purpose={props.purpose} facts={facts(props.setup)} selectedId={site().templateId} onChoose={template} />
        <fieldset class="mt-3 rounded-xl border border-teal-100 p-3"><legend class="px-1 text-xs font-semibold">Motion</legend><p class="text-xs text-teal-900/70">Calm is the default. Lively adds two small first-party visual flourishes; neither option autoplays media.</p><div class="mt-2 flex gap-2"><button type="button" aria-pressed={site().motion === "calm"} class="min-h-11 rounded-lg border px-3 text-xs font-semibold aria-pressed:border-teal-700 aria-pressed:bg-teal-50" onClick={() => command({ type: "set_motion", motion: "calm" })}>Calm</button><button type="button" aria-pressed={site().motion === "lively"} class="min-h-11 rounded-lg border px-3 text-xs font-semibold aria-pressed:border-teal-700 aria-pressed:bg-teal-50" onClick={() => command({ type: "set_motion", motion: "lively" })}>Lively</button></div></fieldset>
        <div class="mt-3 rounded-xl border border-teal-100 p-3"><p class="text-xs font-semibold">Add a section</p><div class="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5"><For each={["text", "photo", "gallery", "schedule", "map"] as const}>{(type) => <button type="button" class="min-h-11 rounded-lg border border-teal-200 text-xs font-semibold" onClick={() => command({ type: "add", block: freshBlock(type) })}>+ {BLOCK_LABEL[type]}</button>}</For></div></div>
        <div class="mt-3 grid gap-2">
          <For each={site().blocks}>{(block, index) => <article draggable={block.type !== "unsupported"} onDragStart={() => setDraggedBlockId(block.id)} onDragOver={(event) => event.preventDefault()} onDrop={() => reorderDrop(block.id)} class="rounded-xl border border-teal-100 p-3">
            <div class="flex flex-wrap items-center justify-between gap-2"><strong class="text-sm">{BLOCK_LABEL[block.type] ?? "Unsupported section"}</strong><span class="text-xs text-teal-800">Section {index() + 1}</span></div>
            <Show when={"bindings" in block && block.bindings.length > 0}><div class="mt-2 flex flex-wrap gap-1"><For each={"bindings" in block ? block.bindings : []}>{(binding) => <span class={`rounded-full px-2 py-1 text-[11px] font-semibold ${binding.mode === "override" ? "bg-amber-100 text-amber-950" : "bg-teal-50 text-teal-900"}`}>{binding.field.replaceAll("_", " ")}: {binding.mode === "override" ? "custom wording" : "uses saved setup"}{binding.reviewState === "needs_review" ? " · review change" : ""}</span>}</For></div></Show>
            <Show when={block.type !== "unsupported"}>{(supported) => { const typed = supported() && block as WeddingRsvpInvitationBlock; return <Show when={editableHeading(typed)}><label class="mt-2 block text-xs font-semibold">Heading<input maxlength="140" value={editableHeading(typed)} onInput={(event) => changeHeading(typed, event.currentTarget.value)} class="mt-1 min-h-11 w-full rounded-lg border border-teal-200 px-3 font-normal" /></label></Show>; }}</Show>
            <Show when={block.type === "hero"}>{(match) => { const typed = match() && block as Extract<WeddingRsvpInvitationBlock, { type: "hero" }>; return <label class="mt-2 block text-xs font-semibold">Welcome message<textarea maxlength="600" rows="3" value={typed.content.introduction} onInput={(event) => patchContent(typed.id, { introduction: event.currentTarget.value })} class="mt-1 w-full rounded-lg border border-teal-200 p-3 font-normal" /></label>; }}</Show>
            <Show when={block.type === "details"}>{(match) => { const typed = match() && block as Extract<WeddingRsvpInvitationBlock, { type: "details" }>; const bindingField = { dateText: "date", timeText: "time", venueName: "venue", address: "address" } as const; return <div class="mt-2 grid gap-2 sm:grid-cols-2"><For each={[["Date", "dateText"], ["Time", "timeText"], ["Venue", "venueName"], ["Address", "address"], ["Dress guidance", "dressGuidance"], ["Transport and parking", "transportAndParking"]] as const}>{([label, key]) => <label class="text-xs font-semibold">{label}<input maxlength="500" value={typed.content[key] ?? ""} onInput={(event) => patchContent(typed.id, { [key]: event.currentTarget.value || null }, key in bindingField ? [bindingField[key as keyof typeof bindingField]] : [])} class="mt-1 min-h-11 w-full rounded-lg border border-teal-200 px-3 font-normal" /></label>}</For></div>; }}</Show>
            <Show when={block.type === "rsvp"}>{(match) => { const typed = match() && block as Extract<WeddingRsvpInvitationBlock, { type: "rsvp" }>; return <div class="mt-2 grid gap-2 sm:grid-cols-2"><label class="text-xs font-semibold">Reply-by wording<input maxlength="100" value={typed.content.deadlineText ?? ""} onInput={(event) => patchContent(typed.id, { deadlineText: event.currentTarget.value || null }, ["rsvp_deadline"])} class="mt-1 min-h-11 w-full rounded-lg border border-teal-200 px-3 font-normal" /></label><label class="text-xs font-semibold">Help text<input maxlength="300" value={typed.content.helpText} onInput={(event) => patchContent(typed.id, { helpText: event.currentTarget.value })} class="mt-1 min-h-11 w-full rounded-lg border border-teal-200 px-3 font-normal" /></label></div>; }}</Show>
            <Show when={block.type === "schedule"}>{(match) => { const typed = match() && block as Extract<WeddingRsvpInvitationBlock, { type: "schedule" }>; const updateEvent = (eventIndex: number, patch: Record<string, unknown>) => patchContent(typed.id, { events: typed.content.events.map((item, itemIndex) => itemIndex === eventIndex ? { ...item, ...patch } : item) }, ["events"]); return <div class="mt-2 grid gap-2"><For each={typed.content.events}>{(item, eventIndex) => <div class="grid gap-2 rounded-lg border border-teal-100 p-2 sm:grid-cols-3"><label class="text-xs font-semibold">Item<input maxlength="100" value={item.label} onInput={(event) => updateEvent(eventIndex(), { label: event.currentTarget.value })} class="mt-1 min-h-11 w-full rounded-lg border border-teal-200 px-3 font-normal" /></label><label class="text-xs font-semibold">Time<input maxlength="80" value={item.timeText ?? ""} onInput={(event) => updateEvent(eventIndex(), { timeText: event.currentTarget.value || null })} class="mt-1 min-h-11 w-full rounded-lg border border-teal-200 px-3 font-normal" /></label><label class="text-xs font-semibold">Detail<input maxlength="300" value={item.detail ?? ""} onInput={(event) => updateEvent(eventIndex(), { detail: event.currentTarget.value || null })} class="mt-1 min-h-11 w-full rounded-lg border border-teal-200 px-3 font-normal" /></label><button type="button" class="min-h-11 rounded-lg border border-rose-200 px-3 text-xs font-semibold text-rose-900 sm:col-span-3" onClick={() => patchContent(typed.id, { events: typed.content.events.filter((_, itemIndex) => itemIndex !== eventIndex()) }, ["events"])}>Remove schedule item</button></div>}</For><button type="button" disabled={typed.content.events.length >= 20} class="min-h-11 rounded-lg border border-teal-200 px-3 text-xs font-semibold disabled:opacity-40" onClick={() => patchContent(typed.id, { events: [...typed.content.events, { id: `schedule:${crypto.randomUUID()}`, label: "New schedule item", timeText: null, detail: null }] }, ["events"])}>+ Add schedule item</button></div>; }}</Show>
            <Show when={block.type === "text"}>{(match) => { const typed = match() && block as Extract<WeddingRsvpInvitationBlock, { type: "text" }>; return <><label class="mt-2 block text-xs font-semibold">Message<textarea maxlength="6000" rows="4" value={typed.content.paragraphs.join("\n\n")} onInput={(event) => patchContent(typed.id, { paragraphs: event.currentTarget.value.split(/\n\s*\n/).map((value) => value.trim()).filter(Boolean).slice(0, 12) })} class="mt-1 w-full rounded-lg border border-teal-200 p-3 font-normal" /></label><WeddingRsvpTextLinksEditor links={typed.content.links} onChange={links => patchContent(typed.id, { links })} /></>; }}</Show>
            <Show when={block.type === "map"}>{(match) => { const typed = match() && block as Extract<WeddingRsvpInvitationBlock, { type: "map" }>; return <div class="mt-2 grid gap-2 sm:grid-cols-2"><label class="text-xs font-semibold">Venue<input maxlength="160" value={typed.content.venueName ?? ""} onInput={(event) => patchContent(typed.id, { venueName: event.currentTarget.value || null }, ["venue"])} class="mt-1 min-h-11 w-full rounded-lg border border-teal-200 px-3 font-normal" /></label><label class="text-xs font-semibold">Address<input maxlength="300" value={typed.content.address ?? ""} onInput={(event) => patchContent(typed.id, { address: event.currentTarget.value || null }, ["address"])} class="mt-1 min-h-11 w-full rounded-lg border border-teal-200 px-3 font-normal" /></label><label class="text-xs font-semibold sm:col-span-2">HTTPS directions link<input type="url" maxlength="600" value={typed.content.directionsUrl ?? ""} onInput={(event) => patchContent(typed.id, { directionsUrl: event.currentTarget.value || null })} class="mt-1 min-h-11 w-full rounded-lg border border-teal-200 px-3 font-normal" /></label></div>; }}</Show>
            <Show when={block.type === "photo"}>{(match) => { const typed = match() && block as Extract<WeddingRsvpInvitationBlock, { type: "photo" }>; return <div class="mt-2 grid gap-2 sm:grid-cols-2"><label class="text-xs font-semibold">Photo description<input maxlength="300" value={typed.content.altText ?? ""} onInput={(event) => patchContent(typed.id, { altText: event.currentTarget.value || null, decorative: false })} class="mt-1 min-h-11 w-full rounded-lg border border-teal-200 px-3 font-normal" /></label><label class="text-xs font-semibold">Caption<input maxlength="300" value={typed.content.caption ?? ""} onInput={(event) => patchContent(typed.id, { caption: event.currentTarget.value || null })} class="mt-1 min-h-11 w-full rounded-lg border border-teal-200 px-3 font-normal" /></label><label class="text-xs font-semibold">Choose photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void uploadPhoto(typed, event.currentTarget.files?.[0])} class="mt-1 block min-h-11 w-full rounded-lg border border-teal-200 bg-white p-2 font-normal" /></label><label class="flex items-center gap-2 text-xs"><input type="checkbox" checked={typed.content.decorative} onChange={(event) => patchContent(typed.id, { decorative: event.currentTarget.checked, altText: event.currentTarget.checked ? null : typed.content.altText })} class="h-5 w-5" />This photo is decorative</label><Show when={typed.content.assetRef}><span class="text-xs font-semibold text-emerald-800">Photo prepared; metadata removed.</span></Show></div>; }}</Show>
            <Show when={block.type === "gallery"}>{(match) => { const typed = match() && block as Extract<WeddingRsvpInvitationBlock, { type: "gallery" }>; const patchImage = (imageIndex: number, patch: Record<string, unknown>) => patchContent(typed.id, { images: typed.content.images.map((image, current) => current === imageIndex ? { ...image, ...patch } : image) }); return <div class="mt-2 grid gap-2"><label class="text-xs font-semibold">Gallery heading<input maxlength="120" value={typed.content.heading ?? ""} onInput={(event) => patchContent(typed.id, { heading: event.currentTarget.value || null })} class="mt-1 min-h-11 w-full rounded-lg border border-teal-200 px-3 font-normal" /></label><label class="text-xs font-semibold">Choose up to eight photos<input type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={typed.content.images.length >= 8 || busy()} onChange={(event) => void uploadGalleryPhotos(typed, event.currentTarget.files)} class="mt-1 block min-h-11 w-full rounded-lg border border-teal-200 bg-white p-2 font-normal" /></label><For each={typed.content.images}>{(image, imageIndex) => <div class="grid gap-2 rounded-lg border border-teal-100 p-2 sm:grid-cols-3"><label class="text-xs font-semibold sm:col-span-2">Photo description<input maxlength="300" value={image.altText ?? ""} onInput={(event) => patchImage(imageIndex(), { altText: event.currentTarget.value || null, decorative: false })} class="mt-1 min-h-11 w-full rounded-lg border border-teal-200 px-3 font-normal" /></label><label class="flex items-center gap-2 text-xs"><input type="checkbox" checked={image.decorative} onChange={(event) => patchImage(imageIndex(), { decorative: event.currentTarget.checked, altText: event.currentTarget.checked ? null : image.altText })} class="h-5 w-5" />Decorative</label><label class="text-xs font-semibold sm:col-span-2">Caption<input maxlength="240" value={image.caption ?? ""} onInput={(event) => patchImage(imageIndex(), { caption: event.currentTarget.value || null })} class="mt-1 min-h-11 w-full rounded-lg border border-teal-200 px-3 font-normal" /></label><button type="button" class="min-h-11 rounded-lg border border-rose-200 px-3 text-xs font-semibold text-rose-900" onClick={() => patchContent(typed.id, { images: typed.content.images.filter((_, current) => current !== imageIndex()) })}>Remove</button></div>}</For></div>; }}</Show>
            <div class="mt-2 grid grid-cols-2 gap-2 sm:flex">
              <button type="button" disabled={index() === 0} class="min-h-11 rounded-lg border px-3 text-xs font-semibold disabled:opacity-40" onClick={() => command({ type: "move", blockId: block.id, direction: "up" })}>Move up</button>
              <button type="button" disabled={index() === site().blocks.length - 1} class="min-h-11 rounded-lg border px-3 text-xs font-semibold disabled:opacity-40" onClick={() => command({ type: "move", blockId: block.id, direction: "down" })}>Move down</button>
              <button type="button" class="min-h-11 rounded-lg border px-3 text-xs font-semibold" onClick={() => command({ type: "duplicate", blockId: block.id, newBlockId: `${block.id}:copy:${crypto.randomUUID().slice(0, 8)}` })}>Duplicate</button>
              <button type="button" class="min-h-11 rounded-lg border border-rose-200 px-3 text-xs font-semibold text-rose-900" onClick={() => command({ type: "remove", blockId: block.id })}>Remove</button>
            </div>
          </article>}</For>
        </div>
        <p class="mt-2 text-xs text-teal-900/65">Drag sections to rearrange, or use Move up and Move down. The OmnyID Wedding footer is added by the public renderer and cannot be removed.</p>
        <div class="mt-3 rounded-xl border border-teal-100 bg-teal-50 p-3">
          <h5 class="text-sm font-semibold">Recovery before publishing</h5><p class="mt-1 text-xs leading-5">Choose a password you and your authorised partner can retain. OmnyID stores only the encrypted key backup; it cannot read your guest answers or recover the password.</p>
          <input type="password" autocomplete="new-password" minlength="12" value={recoveryPassword()} onInput={(event) => setRecoveryPassword(event.currentTarget.value)} placeholder="At least 12 characters" class="mt-2 min-h-11 w-full rounded-lg border border-teal-200 bg-white px-3 text-sm" />
          <label class="mt-2 flex items-start gap-2 text-xs"><input type="checkbox" checked={recoveryConfirmed()} onChange={(event) => setRecoveryConfirmed(event.currentTarget.checked)} class="mt-0.5 h-5 w-5" />I saved this password somewhere safe and understand OmnyID cannot reveal it.</label>
          <Show when={savedRecovery()}><button type="button" disabled={busy() || recoveryPassword().length < 12} class="mt-2 min-h-11 rounded-lg border border-teal-500 bg-white px-4 text-xs font-semibold disabled:opacity-40" onClick={() => void restoreRecovery()}>Restore this RSVP key on this device</button></Show>
        </div>
        <div class="mt-3 grid gap-2 sm:grid-cols-4">
          <button type="button" class="min-h-11 rounded-lg border border-teal-300 font-semibold" onClick={() => setShowPreview((value) => !value)}>{showPreview() ? "Close preview" : "Preview"}</button>
          <button type="button" disabled={!dirty() || busy()} class="min-h-11 rounded-lg bg-teal-800 font-semibold text-white disabled:opacity-40" onClick={() => void save()}>{busy() ? "Working…" : "Save draft"}</button>
          <button type="button" disabled={dirty() || busy() || recoveryPassword().length < 12 || !recoveryConfirmed()} class="min-h-11 rounded-lg bg-emerald-800 font-semibold text-white disabled:opacity-40" onClick={() => void publish()}>Publish</button>
          <button type="button" disabled={publicationStatus() !== "published" || busy()} class="min-h-11 rounded-lg border border-rose-200 font-semibold text-rose-900 disabled:opacity-40" onClick={() => void unpublish()}>Unpublish</button>
        </div>
        <Show when={showPreview()}><WeddingRsvpInvitationPreview site={site()} label="Current invitation draft preview" /></Show>
        <Show when={publicationStatus() === "published" && publicUrl()}><div class="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3"><p class="text-xs font-semibold text-emerald-950">Invitation website</p><p class="mt-1 break-all text-xs">{publicUrl()}</p><p class="mt-2 text-xs leading-5 text-emerald-950/80">This link shares your event website only. To let a guest update their RSVP, create that household’s protected RSVP link above.</p><div class="mt-2 flex flex-wrap gap-2"><button type="button" class="min-h-11 rounded-lg bg-emerald-800 px-4 text-sm font-semibold text-white" onClick={() => void copyUrl()}>Copy website</button><button type="button" class="min-h-11 rounded-lg border border-emerald-600 px-4 text-sm font-semibold" onClick={() => void shareUrl()}>Share website…</button><a class="flex min-h-11 items-center rounded-lg border border-emerald-600 px-4 text-sm font-semibold" href={publicUrl()} target="_blank" rel="noreferrer">Open website</a><a class="flex min-h-11 items-center rounded-lg border border-emerald-600 px-4 text-sm font-semibold" href={`mailto:?subject=${encodeURIComponent("Our wedding invitation")}&body=${encodeURIComponent(publicUrl())}`}>Email website</a><a class="flex min-h-11 items-center rounded-lg border border-emerald-600 px-4 text-sm font-semibold" href={`https://wa.me/?text=${encodeURIComponent(publicUrl())}`} target="_blank" rel="noreferrer">WhatsApp website</a><a class="flex min-h-11 items-center rounded-lg border border-emerald-600 px-4 text-sm font-semibold" href={`sms:?&body=${encodeURIComponent(publicUrl())}`}>SMS website</a></div></div></Show>
      </Show>
    </Show>
    <Show when={notice()}><p role="status" class="mt-3 text-xs leading-5 text-teal-950">{notice()}</p></Show>
  </section>;
}
