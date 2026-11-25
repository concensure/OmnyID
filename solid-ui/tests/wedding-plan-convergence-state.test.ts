import assert from "node:assert/strict";
import test from "node:test";

import { buildWeddingPlanConvergenceState, type WeddingPlanConvergenceInput } from "../src/lib/weddingPlanConvergenceState.ts";

function fixture(overrides: Partial<WeddingPlanConvergenceInput> = {}): WeddingPlanConvergenceInput {
  return {
    guestTracking: { guestRowCount: 40, attendingCount: 30, pendingCount: 10, missingMealCount: 2 },
    seatingPlan: { unassignedAttendingCount: 5, assignedSeatCount: 25, tableCount: 4 },
    budgetTracking: {
      budgetTargetAmount: 45_000,
      remainingAmount: 8_000,
      overBudgetAmount: 0,
      unknownCount: 2,
      totalKnownAmount: 37_000,
    },
    ganttTimeline: { rows: [{ id: "venue", title: "Book venue" }] as never[], undatedItems: [], riskLabels: [] },
    collaboration: { invites: [], warningLabels: [], blockerLabels: [] },
    estimatedCostPerGuest: 180,
    ...overrides,
  };
}

test("connects pending RSVP replies to catering exposure and seating", () => {
  const state = buildWeddingPlanConvergenceState(fixture());
  const rsvp = state.items.find((item) => item.id === "pending-rsvps");
  assert.ok(rsvp);
  assert.match(rsvp.factLabel, /\$1,800/);
  assert.deepEqual(rsvp.domains, ["rsvp", "budget", "seating"]);
  assert.equal(rsvp.menuId, "guests");
  assert.ok(state.connectedFactLabels.some((label) => /one guest list/.test(label)));
});

test("keeps unknown budget fees unknown and provides one recovery surface", () => {
  const state = buildWeddingPlanConvergenceState(fixture({
    guestTracking: { guestRowCount: 30, attendingCount: 30, pendingCount: 0, missingMealCount: 0 },
    seatingPlan: { unassignedAttendingCount: 0, assignedSeatCount: 30, tableCount: 4 },
  }));
  const budget = state.items.find((item) => item.id === "budget-unknowns");
  assert.ok(budget);
  assert.match(budget.consequenceLabel, /not silently treated as zero/);
  assert.equal(budget.menuId, "budget");
});

test("ranks an over-budget plan before non-urgent convergence gaps", () => {
  const state = buildWeddingPlanConvergenceState(fixture({
    budgetTracking: {
      budgetTargetAmount: 30_000,
      remainingAmount: -4_500,
      overBudgetAmount: 4_500,
      unknownCount: 0,
      totalKnownAmount: 34_500,
    },
  }));
  assert.equal(state.items[0]?.id, "budget-over");
  assert.match(state.items[0]?.title ?? "", /\$4,500 over budget/);
});

test("does not pretend RSVP and seating are ready before a guest exists", () => {
  const state = buildWeddingPlanConvergenceState(fixture({
    guestTracking: { guestRowCount: 0, attendingCount: 0, pendingCount: 0, missingMealCount: 0 },
    seatingPlan: { unassignedAttendingCount: 0, assignedSeatCount: 0, tableCount: 0 },
  }));
  const guest = state.items.find((item) => item.id === "guest-list-empty");
  assert.ok(guest);
  assert.equal(guest.actionLabel, "Add guests");
  assert.match(guest.consequenceLabel, /same guest list/);
});

test("surfaces timeline dependency text without inventing a deadline", () => {
  const state = buildWeddingPlanConvergenceState(fixture({
    ganttTimeline: {
      rows: [{ id: "runsheet", title: "Finalise run sheet" }] as never[],
      undatedItems: [],
      riskLabels: [{ id: "guest_after_run_sheet", severity: "blocked", label: "Finish guest counts before finalizing the run sheet." }],
    },
  }));
  const timeline = state.items.find((item) => item.id === "timeline-risk:guest_after_run_sheet");
  assert.ok(timeline);
  assert.equal(timeline.factLabel, "Finish guest counts before finalizing the run sheet.");
  assert.equal(timeline.tone, "urgent");
});

test("reports a fully connected state only when no source view needs recovery", () => {
  const state = buildWeddingPlanConvergenceState(fixture({
    guestTracking: { guestRowCount: 30, attendingCount: 30, pendingCount: 0, missingMealCount: 0 },
    seatingPlan: { unassignedAttendingCount: 0, assignedSeatCount: 30, tableCount: 4 },
    budgetTracking: {
      budgetTargetAmount: 45_000,
      remainingAmount: 8_000,
      overBudgetAmount: 0,
      unknownCount: 0,
      totalKnownAmount: 37_000,
    },
  }));
  assert.equal(state.attentionCount, 0);
  assert.equal(state.statusLabel, "Connected");
  assert.equal(state.items.length, 0);
});

test("normalizes partial legacy projections instead of throwing during home recovery", () => {
  const state = buildWeddingPlanConvergenceState({
    guestTracking: { guestRowCount: 0, attendingCount: 0, pendingCount: 0 },
    seatingPlan: { assignedSeatCount: 0, unassignedAttendingCount: 0 },
    budgetTracking: { budgetTargetAmount: 60_000, remainingAmount: 45_000, totalKnownAmount: 15_000 },
    ganttTimeline: { rows: [{ id: "venue", title: "Choose a venue" }], undatedItems: [] },
  } as unknown as WeddingPlanConvergenceInput);
  assert.equal(state.items.some((item) => item.id === "guest-list-empty"), true);
  assert.equal(state.items.some((item) => item.id.startsWith("timeline-risk:")), false);
  assert.match(state.connectedFactLabels[0] ?? "", /\$60,000 target/);
});
