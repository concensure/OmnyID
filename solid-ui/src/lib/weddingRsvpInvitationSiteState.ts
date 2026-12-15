// @locs-version: 1.0
import type { AfpMessage, SendAfpMessageInput } from "@/lib/api";
import {
  normalizeWeddingPlanningMetadata,
  safeWeddingLabel,
} from "@/lib/weddingPlanningTemplateState";

export const WEDDING_RSVP_INVITATION_SITE_CONTRACT_VERSION = 1 as const;
export const WEDDING_RSVP_INVITATION_SITE_MAX_BLOCKS = 30;

export type WeddingRsvpInvitationTemplateId = "eucalyptus" | "editorial" | "intimate";
export type WeddingRsvpInvitationThemeId = "modern_classic_garden" | "modern_minimal" | "soft_romantic";
export type WeddingRsvpInvitationPaletteId = "eucalyptus_ivory" | "dusty_blue_ivory" | "editorial_ink" | "romantic_sage";
export type WeddingRsvpInvitationFontPairId = "classic_serif" | "editorial_serif" | "gentle_serif";
export type WeddingRsvpInvitationSiteStatus = "draft" | "published" | "unpublished" | "archived";
export type WeddingRsvpInvitationBlockType = "hero" | "details" | "schedule" | "map" | "rsvp" | "photo" | "gallery" | "text";
export type WeddingRsvpInvitationBindingField = "date" | "time" | "time_zone" | "venue" | "address" | "events" | "rsvp_deadline";

export type WeddingRsvpInvitationTheme = {
  id: WeddingRsvpInvitationThemeId;
  paletteId: WeddingRsvpInvitationPaletteId;
  fontPairId: WeddingRsvpInvitationFontPairId;
};

export const WEDDING_RSVP_INVITATION_TEMPLATE_CATALOG: ReadonlyArray<{
  id: WeddingRsvpInvitationTemplateId;
  label: string;
  detail: string;
  character: string;
}> = Object.freeze([
  { id: "eucalyptus", label: "The Letter", detail: "Garden stationery with room for the details guests need.", character: "Romantic stationery" },
  { id: "editorial", label: "The Issue", detail: "An editorial, type-led invitation for a concise personal story.", character: "Editorial zine" },
  { id: "intimate", label: "The Ticket", detail: "A playful, relaxed design for a small or casual celebration.", character: "Event poster" },
]);

export type WeddingRsvpInvitationThemeTokens = WeddingRsvpInvitationTheme & {
  background: string;
  surface: string;
  text: string;
  mutedText: string;
  accent: string;
  accentText: string;
  displayFont: string;
  bodyFont: string;
  botanicalDetail: boolean;
};

export type WeddingRsvpInvitationSafeLink = {
  label: string;
  url: string;
};

export type WeddingRsvpInvitationBinding = {
  field: WeddingRsvpInvitationBindingField;
  sourceKind: "wedding_rsvp_setup" | "wedding_event" | "wedding_plan";
  sourceId: string | null;
  sourceRevision: number | null;
  mode: "bound" | "override";
  reviewState: "current" | "needs_review";
};

type BlockBase<T extends WeddingRsvpInvitationBlockType, C> = {
  id: string;
  type: T;
  enabled: boolean;
  content: C;
  bindings: WeddingRsvpInvitationBinding[];
  presentation: { align: "left" | "center"; tone: "plain" | "accent" | "soft" };
};

export type WeddingRsvpInvitationHeroBlock = BlockBase<"hero", {
  heading: string;
  introduction: string;
  assetRef: string | null;
  altText: string | null;
  decorative: boolean;
  rsvpJumpLabel: string;
}>;

export type WeddingRsvpInvitationDetailsBlock = BlockBase<"details", {
  dateText: string | null;
  timeText: string | null;
  timeZone: string | null;
  venueName: string | null;
  address: string | null;
  dressGuidance: string | null;
  transportAndParking: string | null;
  accommodationLinks: WeddingRsvpInvitationSafeLink[];
}>;

export type WeddingRsvpInvitationScheduleBlock = BlockBase<"schedule", {
  heading: string;
  events: Array<{ id: string; label: string; timeText: string | null; detail: string | null }>;
}>;

export type WeddingRsvpInvitationMapBlock = BlockBase<"map", {
  heading: string;
  venueName: string | null;
  address: string | null;
  directionsUrl: string | null;
}>;

export type WeddingRsvpInvitationRsvpBlock = BlockBase<"rsvp", {
  heading: string;
  deadlineText: string | null;
  helpText: string;
}>;

export type WeddingRsvpInvitationPhotoBlock = BlockBase<"photo", {
  assetRef: string | null;
  altText: string | null;
  decorative: boolean;
  caption: string | null;
}>;

