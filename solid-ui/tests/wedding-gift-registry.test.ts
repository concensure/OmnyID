import assert from "node:assert/strict";
import test from "node:test";
import { createWeddingRsvpInvitationSiteDraft, normalizeWeddingRsvpInvitationSite } from "@/lib/weddingRsvpInvitationSiteState";
import { applyGiftDraft, readGiftDraft, GIFT_MODES, giftLinkError, giftWording } from "@/lib/weddingGiftRegistryState";

test("all gift modes survive the existing invitation contract without changing other sections", () => {
  const site = createWeddingRsvpInvitationSiteDraft("editorial");
  for (const mode of GIFT_MODES) {
    const next = applyGiftDraft(site, { mode, heading: "Gifts", message: giftWording(mode)[0], links: [{ label: "Our fund", url: "https://example.com/gifts" }] });
    assert.deepEqual(next.blocks.slice(0, site.blocks.length), site.blocks);
    assert.deepEqual(next.theme, site.theme);
    assert.equal(readGiftDraft(normalizeWeddingRsvpInvitationSite(next).site!).mode, mode);
    assert.equal(next.publishedRevision, site.publishedRevision);
    const repeated = applyGiftDraft(next, { ...readGiftDraft(next), mode: "no_gifts" });
    assert.equal(repeated.blocks.length, next.blocks.length);
    assert.deepEqual(readGiftDraft(repeated).links, []);
  }
});
test("gift links reject unsafe destinations and incomplete buttons", () => {
  for (const url of ["javascript:alert(1)", "http://example.com", "https://user:secret@example.com", "https://localhost", "https://127.0.0.1", "https://10.0.0.1", "https://192.168.0.1", "https://[::1]"]) assert.ok(giftLinkError([{ label: "Gift", url }]));
  assert.ok(giftLinkError([{ label: "", url: "https://example.com" }]));
  assert.equal(giftLinkError([{ label: "Registry", url: "https://example.com/registry" }]), null);
  assert.ok(giftLinkError(Array.from({ length: 9 }, () => ({ label: "Gift", url: "https://example.com" }))));
});
test("gift adapter preserves capacity and requires a visible message", () => {
  const site = createWeddingRsvpInvitationSiteDraft("intimate");
  const draft = { mode: "registry" as const, heading: "Gifts", message: "Thank you", links: [] };
  assert.throws(() => applyGiftDraft({ ...site, blocks: Array.from({ length: 30 }, () => site.blocks[0]) }, draft), /30 sections/);
  assert.throws(() => applyGiftDraft(site, { ...draft, message: " " }), /message/);
});

