import assert from "node:assert/strict";
import test from "node:test";

import type { AfpMessage, SendAfpMessageInput } from "@/lib/api";
import {
  applyWeddingRsvpInvitationSiteCommand,
  createWeddingRsvpInvitationSiteDraft,
  normalizeWeddingRsvpInvitationSite,
  prepareWeddingRsvpInvitationSiteRevision,
  projectWeddingRsvpInvitationSite,
  weddingRsvpInvitationFooterContract,
  weddingRsvpInvitationSiteFingerprint,
  weddingRsvpInvitationSiteFromAfpMessages,
  weddingRsvpInvitationSiteToAfpSendInput,
  weddingRsvpInvitationThemeTokens,
  type WeddingRsvpInvitationSiteState,
  type WeddingRsvpInvitationTemplateId,
} from "@/lib/weddingRsvpInvitationSiteState";

const metadata = {
  wedding_plan_id: "wedding_plan:rsvp-site-test",
  response_workspace_id: "response_workspace:rsvp-site-test",
};

const facts = {
  setupId: "wedding_rsvp_setup:test:ceremony",
  setupRevision: 4,
  coupleNames: "Alex & Sam",
  eventDate: "14 November 2027",
  eventTime: "3:00 pm",
  eventTimeZone: "Australia/Sydney",
  venueName: "Garden Hall",
  venueAddress: "10 Harbour Street, Sydney NSW",
  rsvpDeadline: "14 October 2027",
};

function afpMessage(input: SendAfpMessageInput): AfpMessage {
  return {
    id: input.id,
    thread_id: input.thread_id,
    from: input.from,
    to: input.to,
    timestamp: input.timestamp ?? "2027-01-01T00:00:00.000Z",
    type: input.type,
    kind: input.kind,
    subtype: input.subtype,
    supertags: input.supertags,
    content: input.content,
    metadata: input.metadata,
    references: input.references,
    views: [],
    attachments: [],
  };
}

function published(site: WeddingRsvpInvitationSiteState): WeddingRsvpInvitationSiteState {
  return {
    ...site,
    status: "published",
    publishedRevision: site.revision,
    publicId: "wQ6gSgY5knJ4fM7cX2vB9dRa",
    publicationReceiptId: "publication:rsvp-site-test:1",
    publishedAt: "2027-01-01T00:05:00.000Z",
  };
}

test("three research-tuned templates share one schema and exactly one RSVP section", () => {
  const expected: Record<WeddingRsvpInvitationTemplateId, { theme: string; palette: string; order: string[] }> = {
    eucalyptus: {
      theme: "modern_classic_garden",
      palette: "eucalyptus_ivory",
      order: ["hero", "details", "schedule", "map", "rsvp"],
    },
    editorial: {
      theme: "modern_minimal",
      palette: "editorial_ink",
      order: ["hero", "details", "text", "schedule", "rsvp", "photo"],
    },
    intimate: {
      theme: "soft_romantic",
      palette: "romantic_sage",
      order: ["hero", "photo", "details", "rsvp", "text"],
    },
  };

  for (const templateId of Object.keys(expected) as WeddingRsvpInvitationTemplateId[]) {
    const site = createWeddingRsvpInvitationSiteDraft(templateId, metadata, facts, "2027-01-01T00:00:00.000Z");
    assert.equal(site.siteId, "wedding_rsvp_invitation_site:wedding_plan:rsvp-site-test");
    assert.equal(site.templateId, templateId);
    assert.equal(site.theme.id, expected[templateId].theme);
    assert.equal(site.theme.paletteId, expected[templateId].palette);
    assert.deepEqual(site.blocks.map((block) => block.type), expected[templateId].order);
    assert.equal(site.blocks.filter((block) => block.type === "rsvp").length, 1);
    assert.equal(site.publicId, null);
    assert.equal(site.status, "draft");
    assert.equal(site.motion, "calm");
    assert.equal(site.weddingPlanId, metadata.wedding_plan_id);
    assert.equal(site.responseWorkspaceId, metadata.response_workspace_id);
    assert.doesNotMatch(JSON.stringify(site), /guest|household|capability_token|email/i);
  }
});