/** A small, intentional collection rather than an unbounded social feed. */
export type WeddingRsvpInvitationGalleryBlock = BlockBase<"gallery", {
  heading: string | null;
  images: Array<{ assetRef: string; altText: string | null; decorative: boolean; caption: string | null }>;
}>;

export type WeddingRsvpInvitationTextBlock = BlockBase<"text", {
  heading: string | null;
  paragraphs: string[];
  presentation: "paragraphs" | "faq";
  links: WeddingRsvpInvitationSafeLink[];
}>;

export type WeddingRsvpInvitationBlock =
  | WeddingRsvpInvitationHeroBlock
  | WeddingRsvpInvitationDetailsBlock
  | WeddingRsvpInvitationScheduleBlock
  | WeddingRsvpInvitationMapBlock
  | WeddingRsvpInvitationRsvpBlock
  | WeddingRsvpInvitationPhotoBlock
  | WeddingRsvpInvitationGalleryBlock
  | WeddingRsvpInvitationTextBlock;

export type WeddingRsvpInvitationUnsupportedBlock = {
  id: string;
  type: "unsupported";
  originalType: string;
  enabled: false;
};

export type WeddingRsvpInvitationSiteState = {
  siteId: string;
  contractVersion: 1;
  weddingPlanId: string;
  responseWorkspaceId: string;
  templateId: WeddingRsvpInvitationTemplateId;
  status: WeddingRsvpInvitationSiteStatus;
  revision: number;
  publishedRevision: number | null;
  publicId: string | null;
  theme: WeddingRsvpInvitationTheme;
  motion: "calm" | "lively";
  accessMode?: "link" | "recipient_only";
  rsvpCollectionEnabled: boolean;
  blocks: Array<WeddingRsvpInvitationBlock | WeddingRsvpInvitationUnsupportedBlock>;
  publicationReceiptId: string | null;
  priorPublishedRevision: number | null;
  updatedAt: string;
  publishedAt: string | null;
};

export type WeddingRsvpInvitationSiteFacts = {
  setupId?: string | null;
  setupRevision?: number | null;
  coupleNames?: string | null;
  introduction?: string | null;
  eventDate?: string | null;
  eventTime?: string | null;
  eventTimeZone?: string | null;
  venueName?: string | null;
  venueAddress?: string | null;
  rsvpDeadline?: string | null;
};

export type WeddingRsvpInvitationSiteNormalization = {
  site: WeddingRsvpInvitationSiteState | null;
  errors: string[];
  warnings: string[];
};

export type WeddingRsvpInvitationPublicProjection = {
  contractVersion: 1;
  publicId: string | null;
  revision: number;
  templateId: WeddingRsvpInvitationTemplateId;
  motion: "calm" | "lively";
  theme: WeddingRsvpInvitationThemeTokens;
  blocks: WeddingRsvpInvitationBlock[];
  footer: typeof weddingRsvpInvitationFooterContract;
};

export type WeddingRsvpInvitationSiteCommand =
  | { type: "add"; block: WeddingRsvpInvitationBlock; afterBlockId?: string | null }
  | { type: "move"; blockId: string; direction: "up" | "down" }
  | { type: "reorder"; blockIds: string[] }
  | { type: "remove"; blockId: string }
  | { type: "duplicate"; blockId: string; newBlockId: string }
  | { type: "set_enabled"; blockId: string; enabled: boolean }
  | { type: "set_theme"; theme: WeddingRsvpInvitationTheme }
  | { type: "set_motion"; motion: "calm" | "lively" };

export type WeddingRsvpInvitationSiteCommandResult = {
  site: WeddingRsvpInvitationSiteState;
  changed: boolean;
  notice: string | null;
};

export type WeddingRsvpInvitationSiteRevisionResult = {
  site: WeddingRsvpInvitationSiteState | null;
  conflict: boolean;
  notice: string | null;
};

export const weddingRsvpInvitationFooterContract = Object.freeze({
  logoAsset: "/wedding/assets/logo/omnyid-logo.png",
  label: "Made with OmnyID Weddings",
  href: "/wedding/",
  privacyHref: "/wedding/privacy.html",
});

