import assert from "node:assert/strict";
import test from "node:test";

import type { AfpMessage, SupertagMessagesResponse } from "@/lib/api";
import { weddingNeedToKnowContextToAfpMessage } from "@/lib/weddingNeedToKnowAfpProjectionState";
import {
  loadWeddingWorkspaceRefreshState,
  loadWeddingWorkspaceRefreshStateWithRecovery,
  weddingWorkspaceRefreshScopeMatches,
} from "@/lib/weddingWorkspaceRefreshState";
import { normalizeWeddingPlanningMetadata } from "@/lib/weddingPlanningTemplateState";

const metadata = normalizeWeddingPlanningMetadata({
  weddingPlanId: "wedding_plan:refresh",
  responseWorkspaceId: "response_workspace:refresh",
  sourceResponseId: "response:refresh",
  supertags: ["template:wedding_planning", "event:wedding"],
});

const contextMessage = weddingNeedToKnowContextToAfpMessage({
  metadata,
  planningContext: {
    dateOrSeason: "Spring 2027",
    location: "Melbourne VIC",
    guestCount: 70,
    budgetComfort: "Careful",
    topPriorities: ["food"],
    countryCode: "AU",
  },
  answeredLabels: ["Date/season: Spring 2027"],
  nextQuestionLabel: "Ready to generate recommendations.",
  readyForFirstRecommendations: true,
}, "2026-09-11T00:00:00.000Z") as AfpMessage;

test("loadWeddingWorkspaceRefreshState fetches wedding-tagged messages and scopes by workspace", async () => {
  const otherMessage = {
    ...contextMessage,
    id: "other-context",
    content: { ...contextMessage.content, response_workspace_id: "response_workspace:other" },
    metadata: { ...contextMessage.metadata, response_workspace_id: "response_workspace:other" },
  };
  const calls: Array<{ tags: string[]; opts: Record<string, unknown> | undefined }> = [];
  const loadMessages = async (tags: string[], opts?: Record<string, unknown>): Promise<SupertagMessagesResponse> => {
    calls.push({ tags, opts });
    return {
      tags,
      match: opts?.match === "all" ? "all" : "any",
      count: 2,
      messages: [otherMessage, contextMessage],
    };
  };

  const state = await loadWeddingWorkspaceRefreshState({
    signedIn: true,
    weddingPlanId: metadata.weddingPlanId,
    responseWorkspaceId: metadata.responseWorkspaceId,
    sourceResponseId: metadata.sourceResponseId,
    loadMessages,
  });

  assert.equal(state.status, "loaded");
  assert.equal(state.weddingPlanId, metadata.weddingPlanId);
  assert.equal(state.responseWorkspaceId, metadata.responseWorkspaceId);
  assert.equal(state.sourceResponseId, metadata.sourceResponseId);
  assert.equal(weddingWorkspaceRefreshScopeMatches(state, metadata), true);
  assert.equal(weddingWorkspaceRefreshScopeMatches(state, {
    weddingPlanId: metadata.weddingPlanId,
    responseWorkspaceId: "response_workspace:another",
  }), false);
  assert.equal(state.messageCount, 1);
  assert.deepEqual(state.messages.map((message) => message.id), [contextMessage.id]);
  assert.equal(state.persisted.hasPersistedData, true);
  assert.equal(state.persisted.contextItems[0]?.planningContext.location, "Melbourne VIC");
  assert.deepEqual(calls[0]?.tags, ["template:wedding_planning", "event:wedding"]);
  assert.equal(calls[0]?.opts?.match, "all");
  assert.equal(calls[0]?.opts?.offset, 0);
  assert.equal(calls[0]?.opts?.limit, 96);
  assert.equal(calls[0]?.opts?.expandHierarchy, true);
  assert.equal(state.pagination.hasMore, false);
  assert.equal(state.pagination.readiness, "oracle_ready");
});

test("workspace refresh rejects a message from another wedding plan even when its workspace id matches", async () => {
  const otherPlanMessage: AfpMessage = {
    ...contextMessage,
    id: "other-plan-context",
    content: { ...contextMessage.content, wedding_plan_id: "wedding_plan:other" },
    metadata: { ...contextMessage.metadata, weddingPlanId: "wedding_plan:other" },
  };

  const state = await loadWeddingWorkspaceRefreshState({
    signedIn: true,
    weddingPlanId: metadata.weddingPlanId,
    responseWorkspaceId: metadata.responseWorkspaceId,
    fallbackMessages: [otherPlanMessage],
    loadMessages: async () => ({
      tags: ["event:wedding"], match: "all", count: 1, messages: [otherPlanMessage],
    }),
  });

  assert.equal(state.messageCount, 0);
  assert.deepEqual(state.messages, []);
  assert.equal(state.persisted.hasPersistedData, false);
});