test("template facts remain source-bound and do not create guest or response authority", () => {
  const site = createWeddingRsvpInvitationSiteDraft("eucalyptus", metadata, facts, "2027-01-01T00:00:00.000Z");
  const details = site.blocks.find((block) => block.type === "details");
  assert.ok(details && details.type === "details");
  assert.equal(details.content.venueName, "Garden Hall");
  assert.equal(details.content.address, "10 Harbour Street, Sydney NSW");
  assert.ok(details.bindings.every((binding) => binding.mode === "bound" && binding.reviewState === "current"));
  assert.ok(details.bindings.every((binding) => binding.sourceId === facts.setupId && binding.sourceRevision === 4));

  const input = weddingRsvpInvitationSiteToAfpSendInput(site);
  assert.equal(input.kind, "wedding_rsvp_invitation_site");
  assert.equal(input.metadata?.approval_status, "draft");
  assert.equal(input.metadata?.sends_invitation, false);
  assert.equal(input.metadata?.creates_capability, false);
  assert.equal(input.metadata?.model_calls, 0);
  assert.ok(input.supertags?.includes("privacy:couple_only"));
});

test("theme registry accepts only matched accessible style combinations", () => {
  const tokens = weddingRsvpInvitationThemeTokens({
    id: "modern_classic_garden",
    paletteId: "dusty_blue_ivory",
    fontPairId: "classic_serif",
  });
  assert.equal(tokens?.background, "#fffdf8");
  assert.equal(tokens?.accentText, "#ffffff");
  assert.match(tokens?.displayFont ?? "", /Young Serif/);
  assert.equal(weddingRsvpInvitationThemeTokens({
    id: "soft_romantic",
    paletteId: "editorial_ink",
    fontPairId: "gentle_serif",
  }), null);
});

test("normalizer bounds content, rejects unsafe URLs and recovers unknown blocks without publishing them", () => {
  const site = createWeddingRsvpInvitationSiteDraft("editorial", metadata, facts, "2027-01-01T00:00:00.000Z");
  const raw = structuredClone(site) as unknown as Record<string, unknown>;
  const blocks = raw.blocks as Array<Record<string, unknown>>;
  const details = blocks.find((block) => block.type === "details")!;
  (details.content as Record<string, unknown>).accommodationLinks = [
    { label: "Safe hotel", url: "https://hotel.example/stay" },
    { label: "Bad link", url: "javascript:alert(1)" },
  ];
  blocks.push({ id: "future:block", type: "future_widget", enabled: true, content: { html: "<script>bad()</script>" } });

  const result = normalizeWeddingRsvpInvitationSite(raw);
  assert.ok(result.site);
  assert.equal(result.site?.blocks.at(-1)?.type, "unsupported");
  assert.ok(result.warnings.some((warning) => /unsupported type/i.test(warning)));
  const restoredDetails = result.site?.blocks.find((block) => block.type === "details");
  assert.ok(restoredDetails && restoredDetails.type === "details");
  assert.deepEqual(restoredDetails.content.accommodationLinks, [{ label: "Safe hotel", url: "https://hotel.example/stay" }]);

  const preview = projectWeddingRsvpInvitationSite(result.site!, "preview");
  assert.equal(preview.projection, null);
  assert.ok(preview.errors.some((error) => /unsupported sections/i.test(error)));
  assert.doesNotMatch(JSON.stringify(result.site), /<script>|javascript:/i);
});

test("normalizer enforces the RSVP singleton and bounded published identifiers", () => {
  const site = createWeddingRsvpInvitationSiteDraft("intimate", metadata, facts, "2027-01-01T00:00:00.000Z");
  const rsvp = site.blocks.find((block) => block.type === "rsvp")!;
  const duplicate = structuredClone(rsvp);
  duplicate.id = `${rsvp.id}:duplicate`;
  const duplicateResult = normalizeWeddingRsvpInvitationSite({ ...site, blocks: [...site.blocks, duplicate] });
  assert.ok(duplicateResult.errors.some((error) => /only one RSVP/i.test(error)));

  const invalidPublic = normalizeWeddingRsvpInvitationSite({
    ...site,
    status: "published",
    publicId: "couple-name",
    publishedRevision: 1,
  });
  assert.ok(invalidPublic.errors.some((error) => /public invitation ID is invalid/i.test(error)));
});

