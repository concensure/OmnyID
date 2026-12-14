import test from "node:test";
import assert from "node:assert/strict";
import { decisionTopics, topicMatches } from "../src/lib/weddingDecisionTopics";
import { customPlanDecisionToAfpSendInput, decisionPlanEditStateFromMessages, newCustomPlanDecision, notApplicableDecisionIds } from "../src/lib/decisionPlanEditState";

test("topic identity is explicit; search aliases never merge or exclude vendors and independent music", () => {
  assert.equal(new Set(decisionTopics.map(topic => topic.id)).size, decisionTopics.length);
  const id = "coverage-topic:reception-music";
  const items = [
    { id: "generated", title: "Music", actionMetadata: { coverage_topic_id: id } },
    { id: "causal", title: "Follow up", parentDecisionId: "generated" },
    { id: "dj", title: "Reception music", actionMetadata: { vendor_lead_time_category_id: "dj" } },
    { id: "coverage-topic:ceremony-songs", title: "Songs" },
  ];
  assert.equal(topicMatches(items[2], id), false);
  const hidden = notApplicableDecisionIds({ customDecisions: [], applicability: [{ decisionId: id, title: "Music", state: "not_applicable", affectedDecisionIds: [], affectedDecisionTitles: [], changedAt: "2026-12-15T00:00:00Z" }] }, items);
  assert.deepEqual([...hidden].sort(), [id, "generated", "causal"].sort());
});

test("completion evidence replays in the exact plan and survives reopening and out-of-order messages", () => {
  const scope = { kind: "wedding" as const, key: "couple-a:plan-a", accountId: "couple-a" };
  const completed = { ...newCustomPlanDecision({ title: "First dance", nowIso: "2026-12-15T01:00:00Z" }), id: "coverage-topic:first-dance", status: "completed" as const, completionNote: "Song chosen; venue confirmed playback.", completedAt: "2026-12-15T01:00:00Z" };
  const reopened = { ...completed, status: "open" as const, changedAt: "2026-12-15T02:00:00Z" };
  const messages = [reopened, completed].map(decision => { const send = customPlanDecisionToAfpSendInput(scope, decision); return { kind: send.kind!, subtype: send.subtype!, content: send.content! }; });
  const state = decisionPlanEditStateFromMessages(messages, scope);
  assert.equal(state.customDecisions.length, 1);
  assert.equal(state.customDecisions[0].status, "open");
  assert.equal(state.customDecisions[0].completionNote, completed.completionNote);
  assert.equal(state.customDecisions[0].completedAt, completed.completedAt);
  assert.equal(decisionPlanEditStateFromMessages(messages, { ...scope, key: "couple-b:plan-b" }).customDecisions.length, 0);
  assert.equal((messages[0].content as Record<string, unknown>).suggested_next_task_requires_approval, true);
});
