import assert from "node:assert/strict";
import test from "node:test";

import { weddingSeatingOptimizationResultToAfpMessage, type WeddingSeatingVenuePlan } from "../src/lib/weddingSeatingOptimizationState.ts";
import {
  buildWeddingSeatingCalibratedPlanningChecks,
  validWeddingSeatingVenuePlan,
  weddingSeatingVenuePlanFromValue,
  weddingSeatingMetersForPlanDistance,
  weddingSeatingPlanningDisclaimer,
} from "../src/lib/weddingSeatingVenuePlanState.ts";

const plan = (confirmed = true): WeddingSeatingVenuePlan => ({
  attachmentId: "attachment-one",
  uploadMessageId: "message-one",
  fileName: "venue.png",
  mimeType: "image/png",
  sha256: "a".repeat(64),
  previewUrl: "/attachments/attachment-one?token=private",
  calibration: { startX: 10, startY: 10, endX: 50, endY: 10, knownDistanceMeters: 8, recordedAt: "2026-11-25T00:00:00Z", confirmed },
  planningThresholdMeters: 1.2,
  venueConfirmedAt: null,
  retentionLabel: "account_file_until_deleted",
});

test("venue plan measurements require an explicitly recorded scale", () => {
  assert.equal(validWeddingSeatingVenuePlan(plan(false)), false);
  assert.equal(validWeddingSeatingVenuePlan(plan(true)), true);
  assert.equal(weddingSeatingMetersForPlanDistance(plan(true), 10), 2);
});

test("calibrated checks stay evidence-labelled and never claim compliance", () => {
  const checks = buildWeddingSeatingCalibratedPlanningChecks({
    plan: plan(true),
    tables: [
      { tableId: "a", label: "Table A", shape: "round", capacity: 8, x: 10, y: 10, rotation: 0 },
      { tableId: "b", label: "Table B", shape: "round", capacity: 8, x: 14, y: 10, rotation: 0 },
    ],
  });
  assert.equal(checks.length, 1);
  assert.equal(checks[0]?.measuredMeters, 0.8);
  assert.equal(checks[0]?.status, "below_couple_threshold");
  assert.match(checks[0]?.label ?? "", /centre-to-centre|planning threshold/);
  assert.match(weddingSeatingPlanningDisclaimer(plan(true)), /do not prove fire, accessibility, aisle, capacity, venue or legal compliance/i);
});

test("canonical seating AFP keeps the source digest but drops ephemeral signed preview URLs", () => {
  const message = weddingSeatingOptimizationResultToAfpMessage({
    metadata: { weddingPlanId: "plan-one", responseWorkspaceId: "workspace-one" },
    result: {
      assignments: [{ personId: "guest-one", personLabel: "Guest One", tableId: "table-one", tableLabel: "Table One", score: 0, reasonLabels: [] }],
      tableLayout: [], floorFeatures: [], venuePlan: plan(true), totalScore: 0, hardViolations: [], softSignals: [], explanationLabels: [], proactiveIssueLabels: [], applyLabel: "Save", alternativeLabel: "Alternative", fingerprint: null,
    },
  });
  const stored = (message.content.venue_plan ?? {}) as Record<string, unknown>;
  assert.equal(stored.sha256, "a".repeat(64));
  assert.equal("previewUrl" in stored, false);
  assert.doesNotMatch(JSON.stringify(message.content), /token=private/);
});

test("venue-plan parser retains explicitly measured booked-room dimensions", () => {
  const parsed = weddingSeatingVenuePlanFromValue({
    ...plan(true),
    roomDimensionsMeters: { width: 18, length: 11, recordedAt: "2026-12-04T00:00:00Z" },
  });
  assert.ok(parsed);
  assert.equal(parsed?.roomDimensionsMeters?.width, 18);
  assert.equal(parsed?.roomDimensionsMeters?.length, 11);
});
