import assert from "node:assert/strict";
import test from "node:test";

import { inviteWeddingPartner } from "../src/lib/api.ts";

test("seating collaborator invitation sends an explicit least-privilege role", async () => {
  const priorFetch = globalThis.fetch;
  const priorWindow = globalThis.window;
  let body: Record<string, unknown> | null = null;
  Object.defineProperty(globalThis, "window", { configurable: true, value: { localStorage: { getItem: () => null }, sessionStorage: { getItem: () => null } } });
  globalThis.fetch = async (_input, init) => {
    body = JSON.parse(String(init?.body));
    return new Response(JSON.stringify({ invite_id: "one", invite_url: "https://example.test", delivered: true, expires_in_days: 7, expires_at: "2026-12-02T00:00:00Z", role: "seating_viewer" }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  try {
    await inviteWeddingPartner({ weddingPlanId: "plan-one", responseWorkspaceId: "workspace-one", email: "helper@example.com", role: "seating_viewer" });
  } finally {
    globalThis.fetch = priorFetch;
    Object.defineProperty(globalThis, "window", { configurable: true, value: priorWindow });
  }
  assert.deepEqual(body, { wedding_plan_id: "plan-one", response_workspace_id: "workspace-one", email: "helper@example.com", role: "seating_viewer" });
});