test("one pure command path supports button, keyboard and drag reorder without weakening RSVP rules", () => {
  const site = createWeddingRsvpInvitationSiteDraft("eucalyptus", metadata, facts, "2027-01-01T00:00:00.000Z");
  const rsvp = site.blocks.find((block) => block.type === "rsvp")!;
  const removeRsvp = applyWeddingRsvpInvitationSiteCommand(site, { type: "remove", blockId: rsvp.id });
  assert.equal(removeRsvp.changed, false);
  assert.match(removeRsvp.notice ?? "", /turn off RSVP collection/i);

  const map = site.blocks.find((block) => block.type === "map")!;
  const move = applyWeddingRsvpInvitationSiteCommand(site, { type: "move", blockId: map.id, direction: "up" });
  assert.equal(move.changed, true);
  assert.deepEqual(move.site.blocks.map((block) => block.type), ["hero", "details", "map", "schedule", "rsvp"]);

  const dragOrder = [rsvp.id, ...site.blocks.filter((block) => block.id !== rsvp.id).map((block) => block.id)];
  const reorder = applyWeddingRsvpInvitationSiteCommand(site, { type: "reorder", blockIds: dragOrder });
  assert.equal(reorder.changed, true);
  assert.equal(reorder.site.blocks[0]?.id, rsvp.id);

  const hero = site.blocks.find((block) => block.type === "hero")!;
  const duplicate = applyWeddingRsvpInvitationSiteCommand(site, {
    type: "duplicate",
    blockId: hero.id,
    newBlockId: `${site.siteId}:block:hero:2`,
  });
  assert.equal(duplicate.changed, true);
  assert.equal(duplicate.site.blocks[1]?.id, `${site.siteId}:block:hero:2`);
  const duplicateRsvp = applyWeddingRsvpInvitationSiteCommand(site, {
    type: "duplicate",
    blockId: rsvp.id,
    newBlockId: `${site.siteId}:block:rsvp:2`,
  });
  assert.equal(duplicateRsvp.changed, false);
  assert.match(duplicateRsvp.notice ?? "", /only one RSVP/i);
  const textBlock = {
    id: `${site.siteId}:block:text:new`, type: "text" as const, enabled: true,
    content: { heading: "Travel note", paragraphs: ["Allow extra time."], presentation: "paragraphs" as const, links: [] },
    bindings: [], presentation: { align: "left" as const, tone: "plain" as const },
  };
  const added = applyWeddingRsvpInvitationSiteCommand(site, { type: "add", block: textBlock, afterBlockId: hero.id });
  assert.equal(added.changed, true);
  assert.equal(added.site.blocks[1]?.id, textBlock.id);
});

test("public projection is revisioned, sanitised and always appends the immutable footer contract", () => {
  const draft = createWeddingRsvpInvitationSiteDraft("eucalyptus", metadata, facts, "2027-01-01T00:00:00.000Z");
  const draftPublic = projectWeddingRsvpInvitationSite(draft, "public");
  assert.equal(draftPublic.projection, null);
  assert.ok(draftPublic.errors.some((error) => /only a published invitation/i.test(error)));

  const site = published(draft);
  const hero = site.blocks.find((block) => block.type === "hero");
  if (hero?.type === "hero") hero.content.introduction = "We are delighted to celebrate together.";
  const result = projectWeddingRsvpInvitationSite(site, "public");
  assert.deepEqual(result.errors, []);
  assert.equal(result.projection?.publicId, site.publicId);
  assert.equal(result.projection?.revision, site.publishedRevision);
  assert.equal(result.projection?.templateId, "eucalyptus");
  assert.deepEqual(result.projection?.footer, weddingRsvpInvitationFooterContract);
  assert.equal(result.projection?.footer.label, "Made with OmnyID Weddings");
  assert.equal(result.projection?.footer.logoAsset, "/wedding/assets/logo/omnyid-logo.png");
  assert.doesNotMatch(JSON.stringify(result.projection), /wedding_plan_id|response_workspace_id|publicationReceipt/i);
  assert.doesNotMatch(JSON.stringify(result.projection), /wedding_rsvp_setup:test:ceremony/i);
  assert.ok(result.projection?.blocks.every((block) => block.bindings.length === 0));
});

test("revision preparation refuses stale partner saves and advances an exact revision once", () => {
  const draft = createWeddingRsvpInvitationSiteDraft("eucalyptus", metadata, facts, "2027-01-01T00:00:00.000Z");
  const saved = prepareWeddingRsvpInvitationSiteRevision(draft, 0, 0, "2027-01-01T00:01:00.000Z");
  assert.equal(saved.conflict, false);
  assert.equal(saved.site?.revision, 1);
  assert.equal(saved.site?.updatedAt, "2027-01-01T00:01:00.000Z");

  const stale = prepareWeddingRsvpInvitationSiteRevision({ ...draft, revision: 2 }, 1, 2);
  assert.equal(stale.site, null);
  assert.equal(stale.conflict, true);
  assert.match(stale.notice ?? "", /newer invitation draft/i);
});

