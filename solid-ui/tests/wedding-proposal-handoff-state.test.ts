import assert from "node:assert/strict";
import test from "node:test";

import {
  importWeddingProposalHandoff,
  readWeddingProposalHandoff,
  WEDDING_PROPOSAL_HANDOFF_KEY,
} from "../src/lib/weddingProposalHandoffState.ts";
import { normalizeWeddingPlanningMetadata } from "../src/lib/weddingPlanningTemplateState.ts";

class MemoryStorage {
  private readonly values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
  removeItem(key: string) { this.values.delete(key); }
  setItem(key: string, value: string) { this.values.set(key, value); }
}

const handoff = {
  version: 1,
  prepared_at: "2026-11-20T02:00:00.000Z",
  proposal_window: "Summer 2027",
  location_count: 3,
  photographer_planned: true,
  backup_planned: true,
  checklist_complete: false,
};

test("proposal answer parser accepts only the bounded redacted handoff", () => {
  const storage = new MemoryStorage();
  storage.setItem(WEDDING_PROPOSAL_HANDOFF_KEY, JSON.stringify(handoff));
  assert.deepEqual(readWeddingProposalHandoff(storage as unknown as Storage, new Date("2026-11-26T00:00:00Z")), {
    version: 1,
    preparedAt: handoff.prepared_at,
    proposalWindow: "Summer 2027",
    locationCount: 3,
    photographerPlanned: true,
    backupPlanned: true,
    checklistComplete: false,
  });
});

test("proposal answer is saved to the selected account ledger before browser consumption", async () => {
  const storage = new MemoryStorage();
  storage.setItem(WEDDING_PROPOSAL_HANDOFF_KEY, JSON.stringify(handoff));
  const saved: unknown[] = [];
  const status = await importWeddingProposalHandoff({
    storage: storage as unknown as Storage,
    metadata: normalizeWeddingPlanningMetadata({
      weddingPlanId: "wedding_plan:account-a",
      responseWorkspaceId: "response_workspace:account-a",
      sourceResponseId: null,
      supertags: ["wedding", "wedding_plan"],
    }),
    saveProjection: async (message) => { saved.push(message); return { message_id: message.id }; },
    now: new Date("2026-11-26T00:00:00Z"),
  });
  assert.equal(status, "imported");
  assert.equal(storage.getItem(WEDDING_PROPOSAL_HANDOFF_KEY), null);
  const message = saved[0] as { content: Record<string, unknown>; metadata: Record<string, unknown> };
  assert.equal(message.metadata.account_scoped, true);
  assert.equal(message.metadata.responseWorkspaceId, "response_workspace:account-a");
  assert.equal("ring_budget" in message.content, false);
  assert.deepEqual(message.content.excluded_private_fields, ["ring_budget", "proposal_notes", "names", "contact_list"]);
});

test("failed account save preserves the one-time proposal answer for retry", async () => {
  const storage = new MemoryStorage();
  storage.setItem(WEDDING_PROPOSAL_HANDOFF_KEY, JSON.stringify(handoff));
  await assert.rejects(importWeddingProposalHandoff({
    storage: storage as unknown as Storage,
    metadata: normalizeWeddingPlanningMetadata({ weddingPlanId: "plan", responseWorkspaceId: "workspace", supertags: [] }),
    saveProjection: async () => { throw new Error("offline"); },
    now: new Date("2026-11-26T00:00:00Z"),
  }));
  assert.notEqual(storage.getItem(WEDDING_PROPOSAL_HANDOFF_KEY), null);
});
