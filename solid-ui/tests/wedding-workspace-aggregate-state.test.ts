import assert from "node:assert/strict";
import test from "node:test";

import {
  buildWeddingPeopleAggregateState,
  buildWeddingPlanAggregateState,
} from "../src/lib/weddingWorkspaceAggregateState.ts";
import type { WeddingResponseWorkspaceViewState } from "../src/lib/weddingResponseWorkspaceViewState.ts";

function state(overrides: Partial<WeddingResponseWorkspaceViewState> = {}): WeddingResponseWorkspaceViewState {
  return {
    guestTracking: {
      guestRowCount: 82,
      pendingCount: 17,
      boundaryRuleLabels: ["No extra plus-ones"],
      invitationScopeLabels: ["Reception only: cousins"],
    },
    seatingPlan: {
      assignedSeatCount: 48,
      unassignedAttendingCount: 12,
    },
    boundaryState: {
      pendingApprovalCount: 3,
      privateObjectCount: 1,
    },
    vendorContactCards: [
      { tone: "urgent" },
      { tone: "due" },
      { tone: "waiting" },
      { tone: "closed" },
    ],
    ganttTimeline: {
      rows: [{ id: "date-1" }, { id: "date-2", status: "Done" }],
      undatedItems: [{ id: "anytime-1" }],
    },
    ...overrides,
  } as unknown as WeddingResponseWorkspaceViewState;
}

test("people aggregate state summarizes guests seating and family-boundary actions", () => {
  const people = buildWeddingPeopleAggregateState(state());

  assert.equal(people.title, "Guests");
  assert.deepEqual(people.summaryPills, [
    "82 guests",
    "17 replies waiting",
    "12 seats unassigned",
    "2 rules active",
    "3 family requests waiting",
  ]);
  assert.deepEqual(people.summaryItems, [
    { id: "guests", label: "82 guests", tone: "neutral", targetMenu: "guests" },
    { id: "replies", label: "17 replies waiting", tone: "attention", targetMenu: "guests" },
    { id: "seats", label: "12 seats unassigned", tone: "attention", targetMenu: "seating" },
    { id: "rules", label: "2 rules active", tone: "positive", targetMenu: "guests" },
    { id: "family-requests", label: "3 family requests waiting", tone: "attention", targetMenu: "guests" },
  ]);
  assert.equal(people.actions[0]?.targetMenu, "guests");
  assert.equal(people.actions[0]?.title, "Guests and family boundaries");
  assert.equal(people.actions[0]?.metaLabel, "3 requests waiting for review - 2 rules active - 1 private note couple-only");
  assert.deepEqual(people.actions[0]?.metaItems, [
    "3 requests waiting for review",
    "2 rules active",
    "1 private note couple-only",
  ]);
  assert.equal(people.actions[0]?.ctaLabel, "Manage Guests & Boundaries");
  assert.equal(people.actions[1]?.targetMenu, "seating");
  assert.equal(people.actions[1]?.title, "Seating Plan");
  assert.equal(people.actions[1]?.metaLabel, "48 guests already seated");
  assert.equal(people.actions[1]?.ctaLabel, "Open Seating Plan");
  assert.equal(people.a2ui.kind, "wedding_workspace_aggregate");
  assert.deepEqual((people.a2ui.sections as Array<{ items: unknown }>)[0]?.items, people.summaryItems.map((item) => ({
    id: item.id,
    label: item.label,
    tone: item.tone,
    target: item.targetMenu,
  })));
});

test("people aggregate marks resolved counts as positive without relying on colour alone", () => {
  const people = buildWeddingPeopleAggregateState(state({
    guestTracking: {
      guestRowCount: 2,
      pendingCount: 0,
      boundaryRuleLabels: [],
      invitationScopeLabels: [],
    } as WeddingResponseWorkspaceViewState["guestTracking"],
    seatingPlan: {
      assignedSeatCount: 2,
      unassignedAttendingCount: 0,
    } as WeddingResponseWorkspaceViewState["seatingPlan"],
    boundaryState: {
      pendingApprovalCount: 0,
      privateObjectCount: 0,
    } as WeddingResponseWorkspaceViewState["boundaryState"],
  }));

  assert.equal(people.summaryItems?.find((item) => item.id === "replies")?.tone, "positive");
  assert.equal(people.summaryItems?.find((item) => item.id === "seats")?.tone, "positive");
  assert.equal(people.summaryItems?.find((item) => item.id === "family-requests")?.label, "No family requests");
  assert.equal(people.summaryItems?.find((item) => item.id === "family-requests")?.tone, "positive");
  assert.equal(people.summaryItems?.find((item) => item.id === "rules")?.tone, "neutral");
});

test("people aggregate keeps zero-guest states neutral and points to the first guest", () => {
  const people = buildWeddingPeopleAggregateState(state({
    guestTracking: { guestRowCount: 0, pendingCount: 0, boundaryRuleLabels: [], invitationScopeLabels: [] } as WeddingResponseWorkspaceViewState["guestTracking"],
    seatingPlan: { assignedSeatCount: 0, unassignedAttendingCount: 0 } as WeddingResponseWorkspaceViewState["seatingPlan"],
    boundaryState: { pendingApprovalCount: 0, privateObjectCount: 0 } as WeddingResponseWorkspaceViewState["boundaryState"],
  }));
  assert.deepEqual(people.summaryItems, [
    { id: "guests", label: "No guests added yet", tone: "neutral", targetMenu: "guests" },
    { id: "replies", label: "No replies to track yet", tone: "neutral", targetMenu: "guests" },
    { id: "seats", label: "No seats to assign yet", tone: "neutral", targetMenu: "seating" },
    { id: "rules", label: "No guest rules yet", tone: "neutral", targetMenu: "guests" },
    { id: "family-requests", label: "Family requests start with your guest list", tone: "neutral", targetMenu: "guests" },
  ]);
  assert.equal(people.actions[0]?.ctaLabel, "+ Add guest");
  assert.equal(people.actions[1]?.enabled, false);
});

test("plan aggregate state summarizes follow-ups timeline and sharing", () => {
  const plan = buildWeddingPlanAggregateState(state(), {
    sharePlanOpen: true,
    sharePlanAvailable: true,
  });

  assert.equal(plan.title, "Plan");
  assert.deepEqual(plan.summaryPills, [
    "1 urgent follow-up needs attention",
    "1 upcoming item",
    "1 anytime item",
    "Sharing open",
  ]);
  assert.equal(plan.actions[0]?.targetMenu, "response_queue");
  assert.equal(plan.actions[0]?.metaLabel, "1 urgent item - 1 due item - 1 vendor waiting - 1 closed loop");
  assert.equal(plan.actions[1]?.targetMenu, "timeline");
  assert.equal(plan.actions[1]?.metaLabel, "1 upcoming item - 1 done item - 1 anytime item");
  assert.equal(plan.actions[2]?.targetMenu, "share_plan");
  assert.equal(plan.actions[2]?.enabled, true);
  assert.equal(plan.actions[2]?.metaLabel, "Sharing options are visible.");
});

test("plan aggregate disables share action when no share handler is connected", () => {
  const plan = buildWeddingPlanAggregateState(state(), {
    sharePlanOpen: false,
    sharePlanAvailable: false,
  });

  assert.equal(plan.summaryPills[3], "Sharing unavailable");
  assert.equal(plan.actions[2]?.enabled, false);
  assert.equal(plan.actions[2]?.metaLabel, "Sharing setup is not connected.");
});
