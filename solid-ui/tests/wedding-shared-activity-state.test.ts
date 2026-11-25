import assert from "node:assert/strict";
import test from "node:test";

import type { AfpMessage } from "../src/lib/api";
import { buildWeddingSharedActivity, weddingSharedActivitySince } from "../src/lib/weddingSharedActivityState";

function message(id: string, kind: string, actorUserId: string, timestamp: string, overrides: Record<string, unknown> = {}): AfpMessage {
  return {
    id,
    thread_id: `thread:${id}`,
    from: "system://wedding-planning",
    to: ["agent://wedding-planning"],
    timestamp,
    type: "ledger",
    kind,
    subtype: kind,
    content: { markdown: "Private narrative must not be projected" },
    views: [], attachments: [], references: [], supertags: ["event:wedding"],
    metadata: {
      weddingPlanId: "plan-1",
      responseWorkspaceId: "workspace-1",
      ownerUserId: "owner-1",
      actorUserId,
      ...overrides,
    },
  };
}

test("shared activity is content-light, actor-aware and newest first", () => {
  const rows = buildWeddingSharedActivity({
    messages: [
      message("budget", "wedding_budget_allocation", "owner-1", "2026-11-24T09:00:00.000Z"),
      message("seat", "wedding_seating_optimization", "partner-1", "2026-11-24T10:00:00.000Z"),
    ],
    weddingPlanId: "plan-1",
    responseWorkspaceId: "workspace-1",
    currentUserId: "owner-1",
  });
  assert.deepEqual(rows.map((row) => [row.id, row.actorLabel, row.objectLabel]), [
    ["seat", "Your partner", "the seating plan"],
    ["budget", "You", "the Wedding budget"],
  ]);
  assert.equal(JSON.stringify(rows).includes("Private narrative"), false);
});

test("shared activity rejects other scopes, actorless records and unknown event kinds", () => {
  const rows = buildWeddingSharedActivity({
    messages: [
      message("wrong-workspace", "wedding_seating_optimization", "partner-1", "2026-11-24T10:00:00.000Z", { responseWorkspaceId: "workspace-2" }),
      message("actorless", "wedding_seating_optimization", "", "2026-11-24T10:00:00.000Z"),
      message("unknown", "personal_diary", "owner-1", "2026-11-24T10:00:00.000Z"),
    ],
    weddingPlanId: "plan-1",
    responseWorkspaceId: "workspace-1",
    currentUserId: "owner-1",
  });
  assert.deepEqual(rows, []);
});

test("catch-up cursor changes only per-account read presentation", () => {
  const rows = buildWeddingSharedActivity({
    messages: [
      message("new", "wedding_task_assignment", "partner-1", "2026-11-24T11:00:00.000Z"),
      message("old", "wedding_budget_allocation", "owner-1", "2026-11-24T09:00:00.000Z"),
    ],
    weddingPlanId: "plan-1",
    responseWorkspaceId: "workspace-1",
  });
  assert.deepEqual(weddingSharedActivitySince(rows, "2026-11-24T10:00:00.000Z").map((row) => row.id), ["new"]);
  assert.equal(rows.length, 2);
});