const THEME_TOKENS: Record<WeddingRsvpInvitationPaletteId, WeddingRsvpInvitationThemeTokens> = {
  eucalyptus_ivory: {
    id: "modern_classic_garden", paletteId: "eucalyptus_ivory", fontPairId: "classic_serif",
    background: "#fffcf5", surface: "#ffffff", text: "#183d36", mutedText: "#4c625d",
    accent: "#14665b", accentText: "#ffffff", displayFont: "Young Serif, Georgia, serif",
    bodyFont: "DM Sans, Arial, sans-serif", botanicalDetail: true,
  },
  dusty_blue_ivory: {
    id: "modern_classic_garden", paletteId: "dusty_blue_ivory", fontPairId: "classic_serif",
    background: "#fffdf8", surface: "#ffffff", text: "#203743", mutedText: "#52636c",
    accent: "#315c73", accentText: "#ffffff", displayFont: "Young Serif, Georgia, serif",
    bodyFont: "DM Sans, Arial, sans-serif", botanicalDetail: true,
  },
  editorial_ink: {
    id: "modern_minimal", paletteId: "editorial_ink", fontPairId: "editorial_serif",
    background: "#fffdf9", surface: "#ffffff", text: "#171717", mutedText: "#5d5a56",
    accent: "#874131", accentText: "#ffffff", displayFont: "Young Serif, Georgia, serif",
    bodyFont: "DM Sans, Arial, sans-serif", botanicalDetail: false,
  },
  romantic_sage: {
    id: "soft_romantic", paletteId: "romantic_sage", fontPairId: "gentle_serif",
    background: "#fff9f7", surface: "#ffffff", text: "#3e2b2b", mutedText: "#665657",
    accent: "#76505a", accentText: "#ffffff", displayFont: "Young Serif, Georgia, serif",
    bodyFont: "DM Sans, Arial, sans-serif", botanicalDetail: false,
  },
};

const TEMPLATE_THEME: Record<WeddingRsvpInvitationTemplateId, WeddingRsvpInvitationTheme> = {
  eucalyptus: { id: "modern_classic_garden", paletteId: "eucalyptus_ivory", fontPairId: "classic_serif" },
  editorial: { id: "modern_minimal", paletteId: "editorial_ink", fontPairId: "editorial_serif" },
  intimate: { id: "soft_romantic", paletteId: "romantic_sage", fontPairId: "gentle_serif" },
};

const BLOCK_TYPES = new Set<WeddingRsvpInvitationBlockType>(["hero", "details", "schedule", "map", "rsvp", "photo", "gallery", "text"]);
const STATUSES = new Set<WeddingRsvpInvitationSiteStatus>(["draft", "published", "unpublished", "archived"]);
const TEMPLATE_IDS = new Set<WeddingRsvpInvitationTemplateId>(["eucalyptus", "editorial", "intimate"]);
const BINDING_FIELDS = new Set<WeddingRsvpInvitationBindingField>(["date", "time", "time_zone", "venue", "address", "events", "rsvp_deadline"]);

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function clean(value: unknown, limit = 500): string {
  return typeof value === "string" ? value.trim().slice(0, limit) : "";
}

function nullable(value: unknown, limit = 500): string | null {
  return clean(value, limit) || null;
}

function integer(value: unknown, fallback: number | null = null): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : fallback;
}

function safeBlockId(value: unknown, fallback: string): string {
  const id = clean(value, 180);
  return /^[a-z0-9:_-]+$/i.test(id) ? id : fallback;
}

function safeAssetRef(value: unknown): string | null {
  const ref = clean(value, 240);
  return /^(wedding_asset|public_wedding_asset):[a-z0-9:_-]{1,200}$/i.test(ref) ? ref : null;
}

function safeUrl(value: unknown, protocols: readonly string[] = ["https:", "mailto:", "tel:"]): string | null {
  const raw = clean(value, 600);
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return protocols.includes(url.protocol) && !url.username && !url.password ? url.toString() : null;
  } catch {
    return null;
  }
}

function safeLinks(value: unknown, limit = 6): WeddingRsvpInvitationSafeLink[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, limit).flatMap((item) => {
    const source = record(item);
    const label = clean(source.label, 80);
    const url = safeUrl(source.url);
    return label && url ? [{ label, url }] : [];
  });
}

function binding(field: WeddingRsvpInvitationBindingField, facts: WeddingRsvpInvitationSiteFacts): WeddingRsvpInvitationBinding {
  return {
    field,
    sourceKind: field === "events" ? "wedding_event" : "wedding_rsvp_setup",
    sourceId: nullable(facts.setupId, 180),
    sourceRevision: integer(facts.setupRevision),
    mode: "bound",
    reviewState: "current",
  };
}

function normalizedBindings(value: unknown): WeddingRsvpInvitationBinding[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 12).flatMap((item) => {
    const source = record(item);
    const field = clean(source.field) as WeddingRsvpInvitationBindingField;
    if (!BINDING_FIELDS.has(field)) return [];
    const sourceKind = clean(source.sourceKind ?? source.source_kind);
    return [{
      field,
      sourceKind: sourceKind === "wedding_event" || sourceKind === "wedding_plan" ? sourceKind : "wedding_rsvp_setup",
      sourceId: nullable(source.sourceId ?? source.source_id, 180),
      sourceRevision: integer(source.sourceRevision ?? source.source_revision),
      mode: clean(source.mode) === "override" ? "override" : "bound",
      reviewState: clean(source.reviewState ?? source.review_state) === "needs_review" ? "needs_review" : "current",
    }];
  });
}

