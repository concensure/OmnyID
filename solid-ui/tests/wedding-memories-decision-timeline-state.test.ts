import assert from "node:assert/strict";
import test from "node:test";

import { buildWeddingMemoriesDecisionTimeline } from "../src/lib/weddingMemoriesDecisionTimelineState.ts";

test("Memories timeline uses only dated saved facts and audit records", () => {
  const timeline = buildWeddingMemoriesDecisionTimeline({
    contextCards: [{
      planningContext: {
        dateOrSeason: "2027-11-20",
        relationshipFactLabels: ["Engaged on 2025-01-18"],
      },
    }] as never,
    decisionRecords: [{
      id: "decision:venue",
      title: "The River Room",
      detailLabel: "Ceremony and reception venue",
      metadataLabels: ["2026-12-05T11:00:00Z"],
      evidenceLabels: [],
      statusLabel: "Decision scope saved",
    }],
    approvedFinalCount: {
      taskId: "guest-count",
      optionId: "60",
      optionLabel: "Submit 60",
      headcount: 60,
      approvedAt: "2027-10-09T10:15:00Z",
    },
  });

  assert.deepEqual(timeline.map((item) => [item.date, item.title]), [
    ["2025-01-18", "Engagement remembered"],
    ["2026-12-05", "Venue direction saved"],
    ["2027-10-09", "Guest list confirmed"],
    ["2027-11-20", "Wedding day set"],
  ]);
});

test("Memories timeline does not invent milestones from undated context", () => {
  const timeline = buildWeddingMemoriesDecisionTimeline({
    contextCards: [{ planningContext: { dateOrSeason: "Spring next year", relationshipFactLabels: ["Engaged"] } }] as never,
    decisionRecords: [{ id: "decision:undated", title: "A choice", detailLabel: "", metadataLabels: [], evidenceLabels: [], statusLabel: "Saved" }],
    approvedFinalCount: null,
  });
  assert.deepEqual(timeline, []);
});
