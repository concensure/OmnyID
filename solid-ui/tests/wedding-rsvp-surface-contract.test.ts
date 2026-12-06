import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");

test("RSVP has an invitation-site entry point and does not render guest operations", () => {
  const panels = read("src/components/WeddingWorkspaceContextPanels.tsx");
  const rsvpBlock = panels.slice(panels.indexOf('<Show when={activeMenu() === "rsvp"}>'));
  assert.match(rsvpBlock, /create website/);
  assert.match(rsvpBlock, /#wedding-rsvp-invitation-site/);
  assert.doesNotMatch(rsvpBlock.slice(0, rsvpBlock.indexOf("</Show>")), /WeddingGuestOperationsCard/);
  assert.match(read("src/components/WeddingRsvpInvitationSiteEditor.tsx"), /id="wedding-rsvp-invitation-site"/);
});