function baseBlock<T extends WeddingRsvpInvitationBlockType, C>(
  siteId: string,
  type: T,
  content: C,
  bindings: WeddingRsvpInvitationBinding[] = [],
  tone: "plain" | "accent" | "soft" = "plain",
): BlockBase<T, C> {
  return { id: `${siteId}:block:${type}`, type, enabled: true, content, bindings, presentation: { align: type === "hero" || type === "rsvp" ? "center" : "left", tone } };
}

function seedBlocks(siteId: string, templateId: WeddingRsvpInvitationTemplateId, facts: WeddingRsvpInvitationSiteFacts): WeddingRsvpInvitationBlock[] {
  const heading = clean(facts.coupleNames, 140) || "Our wedding";
  const hero = baseBlock(siteId, "hero", {
    heading,
    introduction: clean(facts.introduction, 280) || "Add a short welcome in your own words.",
    assetRef: null, altText: null, decorative: false, rsvpJumpLabel: "RSVP",
  }, [], templateId === "editorial" ? "plain" : "soft");
  const details = baseBlock(siteId, "details", {
    dateText: nullable(facts.eventDate, 80), timeText: nullable(facts.eventTime, 80),
    timeZone: nullable(facts.eventTimeZone, 80), venueName: nullable(facts.venueName, 160),
    address: nullable(facts.venueAddress, 300), dressGuidance: null, transportAndParking: null,
    accommodationLinks: [],
  }, [binding("date", facts), binding("time", facts), binding("time_zone", facts), binding("venue", facts), binding("address", facts)]);
  const schedule = baseBlock(siteId, "schedule", { heading: "The day", events: [] }, [binding("events", facts)]);
  const map = baseBlock(siteId, "map", {
    heading: "Getting there", venueName: nullable(facts.venueName, 160),
    address: nullable(facts.venueAddress, 300), directionsUrl: null,
  }, [binding("venue", facts), binding("address", facts)]);
  const rsvp = baseBlock(siteId, "rsvp", {
    heading: "Can you join us?", deadlineText: nullable(facts.rsvpDeadline, 100),
    helpText: "Use your private invitation link to reply.",
  }, [binding("rsvp_deadline", facts)], "accent");
  const photo = baseBlock(siteId, "photo", { assetRef: null, altText: null, decorative: false, caption: null }, [], "soft");
  const note = baseBlock(siteId, "text", {
    heading: templateId === "editorial" ? "Helpful details" : "A note from us",
    paragraphs: ["Add the detail you want people to know."],
    presentation: templateId === "editorial" ? "faq" as const : "paragraphs" as const,
    links: [],
  });
  if (templateId === "editorial") return [hero, details, note, schedule, rsvp, photo];
  if (templateId === "intimate") return [hero, photo, details, rsvp, note];
  return [hero, details, schedule, map, rsvp];
}

export function weddingRsvpInvitationThemeTokens(theme: WeddingRsvpInvitationTheme): WeddingRsvpInvitationThemeTokens | null {
  const tokens = THEME_TOKENS[theme.paletteId];
  if (!tokens || tokens.id !== theme.id || tokens.fontPairId !== theme.fontPairId) return null;
  return { ...tokens };
}

export function createWeddingRsvpInvitationSiteDraft(
  templateId: WeddingRsvpInvitationTemplateId,
  metadataInput?: unknown,
  facts: WeddingRsvpInvitationSiteFacts = {},
  nowIso = new Date().toISOString(),
): WeddingRsvpInvitationSiteState {
  const metadata = normalizeWeddingPlanningMetadata(metadataInput);
  const selected = TEMPLATE_IDS.has(templateId) ? templateId : "eucalyptus";
  const siteId = `wedding_rsvp_invitation_site:${safeWeddingLabel(metadata.weddingPlanId)}`;
  return {
    siteId, contractVersion: 1, weddingPlanId: metadata.weddingPlanId,
    responseWorkspaceId: metadata.responseWorkspaceId, templateId: selected, status: "draft",
    revision: 1, publishedRevision: null, publicId: null, theme: { ...TEMPLATE_THEME[selected] },
    rsvpCollectionEnabled: true, motion: "calm", blocks: seedBlocks(siteId, selected, facts),
    publicationReceiptId: null, priorPublishedRevision: null, updatedAt: nowIso, publishedAt: null,
  };
}

export function prepareWeddingRsvpInvitationSiteRevision(
  draft: WeddingRsvpInvitationSiteState,
  expectedRevision: number,
  persistedRevision: number,
  nowIso = new Date().toISOString(),
): WeddingRsvpInvitationSiteRevisionResult {
  if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0 || expectedRevision !== persistedRevision) {
    return {
      site: null,
      conflict: true,
      notice: "A newer invitation draft is available. Reload it before saving your changes.",
    };
  }
  const nextRevision = persistedRevision + 1;
  return {
    site: { ...draft, revision: nextRevision, updatedAt: nowIso },
    conflict: false,
    notice: null,
  };
}

