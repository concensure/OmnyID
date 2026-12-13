import type { WeddingRsvpInvitationSiteState, WeddingRsvpInvitationTextBlock, WeddingRsvpInvitationSafeLink } from "./weddingRsvpInvitationSiteState";

export const GIFT_MODES = ["undecided", "wishing_well", "honeymoon", "registry", "charity", "no_gifts"] as const;
export type GiftMode = typeof GIFT_MODES[number];
export const GIFT_LABELS: Record<GiftMode, string> = { undecided: "Not decided / hidden", wishing_well: "Wishing well", honeymoon: "Honeymoon fund", registry: "Gift registry", charity: "Charity", no_gifts: "No gifts" };
const PREFIX = "wedding-rsvp-site:block:gifts:";
export type GiftDraft = { mode: GiftMode; heading: string; message: string; links: WeddingRsvpInvitationSafeLink[] };
export function giftWording(mode: GiftMode): string[] {
  const detail: Record<GiftMode, string> = {
    undecided: "", wishing_well: "If you would like to give a gift, a contribution to our wishing well would be warmly appreciated.",
    honeymoon: "If you would like to give a gift, you can contribute towards our honeymoon.",
    registry: "For anyone who would like gift ideas, we have put together a small registry.",
    charity: "If you wish, please consider a donation to our chosen charity in place of a gift.",
    no_gifts: "Please do not bring a gift. Celebrating with you is all we ask.",
  };
  return ["Your presence is the greatest gift. ", "We are so grateful to celebrate with you. ", "Having you with us means so much. "].map(intro => intro + detail[mode]);
}
export function giftLinkError(links: WeddingRsvpInvitationSafeLink[]): string | null {
  if (links.length > 8) return "Use at most eight gift links.";
  for (const link of links) {
    if (!link.label.trim() || link.label.length > 100) return "Give each link a label of up to 100 characters.";
    try {
      const url = new URL(link.url);
      if (url.protocol !== "https:" || url.username || url.password || !url.hostname.includes(".") || /(^localhost$|\.local$|\.localhost$|^127\.|^10\.|^192\.168\.|^169\.254\.|^172\.(1[6-9]|2\d|3[01])\.)/i.test(url.hostname) || url.hostname.includes(":")) throw new Error();
    } catch { return "Use a full public HTTPS provider link without login details."; }
  }
  return null;
}
export function readGiftDraft(site: WeddingRsvpInvitationSiteState): GiftDraft {
  const block = site.blocks.find(b => b.type === "text" && b.id.startsWith(PREFIX)) as WeddingRsvpInvitationTextBlock | undefined;
  const mode = block?.id.slice(PREFIX.length) as GiftMode;
  return { mode: block?.enabled && GIFT_MODES.includes(mode) ? mode : "undecided", heading: block?.content.heading ?? "Gifts", message: block?.content.paragraphs.join("\n\n") ?? giftWording("wishing_well")[0], links: block?.content.links.map(link => ({ ...link })) ?? [] };
}
export function applyGiftDraft(site: WeddingRsvpInvitationSiteState, draft: GiftDraft): WeddingRsvpInvitationSiteState {
  const links = draft.mode === "no_gifts" || draft.mode === "undecided" ? [] : draft.links;
  const error = giftLinkError(links);
  if (error) throw new Error(error);
  if (draft.mode !== "undecided" && !draft.message.trim()) throw new Error("Add a short message for your guests.");
  const index = site.blocks.findIndex(b => b.type === "text" && b.id.startsWith(PREFIX));
  if (index < 0 && site.blocks.length >= 30) throw new Error("Your invitation has 30 sections. Remove a section in RSVP first.");
  const previous = index >= 0 ? site.blocks[index] as WeddingRsvpInvitationTextBlock : null;
  const block: WeddingRsvpInvitationTextBlock = {
    id: PREFIX + draft.mode, type: "text", enabled: draft.mode !== "undecided",
    bindings: previous?.bindings ?? [], presentation: previous?.presentation ?? { align: "center", tone: "soft" },
    content: { heading: draft.heading.trim().slice(0, 140), paragraphs: draft.message.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean).slice(0, 12), presentation: "paragraphs", links: links.map(l => ({ label: l.label.trim(), url: l.url.trim() })) },
  };
  return { ...site, blocks: index < 0 ? [...site.blocks, block] : site.blocks.map((b, i) => i === index ? block : b) };
}
