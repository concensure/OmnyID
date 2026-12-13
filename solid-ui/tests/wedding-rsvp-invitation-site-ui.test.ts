import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

import { normalizeWeddingRsvpKeyRecovery } from "../src/lib/weddingRsvpCoupleKeys.ts";
import { weddingRsvpInvitationProtectedLink } from "../src/lib/weddingRsvpCapabilityApi.ts";

const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");

test("published invitation links keep household authority only in the URL fragment", () => {
  const link = weddingRsvpInvitationProtectedLink("abcdefghijklmnopqrstuvwx", "secret-token", "household:one", "https://omnyid.com");
  assert.equal(link, "https://omnyid.com/wedding/invite/abcdefghijklmnopqrstuvwx?g=household%3Aone#secret-token");
  assert.doesNotMatch(link.split("#")[0]!, /secret-token/);
  assert.equal(weddingRsvpInvitationProtectedLink("couple-name", "secret-token", null, "https://omnyid.com"), "https://omnyid.com/workspace/rsvp.html#secret-token");
});

test("recoverable RSVP key records remain wrapped and scope-bound", () => {
  const record = normalizeWeddingRsvpKeyRecovery({
    kind: "wedding_rsvp_key_recovery", contract_version: 1, status: "ready",
    response_workspace_id: "workspace:one", key_id: "wedding-rsvp-key", public_key_hex: "ab".repeat(32),
    created_at: "2027-01-01T00:00:00Z", iterations: 310000, salt: "salt", iv: "iv",
    wrapped_private_key: "ciphertext", verification_digest: "digest",
  });
  assert.equal(record?.wrappedPrivateKey, "ciphertext");
  assert.equal(record?.responseWorkspaceId, "workspace:one");
  assert.equal(normalizeWeddingRsvpKeyRecovery({ kind: "wedding_rsvp_key_recovery", contract_version: 1, status: "draft" }), null);
});

test("the public renderer is fixed-schema, first-party and owns its immutable footer", () => {
  const html = read("../wedding/invite/index.html");
  const renderer = read("../wedding/assets/js/invitation-render-core.js");
  assert.match(html, /class="omnyid-footer"/);
  assert.match(html, /<noscript>/);
  assert.match(html, /Made with <a href="\/wedding\/index\.html">OmnyID Weddings/);
  assert.doesNotMatch(renderer, /innerHTML|outerHTML|insertAdjacentHTML|eval\(/);
  assert.match(renderer, /textContent = text/);
  assert.match(renderer, /\/workspace\/rsvp\.html\?site=/);
  assert.match(renderer, /public_wedding_asset:/);
  assert.match(renderer, /dataset\.invitationTemplate/);
  assert.match(renderer, /Add to calendar/);
  assert.match(renderer, /block\.type === "gallery"/);
});

test("the Solid editor exposes add, remove, drag and keyboard-equivalent movement", () => {
  const editor = read("src/components/WeddingRsvpInvitationSiteEditor.tsx");
  assert.match(editor, /Add a section/);
  assert.match(editor, /draggable=/);
  assert.match(editor, />Move up</);
  assert.match(editor, />Move down</);
  assert.match(editor, />Remove</);
  assert.match(editor, /metadata removed/i);
  assert.match(editor, /Choose up to eight photos/);
  assert.match(editor, /Motion/);
  assert.match(editor, /Save draft/);
  assert.match(editor, />Publish</);
});

test("the RSVP view shows every invitation starter before a couple has a saved site", () => {
  const context = read("src/components/WeddingWorkspaceContextPanels.tsx");
  const catalog = read("src/lib/weddingRsvpInvitationSiteState.ts");
  assert.match(context, /Your invitation website starts here/);
  assert.match(context, /WeddingRsvpInvitationTemplateGallery/);
  assert.match(read("src/components/WeddingRsvpInvitationTemplateGallery.tsx"), /Invitation website starters/);
  assert.match(context, /No AI-written copy, autoplay audio or external visual embeds/);
  assert.match(catalog, /label: "The Letter"/);
  assert.match(catalog, /label: "The Issue"/);
  assert.match(catalog, /label: "The Ticket"/);
});

test("the three public starters have distinct first-party visual treatment and reduced-motion support", () => {
  const styles = read("../wedding/assets/css/invitation.css");
  assert.match(styles, /data-invitation-template="eucalyptus"/);
  assert.match(styles, /data-invitation-template="editorial"/);
  assert.match(styles, /data-invitation-template="intimate"/);
  assert.match(styles, /prefers-reduced-motion: reduce/);
  assert.match(styles, /data-invitation-motion="lively"/);
  assert.match(styles, /young-serif-latin\.woff2/);
  assert.doesNotMatch(styles, /fonts\.googleapis\.com|fonts\.gstatic\.com/);
  assert.doesNotMatch(styles, /https?:\/\//);
});