function normalizedPresentation(value: unknown, type: WeddingRsvpInvitationBlockType): WeddingRsvpInvitationBlock["presentation"] {
  const source = record(value);
  const align = clean(source.align) === "center" ? "center" : "left";
  const rawTone = clean(source.tone);
  const tone = rawTone === "accent" || rawTone === "soft" ? rawTone : "plain";
  return { align: type === "hero" && !source.align ? "center" : align, tone };
}

function normalizeBlock(value: unknown, index: number): { block: WeddingRsvpInvitationSiteState["blocks"][number]; warnings: string[] } {
  const source = record(value);
  const originalType = clean(source.type, 80).toLowerCase();
  const fallbackId = `recovered:block:${index + 1}`;
  const id = safeBlockId(source.id, fallbackId);
  if (!BLOCK_TYPES.has(originalType as WeddingRsvpInvitationBlockType)) {
    return { block: { id, type: "unsupported", originalType: originalType || "missing", enabled: false }, warnings: [`Block ${id} has unsupported type “${originalType || "missing"}”.`] };
  }
  const type = originalType as WeddingRsvpInvitationBlockType;
  const content = record(source.content);
  const common = { id, enabled: source.enabled !== false, bindings: normalizedBindings(source.bindings), presentation: normalizedPresentation(source.presentation, type) };
  if (type === "hero") return { block: { ...common, type, content: {
    heading: clean(content.heading, 140), introduction: clean(content.introduction, 600),
    assetRef: safeAssetRef(content.assetRef ?? content.asset_ref), altText: nullable(content.altText ?? content.alt_text, 300),
    decorative: content.decorative === true, rsvpJumpLabel: clean(content.rsvpJumpLabel ?? content.rsvp_jump_label, 40) || "RSVP",
  } }, warnings: [] };
  if (type === "details") return { block: { ...common, type, content: {
    dateText: nullable(content.dateText ?? content.date_text, 80), timeText: nullable(content.timeText ?? content.time_text, 80),
    timeZone: nullable(content.timeZone ?? content.time_zone, 80), venueName: nullable(content.venueName ?? content.venue_name, 160),
    address: nullable(content.address, 300), dressGuidance: nullable(content.dressGuidance ?? content.dress_guidance, 300),
    transportAndParking: nullable(content.transportAndParking ?? content.transport_and_parking, 500),
    accommodationLinks: safeLinks(content.accommodationLinks ?? content.accommodation_links),
  } }, warnings: [] };
  if (type === "schedule") {
    const events = Array.isArray(content.events) ? content.events.slice(0, 20).map((item, eventIndex) => {
      const event = record(item);
      return { id: safeBlockId(event.id, `${id}:event:${eventIndex + 1}`), label: clean(event.label, 120), timeText: nullable(event.timeText ?? event.time_text, 80), detail: nullable(event.detail, 300) };
    }).filter((event) => event.label) : [];
    return { block: { ...common, type, content: { heading: clean(content.heading, 120) || "The day", events } }, warnings: [] };
  }
  if (type === "map") return { block: { ...common, type, content: {
    heading: clean(content.heading, 120) || "Getting there", venueName: nullable(content.venueName ?? content.venue_name, 160),
    address: nullable(content.address, 300), directionsUrl: safeUrl(content.directionsUrl ?? content.directions_url, ["https:"]),
  } }, warnings: [] };
  if (type === "rsvp") return { block: { ...common, type, content: {
    heading: clean(content.heading, 120) || "Can you join us?", deadlineText: nullable(content.deadlineText ?? content.deadline_text, 100),
    helpText: clean(content.helpText ?? content.help_text, 300) || "Use your private invitation link to reply.",
  } }, warnings: [] };
  if (type === "photo") return { block: { ...common, type, content: {
    assetRef: safeAssetRef(content.assetRef ?? content.asset_ref), altText: nullable(content.altText ?? content.alt_text, 300),
    decorative: content.decorative === true, caption: nullable(content.caption, 240),
  } }, warnings: [] };
  if (type === "gallery") {
    const images = Array.isArray(content.images) ? content.images.slice(0, 8).flatMap((item) => {
      const image = record(item); const assetRef = safeAssetRef(image.assetRef ?? image.asset_ref);
      return assetRef ? [{ assetRef, altText: nullable(image.altText ?? image.alt_text, 300), decorative: image.decorative === true, caption: nullable(image.caption, 240) }] : [];
    }) : [];
    return { block: { ...common, type, content: { heading: nullable(content.heading, 120), images } }, warnings: [] };
  }
  const paragraphs = Array.isArray(content.paragraphs) ? content.paragraphs.map((item) => clean(item, 1200)).filter(Boolean).slice(0, 12) : [];
  return { block: { ...common, type: "text", content: {
    heading: nullable(content.heading, 120), paragraphs,
    presentation: clean(content.presentation) === "faq" ? "faq" : "paragraphs", links: safeLinks(content.links, 8),
  } }, warnings: [] };
}

