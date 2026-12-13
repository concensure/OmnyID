import { Index, Show } from "solid-js";
import type { WeddingRsvpInvitationSafeLink } from "@/lib/weddingRsvpInvitationSiteState";
import { giftLinkError } from "@/lib/weddingGiftRegistryState";

export function WeddingRsvpTextLinksEditor(props: { links: WeddingRsvpInvitationSafeLink[]; onChange: (links: WeddingRsvpInvitationSafeLink[]) => void }) {
  const patch = (index: number, value: Partial<WeddingRsvpInvitationSafeLink>) => props.onChange(props.links.map((link, i) => i === index ? { ...link, ...value } : link));
  return <fieldset class="mt-3 min-w-0 space-y-3"><legend class="text-sm font-semibold">Link buttons</legend>
    <Index each={props.links}>{(link, i) => <div class="grid min-w-0 gap-2 rounded-xl border p-3 sm:grid-cols-[1fr_2fr_auto]">
      <label class="min-w-0 text-xs">Button label<input class="mt-1 min-h-11 w-full rounded-lg border p-2" maxlength="100" value={link().label} onInput={e => patch(i, { label: e.currentTarget.value })} /></label>
      <label class="min-w-0 text-xs">HTTPS website<input type="url" class="mt-1 min-h-11 w-full rounded-lg border p-2" value={link().url} onInput={e => patch(i, { url: e.currentTarget.value })} placeholder="https://" /></label>
      <button type="button" class="min-h-11 rounded-lg border px-3" aria-label={`Remove link ${i + 1}`} onClick={() => props.onChange(props.links.filter((_, n) => n !== i))}>Remove</button>
    </div>}</Index>
    <Show when={giftLinkError(props.links)}>{error => <p class="text-sm text-rose-800" role="status">{error()}</p>}</Show>
    <button type="button" class="min-h-11 rounded-lg border px-3 text-sm" disabled={props.links.length >= 8} onClick={() => props.onChange([...props.links, { label: "", url: "" }])}>Add link</button>
  </fieldset>;
}
