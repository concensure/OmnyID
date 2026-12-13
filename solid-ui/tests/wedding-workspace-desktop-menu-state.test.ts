import assert from "node:assert/strict";
import test from "node:test";

import { weddingWorkspaceMenuItemsForEmail, weddingWorkspaceMoreItemsForEmail } from "@/lib/weddingWorkspaceDesktopMenuState";
import { WEDDING_WORKSPACE_RAIL_MENU_ITEMS } from "@/lib/weddingWorkspaceRailMenuState";

test("setup checks are hidden from couple accounts", () => {
  assert.equal(weddingWorkspaceMoreItemsForEmail("couple@example.test").some((item) => item.id === "advanced"), false);
  assert.equal(weddingWorkspaceMoreItemsForEmail(null).some((item) => item.id === "advanced"), false);
});

test("setup checks remain available to the allowlisted operator", () => {
  assert.equal(weddingWorkspaceMoreItemsForEmail(" CONCENSURE@GMAIL.COM ").some((item) => item.id === "advanced"), true);
});

test("primary navigation exposes RSVP and photo-style Memories entries for couples and operators", () => {
  assert.deepEqual(weddingWorkspaceMenuItemsForEmail("couple@example.test").map((item) => item.id), ["home", "people", "rsvp", "plan", "budget", "response_queue", "memories"]);
  assert.deepEqual(weddingWorkspaceMenuItemsForEmail("CONCENSURE@GMAIL.COM").map((item) => item.id), ["home", "people", "rsvp", "plan", "budget", "response_queue", "memories"]);
  assert.equal(weddingWorkspaceMenuItemsForEmail("couple@example.test").find((item) => item.id === "memories")?.icon, "photo");
  assert.deepEqual(weddingWorkspaceMoreItemsForEmail("couple@example.test").map((item) => item.id), ["registry", "documents"]);
  assert.deepEqual(WEDDING_WORKSPACE_RAIL_MENU_ITEMS.map((item) => item.menu), ["home", "people", "rsvp", "plan", "budget", "response_queue", "memories"]);
});