export function normalizeWeddingRsvpInvitationSite(value: unknown): WeddingRsvpInvitationSiteNormalization {
  const source = record(value);
  const errors: string[] = [];
  const warnings: string[] = [];
  const siteId = safeBlockId(source.siteId ?? source.site_id, "");
  const weddingPlanId = clean(source.weddingPlanId ?? source.wedding_plan_id, 180);
  const responseWorkspaceId = clean(source.responseWorkspaceId ?? source.response_workspace_id, 180);
  if (!siteId) errors.push("The invitation site is missing its stable site ID.");
  if (!weddingPlanId || !responseWorkspaceId) errors.push("The invitation site is missing its Wedding scope.");
  const templateValue = clean(source.templateId ?? source.template_id) as WeddingRsvpInvitationTemplateId;
  const templateId = TEMPLATE_IDS.has(templateValue) ? templateValue : "eucalyptus";
  if (!TEMPLATE_IDS.has(templateValue)) warnings.push("The unknown template was recovered with Eucalyptus defaults.");
  const statusValue = clean(source.status) as WeddingRsvpInvitationSiteStatus;
  const status = STATUSES.has(statusValue) ? statusValue : "draft";
  const revision = integer(source.revision, 1) ?? 1;
  const themeSource = record(source.theme);
  const theme: WeddingRsvpInvitationTheme = {
    id: clean(themeSource.id) as WeddingRsvpInvitationThemeId,
    paletteId: clean(themeSource.paletteId ?? themeSource.palette_id) as WeddingRsvpInvitationPaletteId,
    fontPairId: clean(themeSource.fontPairId ?? themeSource.font_pair_id) as WeddingRsvpInvitationFontPairId,
  };
  const normalizedTheme = weddingRsvpInvitationThemeTokens(theme) ? theme : { ...TEMPLATE_THEME[templateId] };
  if (!weddingRsvpInvitationThemeTokens(theme)) warnings.push("The unsupported theme combination was replaced with the template default.");
  const rawBlocks = Array.isArray(source.blocks) ? source.blocks.slice(0, WEDDING_RSVP_INVITATION_SITE_MAX_BLOCKS) : [];
  if (Array.isArray(source.blocks) && source.blocks.length > WEDDING_RSVP_INVITATION_SITE_MAX_BLOCKS) errors.push("The invitation site has more than 30 sections.");
  const blocks = rawBlocks.map(normalizeBlock);
  warnings.push(...blocks.flatMap((entry) => entry.warnings));
  const ids = new Set<string>();
  for (const entry of blocks) {
    if (ids.has(entry.block.id)) errors.push(`Section ID ${entry.block.id} is duplicated.`);
    ids.add(entry.block.id);
  }
  const rsvpCollectionEnabled = source.rsvpCollectionEnabled !== false && source.rsvp_collection_enabled !== false;
  const motion = source.motion === "lively" ? "lively" as const : "calm" as const;
  const rsvpCount = blocks.filter((entry) => entry.block.type === "rsvp").length;
  if (rsvpCollectionEnabled && rsvpCount !== 1) errors.push("RSVP collection requires exactly one RSVP section.");
  if (rsvpCount > 1) errors.push("Only one RSVP section is allowed.");
  const publicId = nullable(source.publicId ?? source.public_id, 128);
  if (publicId && !/^[a-z0-9_-]{24,128}$/i.test(publicId)) errors.push("The public invitation ID is invalid.");
  const publishedRevision = integer(source.publishedRevision ?? source.published_revision);
  if (status === "published" && (!publicId || publishedRevision === null)) errors.push("A published invitation needs a public ID and published revision.");
  const site: WeddingRsvpInvitationSiteState = {
    siteId, contractVersion: 1, weddingPlanId, responseWorkspaceId, templateId, status, revision,
    publishedRevision, publicId, theme: normalizedTheme, motion, rsvpCollectionEnabled,
    accessMode: source.accessMode === "recipient_only" ? "recipient_only" : "link",
    blocks: blocks.map((entry) => entry.block),
    publicationReceiptId: nullable(source.publicationReceiptId ?? source.publication_receipt_id, 180),
    priorPublishedRevision: integer(source.priorPublishedRevision ?? source.prior_published_revision),
    updatedAt: clean(source.updatedAt ?? source.updated_at, 50) || new Date(0).toISOString(),
    publishedAt: nullable(source.publishedAt ?? source.published_at, 50),
  };
  return { site: errors.some((error) => /missing its stable|missing its Wedding scope/i.test(error)) ? null : site, errors, warnings };
}

function cloneBlock(block: WeddingRsvpInvitationBlock): WeddingRsvpInvitationBlock {
  return structuredClone(block);
}