test("photo assets require bounded references and meaningful alt handling before projection", () => {
  const site = createWeddingRsvpInvitationSiteDraft("intimate", metadata, facts, "2027-01-01T00:00:00.000Z");
  const photo = site.blocks.find((block) => block.type === "photo");
  assert.ok(photo && photo.type === "photo");
  if (!photo || photo.type !== "photo") return;
  photo.content.assetRef = "public_wedding_asset:rsvp-site-test:photo-1";
  const invalid = projectWeddingRsvpInvitationSite(site, "preview");
  assert.equal(invalid.projection, null);
  assert.ok(invalid.errors.some((error) => /needs alt text/i.test(error)));
  photo.content.altText = "Alex and Sam walking through the garden";
  const valid = projectWeddingRsvpInvitationSite(site, "preview");
  assert.ok(valid.projection);
});

test("gallery is capped, sanitised and needs alt text while publication blocks unedited prompts", () => {
  const site = createWeddingRsvpInvitationSiteDraft("eucalyptus", metadata, facts, "2027-01-01T00:00:00.000Z");
  const hero = site.blocks.find((block) => block.type === "hero")!;
  if (hero.type === "hero") hero.content.introduction = "A personal welcome.";
  const text = site.blocks.find((block) => block.type === "text");
  if (text?.type === "text") text.content.paragraphs = ["A personal note."];
  const added = applyWeddingRsvpInvitationSiteCommand(site, { type: "add", block: {
    id: `${site.siteId}:block:gallery:test`, type: "gallery", enabled: true, bindings: [], presentation: { align: "left", tone: "plain" },
    content: { heading: "Photos", images: [{ assetRef: "public_wedding_asset:gallery-photo-1", altText: null, decorative: false, caption: null }] },
  } });
  assert.equal(added.changed, true);
  assert.ok(projectWeddingRsvpInvitationSite(added.site, "preview").errors.some((error) => /gallery.*description/i.test(error)));
  const gallery = added.site.blocks.find((block) => block.type === "gallery");
  assert.ok(gallery?.type === "gallery");
  if (gallery?.type === "gallery") gallery.content.images[0]!.altText = "Friends laughing at sunset";
  const projection = projectWeddingRsvpInvitationSite(published(added.site), "public");
  assert.equal(projection.projection?.motion, "calm");
  assert.ok(projection.projection?.blocks.some((block) => block.type === "gallery"));
  assert.equal(applyWeddingRsvpInvitationSiteCommand(added.site, { type: "set_motion", motion: "lively" }).site.motion, "lively");
});

test("AFP round-trip restores only the latest exact Wedding workspace revision", () => {
  const first = createWeddingRsvpInvitationSiteDraft("eucalyptus", metadata, facts, "2027-01-01T00:00:00.000Z");
  const second = { ...first, revision: 2, updatedAt: "2027-01-02T00:00:00.000Z" };
  const foreign = createWeddingRsvpInvitationSiteDraft("editorial", {
    wedding_plan_id: "wedding_plan:foreign",
    response_workspace_id: "response_workspace:foreign",
  }, facts, "2027-01-03T00:00:00.000Z");
  const restored = weddingRsvpInvitationSiteFromAfpMessages([
    afpMessage(weddingRsvpInvitationSiteToAfpSendInput(first)),
    afpMessage(weddingRsvpInvitationSiteToAfpSendInput(foreign)),
    afpMessage(weddingRsvpInvitationSiteToAfpSendInput(second)),
  ], metadata.response_workspace_id);
  assert.equal(restored?.revision, 2);
  assert.equal(restored?.templateId, "eucalyptus");
  assert.equal(restored?.responseWorkspaceId, metadata.response_workspace_id);
});

test("fingerprint is stable across object key order and changes with material content", () => {
  const site = createWeddingRsvpInvitationSiteDraft("eucalyptus", metadata, facts, "2027-01-01T00:00:00.000Z");
  const reordered = Object.fromEntries(Object.entries(site).reverse()) as WeddingRsvpInvitationSiteState;
  assert.equal(weddingRsvpInvitationSiteFingerprint(site), weddingRsvpInvitationSiteFingerprint(reordered));
  assert.notEqual(weddingRsvpInvitationSiteFingerprint(site), weddingRsvpInvitationSiteFingerprint({ ...site, revision: 2 }));
});


test("recipient-only access persists through site normalization", () => {
  const draft = createWeddingRsvpInvitationSiteDraft("eucalyptus", metadata, facts, "2027-01-01T00:00:00.000Z");
  const result = normalizeWeddingRsvpInvitationSite({...draft,accessMode:"recipient_only"});
  assert.equal(result.site?.accessMode,"recipient_only");
});