test("workspace refresh follows tag-query pages so guest and RSVP projections stay together", async () => {
  const secondMessage: AfpMessage = { ...contextMessage, id: "second-page-context" };
  const offsets: number[] = [];
  const loadMessages = async (tags: string[], opts?: Record<string, unknown>): Promise<SupertagMessagesResponse> => {
    const offset = Number(opts?.offset ?? 0);
    offsets.push(offset);
    return offset === 0
      ? { tags, match: "all", count: 192, limit: 96, offset, next_offset: 96, has_more: true, messages: [contextMessage] }
      : { tags, match: "all", count: 192, limit: 96, offset, has_more: false, messages: [secondMessage] };
  };

  const state = await loadWeddingWorkspaceRefreshState({
    signedIn: true,
    weddingPlanId: metadata.weddingPlanId,
    responseWorkspaceId: metadata.responseWorkspaceId,
    sourceResponseId: metadata.sourceResponseId,
    loadMessages,
  });

  assert.equal(state.status, "loaded");
  assert.deepEqual(offsets, [0, 96]);
  assert.deepEqual(state.messages.map((message) => message.id), [contextMessage.id, secondMessage.id]);
  assert.equal(state.pagination.hasMore, false);
  assert.equal(state.pagination.nextOffset, null);
  assert.equal(state.pagination.readiness, "oracle_ready");
});

test("workspace refresh recovers automatically from a transient first failure", async () => {
  let attempts = 0;
  const waits: number[] = [];
  const state = await loadWeddingWorkspaceRefreshStateWithRecovery({
    signedIn: true,
    weddingPlanId: metadata.weddingPlanId,
    responseWorkspaceId: metadata.responseWorkspaceId,
    retryDelaysMs: [25, 50],
    wait: async (delayMs) => { waits.push(delayMs); },
    loadMessages: async () => {
      attempts += 1;
      if (attempts === 1) throw new Error("transient gateway failure");
      return { tags: ["event:wedding"], match: "all", count: 1, messages: [contextMessage] };
    },
  });

  assert.equal(state.status, "loaded");
  assert.equal(attempts, 2);
  assert.deepEqual(waits, [25]);
  assert.equal(state.persisted.contextItems[0]?.planningContext.location, "Melbourne VIC");
});

test("workspace refresh remains fail-closed after bounded automatic attempts", async () => {
  let attempts = 0;
  const state = await loadWeddingWorkspaceRefreshStateWithRecovery({
    signedIn: true,
    weddingPlanId: metadata.weddingPlanId,
    responseWorkspaceId: metadata.responseWorkspaceId,
    retryDelaysMs: [0, 0],
    wait: async () => undefined,
    loadMessages: async () => {
      attempts += 1;
      throw new Error("persistent failure");
    },
  });

  assert.equal(state.status, "error");
  assert.equal(attempts, 3);
});

test("loadWeddingWorkspaceRefreshState merges canonical budget messages without duplicating the owner's copy", async () => {
  const budgetMessage: AfpMessage = {
    ...contextMessage,
    id: "budget-shared-1",
    subtype: "wedding_decision_selection",
    supertags: [...contextMessage.supertags, "wedding_budget"],
    content: {
      kind: "wedding_decision_selection",
      wedding_plan_id: metadata.weddingPlanId,
      response_workspace_id: metadata.responseWorkspaceId,
      artifact_id: "wedding-budget-allocation",
      artifact_kind: "budget_sheet",
      selected_option: { id: "total-budget", label: "A$20,000 total", cells: [] },
    },
  };
  const state = await loadWeddingWorkspaceRefreshState({
    signedIn: true,
    weddingPlanId: metadata.weddingPlanId,
    responseWorkspaceId: metadata.responseWorkspaceId,
    loadMessages: async () => ({
      tags: ["event:wedding"], match: "all", count: 3,
      messages: [contextMessage, budgetMessage, { ...budgetMessage, id: "stale-partner-budget-copy" }],
    }),
    loadBudgetMessages: async () => ({ tags: ["wedding_budget"], match: "all", count: 1, messages: [budgetMessage] }),
  });

  assert.equal(state.status, "loaded");
  assert.deepEqual(state.messages.map((message) => message.id), [contextMessage.id, budgetMessage.id]);
});