export function applyWeddingRsvpInvitationSiteCommand(
  site: WeddingRsvpInvitationSiteState,
  command: WeddingRsvpInvitationSiteCommand,
): WeddingRsvpInvitationSiteCommandResult {
  if (command.type === "set_theme") {
    if (!weddingRsvpInvitationThemeTokens(command.theme)) return { site, changed: false, notice: "Choose one of the tested invitation styles." };
    return { site: { ...site, theme: { ...command.theme } }, changed: JSON.stringify(site.theme) !== JSON.stringify(command.theme), notice: null };
  }
  if (command.type === "set_motion") return { site: { ...site, motion: command.motion }, changed: site.motion !== command.motion, notice: null };
  if (command.type === "add") {
    if (site.blocks.length >= WEDDING_RSVP_INVITATION_SITE_MAX_BLOCKS) return { site, changed: false, notice: "An invitation can have up to 30 sections." };
    if (site.blocks.some((item) => item.id === command.block.id)) return { site, changed: false, notice: "Choose a unique section ID." };
    if (command.block.type === "rsvp" && site.blocks.some((item) => item.type === "rsvp")) return { site, changed: false, notice: "An invitation can have only one RSVP section." };
    const after = command.afterBlockId ? site.blocks.findIndex((item) => item.id === command.afterBlockId) : site.blocks.length - 1;
    const position = Math.max(0, after + 1);
    return { site: { ...site, blocks: [...site.blocks.slice(0, position), cloneBlock(command.block), ...site.blocks.slice(position)] }, changed: true, notice: null };
  }
  const index = "blockId" in command ? site.blocks.findIndex((block) => block.id === command.blockId) : -1;
  if (command.type !== "reorder" && index < 0) return { site, changed: false, notice: "That section is no longer in this draft." };
  if (command.type === "move") {
    const target = command.direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= site.blocks.length) return { site, changed: false, notice: null };
    const blocks = [...site.blocks];
    [blocks[index], blocks[target]] = [blocks[target]!, blocks[index]!];
    return { site: { ...site, blocks }, changed: true, notice: null };
  }
  if (command.type === "reorder") {
    if (command.blockIds.length !== site.blocks.length || new Set(command.blockIds).size !== site.blocks.length) return { site, changed: false, notice: "The reordered sections did not match this draft." };
    const byId = new Map(site.blocks.map((block) => [block.id, block]));
    const blocks = command.blockIds.map((id) => byId.get(id));
    if (blocks.some((block) => !block)) return { site, changed: false, notice: "The reordered sections did not match this draft." };
    const changed = command.blockIds.some((id, position) => id !== site.blocks[position]?.id);
    return { site: changed ? { ...site, blocks: blocks as WeddingRsvpInvitationSiteState["blocks"] } : site, changed, notice: null };
  }
  const block = site.blocks[index]!;
  if (command.type === "remove") {
    if (block.type === "rsvp" && site.rsvpCollectionEnabled) return { site, changed: false, notice: "Turn off RSVP collection before removing the RSVP section." };
    return { site: { ...site, blocks: site.blocks.filter((item) => item.id !== block.id) }, changed: true, notice: null };
  }
  if (command.type === "duplicate") {
    if (block.type === "rsvp" || block.type === "unsupported") return { site, changed: false, notice: block.type === "rsvp" ? "An invitation can have only one RSVP section." : "Resolve this unsupported section before duplicating it." };
    if (site.blocks.length >= WEDDING_RSVP_INVITATION_SITE_MAX_BLOCKS) return { site, changed: false, notice: "An invitation can have up to 30 sections." };
    const newId = safeBlockId(command.newBlockId, "");
    if (!newId || site.blocks.some((item) => item.id === newId)) return { site, changed: false, notice: "Choose a unique section ID." };
    const duplicate = { ...cloneBlock(block), id: newId };
    const blocks = [...site.blocks.slice(0, index + 1), duplicate, ...site.blocks.slice(index + 1)];
    return { site: { ...site, blocks }, changed: true, notice: null };
  }
  if (block.type === "rsvp" && site.rsvpCollectionEnabled && !command.enabled) return { site, changed: false, notice: "Turn off RSVP collection before hiding the RSVP section." };
  if (block.type === "unsupported") return { site, changed: false, notice: "Resolve this unsupported section before enabling it." };
  if (block.enabled === command.enabled) return { site, changed: false, notice: null };
  const updatedBlock = { ...block, enabled: command.enabled } as WeddingRsvpInvitationBlock;
  const blocks = site.blocks.map((item) => item.id === block.id ? updatedBlock : item);
  return { site: { ...site, blocks }, changed: true, notice: null };
}

