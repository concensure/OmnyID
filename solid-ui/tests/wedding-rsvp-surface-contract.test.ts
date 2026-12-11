import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");

test("RSVP has an invitation-site entry point and does not render guest operations", () => {
  const panels = read("src/components/WeddingWorkspaceContextPanels.tsx");
  const rsvpBlock = panels.slice(panels.indexOf('<Show when={activeMenu() === "rsvp"}>'));
  assert.match(rsvpBlock, /Create your invitation website/);
  assert.match(rsvpBlock, /#wedding-rsvp-invitation-site/);
  assert.doesNotMatch(rsvpBlock.slice(0, rsvpBlock.indexOf("</Show>")), /WeddingGuestOperationsCard/);
  const editor = read("src/components/WeddingRsvpInvitationSiteEditor.tsx");
  const publishing = read("src/components/WeddingRsvpPublishingPanel.tsx");
  assert.match(editor, /id="wedding-rsvp-invitation-site"/);
  assert.match(editor, /create household-specific protected RSVP links in the section above/);
  assert.match(editor, /This link shares your event website only/);
  assert.match(publishing, /Protected household links/);
  assert.match(publishing, /weddingRsvpInvitationProtectedLink/);
  assert.match(publishing, /Confirm and create link/);
});
