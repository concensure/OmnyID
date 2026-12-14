import test from "node:test";
import assert from "node:assert/strict";
import { applyDecisionApplicability, decisionApplicabilityToAfpSendInput, decisionPlanEditStateFromMessages, notApplicableDecisionIds } from "../src/lib/decisionPlanEditState";
import { diaryDetailsText, readDiaryDetails } from "../src/lib/diaryDetails";

test("category AFP replay respects plan scope and preserves individually excluded decisions on category restoration", () => {
  const scope = { kind: "wedding" as const, key: "plan-a", accountId: "couple-a" };
  const change = { decisionId: "coverage-category:floral_designer", title: "Floral Designer", state: "not_applicable" as const, affectedDecisionIds: ["florist"], affectedDecisionTitles: ["Find florist"], changedAt: "2026-12-14T01:00:00Z" };
  const send = decisionApplicabilityToAfpSendInput(scope, change);
  const message = { kind: send.kind!, subtype: send.subtype!, content: send.content! };
  const state = decisionPlanEditStateFromMessages([message], scope);
  assert.equal(state.applicability.length, 1);
  assert.equal(decisionPlanEditStateFromMessages([message], { ...scope, key: "plan-b" }).applicability.length, 0);
  const items = [{ id: "florist", title: "Find florist", actionMetadata: { vendor_lead_time_category_id: "floral_designer" } }, { id: "new-floral", title: "New floral card", actionMetadata: { vendor_lead_time_category_id: "floral_designer" } }, { id: "decor", title: "Choose candles", actionMetadata: { vendor_lead_time_category_id: "decor" } }];
  assert.equal(notApplicableDecisionIds(state, items).has("new-floral"), true);
  assert.equal(notApplicableDecisionIds(state, items).has("decor"), false);
  const separate = applyDecisionApplicability(state, { ...change, decisionId: "florist", affectedDecisionIds: [], affectedDecisionTitles: [] });
  const restored = applyDecisionApplicability(separate, { ...change, state: "restored", changedAt: "2026-12-14T02:00:00Z" });
  assert.deepEqual([...notApplicableDecisionIds(restored, items)], ["florist"]);
});

test("diary sticker payloads have canonical readable equivalents and reject unknown keys", () => {
  const keys = readDiaryDetails(["sad", "period-heavy", "sad", "invented-medical-prediction", { key: "happy" }]);
  assert.deepEqual(keys, ["sad", "period-heavy"]);
  assert.equal(diaryDetailsText(keys), "Mood: Sad · Period: Heavy flow");
  assert.deepEqual(readDiaryDetails("sad"), []);
});