export function projectWeddingRsvpInvitationSite(
  site: WeddingRsvpInvitationSiteState,
  mode: "preview" | "public",
): { projection: WeddingRsvpInvitationPublicProjection | null; errors: string[] } {
  const normalized = normalizeWeddingRsvpInvitationSite(site);
  const errors = [...normalized.errors];
  if (!normalized.site) return { projection: null, errors };
  if (mode === "public" && normalized.site.status !== "published") errors.push("Only a published invitation can have a public projection.");
  if (normalized.site.blocks.some((block) => block.type === "unsupported")) errors.push("Resolve unsupported sections before publishing.");
  const blocks = normalized.site.blocks.filter((block): block is WeddingRsvpInvitationBlock => block.type !== "unsupported" && block.enabled);
  for (const block of blocks) {
    if ((block.type === "hero" || block.type === "photo") && block.content.assetRef && !block.content.decorative && !block.content.altText) errors.push(`Section ${block.id} needs alt text or an explicit decorative choice.`);
    if (block.type === "gallery" && block.content.images.some((image) => !image.decorative && !image.altText)) errors.push(`Section ${block.id} needs a description or an explicit decorative choice for every photo.`);
  }
  if (mode === "public" && blocks.some((block) => block.type === "hero" && /add a short welcome in your own words/i.test(block.content.introduction))) errors.push("Replace the welcome prompt with your own words before publishing.");
  if (mode === "public" && blocks.some((block) => block.type === "text" && block.content.paragraphs.some((paragraph) => /add the detail you want people to know/i.test(paragraph)))) errors.push("Replace the note prompt with your own words before publishing.");
  const theme = weddingRsvpInvitationThemeTokens(normalized.site.theme);
  if (!theme) errors.push("Choose a supported invitation style.");
  if (errors.length > 0 || !theme) return { projection: null, errors };
  const publicBlocks = blocks.map((block) => ({ ...cloneBlock(block), bindings: [] })) as WeddingRsvpInvitationBlock[];
  return { projection: {
    contractVersion: 1, publicId: mode === "public" ? normalized.site.publicId : null,
    revision: mode === "public" ? normalized.site.publishedRevision ?? normalized.site.revision : normalized.site.revision,
    templateId: normalized.site.templateId, motion: normalized.site.motion,
    theme, blocks: publicBlocks, footer: weddingRsvpInvitationFooterContract,
  }, errors: [] };
}

function stableValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stableValue);
  const source = record(value);
  if (Object.keys(source).length === 0) return value;
  return Object.fromEntries(Object.keys(source).sort().map((key) => [key, stableValue(source[key])]));
}

export function weddingRsvpInvitationSiteFingerprint(site: WeddingRsvpInvitationSiteState): string {
  const text = JSON.stringify(stableValue(site));
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv1a-${(hash >>> 0).toString(16).padStart(8, "0")}`;
}

export function weddingRsvpInvitationSiteToAfpSendInput(site: WeddingRsvpInvitationSiteState): SendAfpMessageInput {
  const fingerprint = weddingRsvpInvitationSiteFingerprint(site);
  return {
    id: `${site.siteId}:revision:${site.revision}:${fingerprint}`,
    thread_id: `wedding_rsvp_invitation_site:${site.responseWorkspaceId}`,
    from: "user://wedding-couple",
    to: ["agent://wedding-planning", "agent://knowledge-graph"],
    timestamp: site.updatedAt,
    type: "ledger",
    kind: "wedding_rsvp_invitation_site",
    subtype: site.status,
    content: {
      kind: "wedding_rsvp_invitation_site",
      contract_version: 1,
      site,
      fingerprint,
    },
    metadata: {
      template: "wedding_planning",
      weddingPlanId: site.weddingPlanId,
      responseWorkspaceId: site.responseWorkspaceId,
      approval_status: site.status,
      public_projection: site.status === "published",
      sends_invitation: false,
      creates_capability: false,
      model_calls: 0,
    },
    references: [
      { type: "wedding_plan", target: site.weddingPlanId, label: "Wedding plan" },
      { type: "response_workspace", target: site.responseWorkspaceId, label: "Wedding workspace" },
      ...(site.publicationReceiptId ? [{ type: "publication_receipt", target: site.publicationReceiptId, label: "Publication receipt" }] : []),
    ],
    supertags: ["template:wedding_planning", "event:wedding", "wedding_rsvp:invitation_site", "privacy:couple_only"],
    store_in_relational: true,
  };
}

export function weddingRsvpInvitationSiteFromAfpMessages(
  messages: readonly AfpMessage[] | null | undefined,
  responseWorkspaceId: string,
): WeddingRsvpInvitationSiteState | null {
  return (messages ?? []).flatMap((message) => {
    const content = record(message.content);
    if ((clean(message.kind) || clean(content.kind)) !== "wedding_rsvp_invitation_site") return [];
    const normalized = normalizeWeddingRsvpInvitationSite(content.site ?? content);
    if (!normalized.site || normalized.errors.length > 0 || normalized.site.responseWorkspaceId !== responseWorkspaceId) return [];
    return [normalized.site];
  }).sort((left, right) => right.revision - left.revision || Date.parse(right.updatedAt) - Date.parse(left.updatedAt))[0] ?? null;
}
