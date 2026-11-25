import assert from "node:assert/strict";
import test from "node:test";

import { setWeddingLocalAccountScope } from "../src/lib/weddingLocalAccountScope";
import {
  consumeWeddingAssistantWorkspaceCommand,
  stageWeddingAssistantWorkspaceCommand,
  weddingAssistantWorkspaceCommand,
} from "../src/lib/weddingAssistantWorkspaceCommandState";
import { weddingAssistantDirectWorkspaceAction } from "../src/lib/weddingAssistantApi";

function memoryStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() { return values.size; },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => { values.delete(key); },
    setItem: (key, value) => { values.set(key, value); },
  };
}

test("assistant commands navigate and reorder known Wedding cards", () => {
  assert.deepEqual(weddingAssistantWorkspaceCommand("Open the decision card")?.command, {
    kind: "focus_home_card",
    sectionId: "decision_focus",
  });
  assert.deepEqual(weddingAssistantWorkspaceCommand("Move photos above the decision card")?.command, {
    kind: "reorder_home_card",
    sectionId: "photos",
    placement: "before",
    relativeTo: "decision_focus",
  });
  assert.equal(weddingAssistantWorkspaceCommand("Show me the database schema"), null);
});

test("assistant commands prepare an image picker and unsaved seating placement", () => {
  assert.equal(weddingAssistantWorkspaceCommand("Add an image card to Today")?.command.kind, "add_home_photo");
  assert.deepEqual(weddingAssistantWorkspaceCommand("Seat Alice Nguyen at Table 4 chair 2")?.command, {
    kind: "prepare_seating_assignment",
    guestLabel: "Alice Nguyen",
    tableLabel: "Table 4",
    seatLabel: "2",
  });
});

test("ordinary navigation is deterministic and does not need model execution", () => {
  assert.equal(weddingAssistantDirectWorkspaceAction("I cannot find budget")?.action.target, "budget");
  assert.equal(weddingAssistantDirectWorkspaceAction("Open the seating plan")?.action.target, "seating");
  assert.equal(weddingAssistantDirectWorkspaceAction("Show the vendor finder")?.action.target, "response_queue");
});

test("staged commands cannot cross authenticated account scopes", () => {
  const storage = memoryStorage();
  setWeddingLocalAccountScope("couple-a");
  stageWeddingAssistantWorkspaceCommand("home", { kind: "add_home_photo" }, storage);
  setWeddingLocalAccountScope("couple-b");
  assert.equal(consumeWeddingAssistantWorkspaceCommand("home", ["add_home_photo"], storage), null);
  setWeddingLocalAccountScope("couple-a");
  assert.equal(consumeWeddingAssistantWorkspaceCommand("home", ["add_home_photo"], storage)?.command.kind, "add_home_photo");
  assert.equal(consumeWeddingAssistantWorkspaceCommand("home", ["add_home_photo"], storage), null);
  setWeddingLocalAccountScope(null);
});
