import { WeddingExperimentalBadge } from "./WeddingExperimentalBadge";
import { createMemo, createSignal, For, Show } from "solid-js";
import { createWeddingRsvpInvitationSiteDraft, WEDDING_RSVP_INVITATION_TEMPLATE_CATALOG, type WeddingRsvpInvitationSiteFacts, type WeddingRsvpInvitationTemplateId } from "@/lib/weddingRsvpInvitationSiteState";
import { WeddingRsvpInvitationPreview } from "./WeddingRsvpInvitationPreview";

export function WeddingRsvpInvitationTemplateGallery(props: {
  facts?: WeddingRsvpInvitationSiteFacts;
  purpose?: "announcement";
  selectedId?: WeddingRsvpInvitationTemplateId;
  onChoose?: (id: WeddingRsvpInvitationTemplateId) => void;
}) {
  const [previewId, setPreviewId] = createSignal<WeddingRsvpInvitationTemplateId | null>(null);
  const label = () => WEDDING_RSVP_INVITATION_TEMPLATE_CATALOG.find(item => item.id === previewId())?.label;
  const sample = createMemo(() => {const draft=createWeddingRsvpInvitationSiteDraft(previewId() ?? "eucalyptus", undefined, {
    coupleNames: "Alex & Sam", eventDate: "2027-03-20", eventTime: "15:00", venueName: "The Garden House", venueAddress: "Your celebration venue", rsvpDeadline: "2027-02-20",
    ...props.facts, introduction: "Join us for a day of good food, happy tears and our favourite people.",
  });if(props.purpose==="announcement"){draft.rsvpCollectionEnabled=false;draft.blocks=draft.blocks.filter(b=>["hero","text","photo","gallery"].includes(b.type));for(const b of draft.blocks)if(b.type==="hero")b.content.introduction="We’re engaged! A new chapter, and we wanted you to be part of it.";}return draft;});
  return <div class="min-w-0">
    <WeddingExperimentalBadge />
    <div class="mt-3 grid gap-2 sm:grid-cols-3" aria-label="Invitation website starters"><For each={WEDDING_RSVP_INVITATION_TEMPLATE_CATALOG}>{item => <button type="button" aria-expanded={previewId() === item.id} class="min-h-28 rounded-2xl border border-teal-200 bg-white p-3 text-left shadow-sm hover:border-teal-600 aria-expanded:bg-teal-50" onClick={() => setPreviewId(item.id)}>
      <span class="block text-[11px] font-semibold uppercase tracking-wide text-teal-700">{item.character}</span><strong class="mt-1 block text-sm text-teal-950">{item.label}{props.selectedId === item.id ? " · Current" : ""}</strong><span class="mt-1 block text-xs leading-5">{item.detail}</span><span class="mt-2 block text-xs font-semibold text-teal-800">Preview design</span>
    </button>}</For></div>
    <Show when={previewId()}>{id => <div class="mt-3 min-w-0 rounded-xl border border-teal-200 p-3">
      <div class="flex flex-wrap items-center justify-between gap-2"><h4 class="font-semibold">{label()} preview</h4><button type="button" class="min-h-11 rounded-lg border px-3 text-sm" onClick={() => setPreviewId(null)}>Close design preview</button></div>
      <p class="mt-1 text-xs text-slate-600">{props.facts ? "Your RSVP details with illustrative welcome wording." : "Illustrative sample details. Your own words and photos come next."} Previewing does not change your invitation.</p>
      <WeddingRsvpInvitationPreview site={sample()} label={`${label()} template preview`} />
      <Show when={props.onChoose}><button type="button" class="mt-3 min-h-11 rounded-xl bg-teal-800 px-4 text-sm font-semibold text-white" onClick={() => props.onChoose?.(id())}>Use {label()} starter</button></Show>
    </div>}</Show>
  </div>;
}