test("loadWeddingWorkspaceRefreshState replaces actor-local seating copies with the canonical seating ledger", async () => {
  const seatingMessage: AfpMessage = {
    ...contextMessage,
    id: "seating-shared-1",
    kind: "wedding_seating_optimization",
    subtype: "wedding_seating_optimization",
    supertags: [...contextMessage.supertags, "wedding_seating"],
    content: {
      ledger_kind: "wedding_seating_optimization",
      assignment_fingerprint: "guest-one:table-one",
      assignments: [{ personId: "guest-one", personLabel: "Guest One", tableId: "table-one", tableLabel: "Table One" }],
    },
  };
  const state = await loadWeddingWorkspaceRefreshState({
    signedIn: true,
    weddingPlanId: metadata.weddingPlanId,
    responseWorkspaceId: metadata.responseWorkspaceId,
    loadMessages: async () => ({
      tags: ["event:wedding"], match: "all", count: 3,
      messages: [contextMessage, seatingMessage, { ...seatingMessage, id: "stale-partner-seating-copy" }],
    }),
    loadSeatingMessages: async () => ({ tags: ["wedding_seating"], match: "all", count: 1, messages: [seatingMessage] }),
  });

  assert.equal(state.status, "loaded");
  assert.deepEqual(state.messages.map((message) => message.id), [contextMessage.id, seatingMessage.id]);
});

test("loadWeddingWorkspaceRefreshState skips backend fetch for guest mode", async () => {
  let called = false;
  const state = await loadWeddingWorkspaceRefreshState({
    signedIn: false,
    weddingPlanId: metadata.weddingPlanId,
    responseWorkspaceId: metadata.responseWorkspaceId,
    fallbackMessages: [contextMessage],
    loadMessages: async () => {
      called = true;
      throw new Error("should not fetch");
    },
  });

  assert.equal(called, false);
  assert.equal(state.status, "skipped");
  assert.equal(state.messageCount, 1);
  assert.equal(state.persisted.hasPersistedData, true);
});

test("loadWeddingWorkspaceRefreshState falls back to bootstrap messages on refresh failure", async () => {
  const state = await loadWeddingWorkspaceRefreshState({
    signedIn: true,
    weddingPlanId: metadata.weddingPlanId,
    responseWorkspaceId: metadata.responseWorkspaceId,
    fallbackMessages: [contextMessage],
    loadMessages: async () => {
      throw new Error("network unavailable");
    },
  });

  assert.equal(state.status, "error");
  assert.equal(state.messageCount, 1);
  assert.equal(state.persisted.hasPersistedData, true);
  assert.match(state.detail, /Could not refresh/);
});


test("shared task responsibilities enter only the exact wedding refresh scope", async () => {
  const scope = { weddingPlanId: "wedding_plan:refresh", responseWorkspaceId: "response_workspace:refresh" };
  const make = (id: string, workspace: string): AfpMessage => ({ ...contextMessage, id,
    kind: "wedding_helper_responsibility", content: { task_id: "venue", owner_label: "Riley" },
    metadata: { wedding_plan_id: scope.weddingPlanId, response_workspace_id: workspace },
  });
  const result = await loadWeddingWorkspaceRefreshState({ signedIn: true, ...scope,
    loadMessages: async () => ({ tags: [], match: "all", count: 0, messages: [] }),
    loadResponsibilities: async (requested) => {
      assert.deepEqual(requested, scope);
      return { tags: [], match: "all", count: 2, messages: [make("shared", scope.responseWorkspaceId), make("other", "response_workspace:other")] };
    },
  });
  assert.equal(result.status, "loaded");
  assert.deepEqual(result.messages.map(message => message.id), ["shared"]);
});


test("the latest shared assignment wins when partners save the same deterministic record ID", async () => {
  const scope = { weddingPlanId: "wedding_plan:refresh", responseWorkspaceId: "response_workspace:refresh" };
  const make = (owner: string, timestamp: string): AfpMessage => ({ ...contextMessage, id: "same-task-assignment",
    timestamp, kind: "wedding_helper_responsibility", content: { task_id: "venue", owner_label: owner },
    metadata: { wedding_plan_id: scope.weddingPlanId, response_workspace_id: scope.responseWorkspaceId },
  });
  const old = make("Alex", "2026-12-14T00:00:00Z");
  const recent = make("Riley", "2026-12-15T00:00:00Z");
  const result = await loadWeddingWorkspaceRefreshState({ signedIn: true, ...scope,
    loadMessages: async () => ({ tags: [], match: "all", count: 1, messages: [old] }),
    loadResponsibilities: async () => ({ tags: [], match: "all", count: 2, messages: [old, recent] }),
  });
  assert.equal(result.status, "loaded");
  assert.deepEqual(result.messages, [recent]);
});
