import { WeddingExperimentalBadge } from "./WeddingExperimentalBadge";
export function WeddingRsvpWhatsappPanel() {
 return <details class="mt-3 rounded-2xl border border-teal-200 bg-white p-3">
  <summary class="min-h-11 cursor-pointer text-sm font-semibold text-teal-950">WhatsApp RSVP <span class="ml-2 text-xs font-normal">Not connected</span></summary>
  <WeddingExperimentalBadge />
  <p class="text-sm text-teal-900">Use a protected household RSVP link when sharing through WhatsApp. Replies in a WhatsApp chat do not update your guest list yet.</p>
  <p class="mt-2 text-xs leading-5 text-teal-900/80">Automatic chat responses need an approved WhatsApp connection and guest consent. When enabled, a guest must confirm their attendance before it can update the same RSVP, guest-count and seating records. Meals and private answers stay in the protected RSVP form.</p>
 </details>;
}
