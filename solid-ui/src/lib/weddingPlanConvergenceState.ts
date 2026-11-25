// @locs-version: 1.0
import type { WeddingBudgetTrackingState } from "@/lib/weddingBudgetTrackingState";
import type { WeddingCollaborationState } from "@/lib/weddingCollaborationState";
import type { WeddingGanttTimelineState } from "@/lib/weddingGanttTimelineState";
import type { WeddingGuestTrackingState } from "@/lib/weddingGuestTrackingState";
import type { WeddingSeatingPlanState } from "@/lib/weddingSeatingPlanState";
import type { WeddingWorkspaceMenuId } from "@/lib/weddingWorkspaceMenuState";

export type WeddingPlanConvergenceItem = {
  id: string;
  title: string;
  factLabel: string;
  consequenceLabel: string;
  actionLabel: string;
  menuId: WeddingWorkspaceMenuId;
  tone: "urgent" | "attention" | "ready";
  domains: Array<"rsvp" | "seating" | "budget" | "timeline" | "coworking">;
};

export type WeddingPlanConvergenceState = {
  statusLabel: string;
  summaryLabel: string;
  attentionCount: number;
  items: WeddingPlanConvergenceItem[];
  connectedFactLabels: string[];
};

export type WeddingPlanConvergenceInput = {
  guestTracking: Pick<WeddingGuestTrackingState,
    "guestRowCount" | "attendingCount" | "pendingCount" | "missingMealCount">;
  seatingPlan: Pick<WeddingSeatingPlanState,
    "unassignedAttendingCount" | "assignedSeatCount" | "tableCount">;
  budgetTracking: Pick<WeddingBudgetTrackingState,
    "budgetTargetAmount" | "remainingAmount" | "overBudgetAmount" | "unknownCount" | "totalKnownAmount">;
  ganttTimeline: Pick<WeddingGanttTimelineState, "rows" | "undatedItems" | "riskLabels">;
  collaboration?: Pick<WeddingCollaborationState, "invites" | "warningLabels" | "blockerLabels"> | null;
  estimatedCostPerGuest?: number | null;
};

function money(amount: number): string {
  return new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: "AUD",
    maximumFractionDigits: 0,
  }).format(Math.max(0, Math.round(amount)));
}

function pendingRsvpItem(input: WeddingPlanConvergenceInput): WeddingPlanConvergenceItem | null {
  if (input.guestTracking.guestRowCount === 0) return {
    id: "guest-list-empty",
    title: "Add the first guest before opening RSVP or seating",
    factLabel: "There are no guest records in this wedding yet.",
    consequenceLabel: "RSVP links, meal counts, seating, and final supplier numbers all project from the same guest list.",
    actionLabel: "Add guests",
    menuId: "guests",
    tone: "attention",
    domains: ["rsvp", "seating", "budget"],
  };
  const pending = input.guestTracking.pendingCount;
  if (pending <= 0 && input.guestTracking.missingMealCount > 0) return {
    id: "missing-meals",
    title: `${input.guestTracking.missingMealCount} attending ${input.guestTracking.missingMealCount === 1 ? "guest needs" : "guests need"} a meal choice`,
    factLabel: "Attendance is known, but the caterer count is not complete.",
    consequenceLabel: "Resolve meal choices in Guests before treating catering numbers as ready.",
    actionLabel: "Review meal choices",
    menuId: "guests",
    tone: "attention",
    domains: ["rsvp", "budget"],
  };
  if (pending <= 0) return null;
  const possibleCost = input.estimatedCostPerGuest && input.estimatedCostPerGuest > 0
    ? pending * input.estimatedCostPerGuest
    : null;
  return {
    id: "pending-rsvps",
    title: `${pending} RSVP ${pending === 1 ? "reply is" : "replies are"} still open`,
    factLabel: possibleCost
      ? `At the current catering estimate, those replies can move the forecast by about ${money(possibleCost)}.`
      : "The final catering count is still provisional.",
    consequenceLabel: "Pending guests are not treated as confirmed seats, meals, or final supplier numbers.",
    actionLabel: "Review RSVP follow-ups",
    menuId: "guests",
    tone: "attention",
    domains: ["rsvp", "budget", "seating"],
  };
}

function seatingItem(input: WeddingPlanConvergenceInput): WeddingPlanConvergenceItem | null {
  const unassigned = input.seatingPlan.unassignedAttendingCount;
  if (unassigned <= 0) return null;
  return {
    id: "unassigned-attending",
    title: `${unassigned} attending ${unassigned === 1 ? "guest has" : "guests have"} no chair yet`,
    factLabel: `${input.seatingPlan.assignedSeatCount} seated across ${input.seatingPlan.tableCount} ${input.seatingPlan.tableCount === 1 ? "table" : "tables"}.`,
    consequenceLabel: "The seating plan and venue/caterer outputs remain incomplete until each confirmed guest has a place.",
    actionLabel: "Finish seating",
    menuId: "seating",
    tone: "attention",
    domains: ["rsvp", "seating"],
  };
}

function budgetItem(input: WeddingPlanConvergenceInput): WeddingPlanConvergenceItem | null {
  const budget = input.budgetTracking;
  if (budget.budgetTargetAmount === null) return {
    id: "budget-target",
    title: "The plan does not have one budget limit yet",
    factLabel: budget.totalKnownAmount > 0
      ? `${money(budget.totalKnownAmount)} of known costs cannot be compared with a target.`
      : "Vendor choices and guest-count changes cannot show what remains.",
    consequenceLabel: "Set one total so quote, RSVP, and category trade-offs use the same limit.",
    actionLabel: "Set the budget",
    menuId: "budget",
    tone: "attention",
    domains: ["budget", "rsvp"],
  };
  if (budget.overBudgetAmount > 0) return {
    id: "budget-over",
    title: `The current plan is ${money(budget.overBudgetAmount)} over budget`,
    factLabel: `Target ${money(budget.budgetTargetAmount)}; known and projected costs exceed it.`,
    consequenceLabel: "Review lower-priority categories or negotiate before approving another commitment.",
    actionLabel: "Review budget trade-offs",
    menuId: "budget",
    tone: "urgent",
    domains: ["budget"],
  };
  if (budget.unknownCount > 0) return {
    id: "budget-unknowns",
    title: `${budget.unknownCount} budget ${budget.unknownCount === 1 ? "item is" : "items are"} still unknown`,
    factLabel: budget.remainingAmount === null
      ? "The remaining amount cannot be confirmed yet."
      : `${money(budget.remainingAmount)} remains before those unknowns are priced.`,
    consequenceLabel: "Unknown fees stay unknown; they are not silently treated as zero.",
    actionLabel: "Check missing costs",
    menuId: "budget",
    tone: "attention",
    domains: ["budget"],
  };
  return null;
}

function timelineItem(input: WeddingPlanConvergenceInput): WeddingPlanConvergenceItem | null {
  const risk = input.ganttTimeline.riskLabels.find((item) => item.severity === "blocked")
    ?? input.ganttTimeline.riskLabels.find((item) => item.severity === "warning");
  if (risk) return {
    id: `timeline-risk:${risk.id}`,
    title: risk.severity === "blocked" ? "A timeline dependency needs attention" : "The timeline has a sequencing risk",
    factLabel: risk.label,
    consequenceLabel: "Resolve the dependency before relying on later supplier or guest deadlines.",
    actionLabel: "Review timeline",
    menuId: "timeline",
    tone: risk.severity === "blocked" ? "urgent" : "attention",
    domains: ["timeline", "rsvp"],
  };
  if (input.ganttTimeline.rows.length === 0) return {
    id: "timeline-empty",
    title: "No dated work is visible on the timeline",
    factLabel: `${input.ganttTimeline.undatedItems.length} ${input.ganttTimeline.undatedItems.length === 1 ? "item needs" : "items need"} a usable date or wedding window.`,
    consequenceLabel: "Without dates, the plan cannot show order, urgency, or which task blocks the next one.",
    actionLabel: "Add timeline dates",
    menuId: "timeline",
    tone: "attention",
    domains: ["timeline"],
  };
  if (input.ganttTimeline.undatedItems.length > 0) return {
    id: "timeline-undated",
    title: `${input.ganttTimeline.undatedItems.length} plan ${input.ganttTimeline.undatedItems.length === 1 ? "item has" : "items have"} no date`,
    factLabel: `${input.ganttTimeline.rows.length} dated ${input.ganttTimeline.rows.length === 1 ? "item is" : "items are"} already shown in order.`,
    consequenceLabel: "Undated work cannot be ranked against RSVP, payment, or supplier deadlines.",
    actionLabel: "Schedule the remaining work",
    menuId: "timeline",
    tone: "attention",
    domains: ["timeline"],
  };
  return null;
}

function coworkingItem(input: WeddingPlanConvergenceInput): WeddingPlanConvergenceItem | null {
  const collaboration = input.collaboration;
  if (!collaboration || collaboration.invites.length === 0) return null;
  const expired = collaboration.invites.filter((invite) => invite.status === "expired").length;
  if (expired > 0) return {
    id: "coworking-expired",
    title: `${expired} partner ${expired === 1 ? "invitation has" : "invitations have"} expired`,
    factLabel: "Expired invitations grant no access to the shared wedding plan.",
    consequenceLabel: "Create a fresh invitation before assigning shared planning work.",
    actionLabel: "Review helpers and access",
    menuId: "helpers",
    tone: "attention",
    domains: ["coworking"],
  };
  const warning = collaboration.blockerLabels[0] ?? collaboration.warningLabels[0];
  return warning ? {
    id: "coworking-warning",
    title: "Shared-plan access needs review",
    factLabel: warning,
    consequenceLabel: "Keep partner access current before relying on shared assignments or approvals.",
    actionLabel: "Review helpers and access",
    menuId: "helpers",
    tone: "attention",
    domains: ["coworking"],
  } : null;
}

export function buildWeddingPlanConvergenceState(input: WeddingPlanConvergenceInput): WeddingPlanConvergenceState {
  const candidates = [
    timelineItem(input),
    pendingRsvpItem(input),
    seatingItem(input),
    budgetItem(input),
    coworkingItem(input),
  ].filter((item): item is WeddingPlanConvergenceItem => item !== null);
  const items = candidates
    .sort((left, right) => Number(right.tone === "urgent") - Number(left.tone === "urgent"))
    .slice(0, 4);
  const connectedFactLabels: string[] = [];
  if (input.guestTracking.guestRowCount > 0) connectedFactLabels.push(
    `${input.guestTracking.attendingCount} attending and ${input.guestTracking.pendingCount} pending feed RSVP, budget, and seating from one guest list.`,
  );
  if (input.seatingPlan.assignedSeatCount > 0) connectedFactLabels.push(
    `${input.seatingPlan.assignedSeatCount} accepted seat ${input.seatingPlan.assignedSeatCount === 1 ? "assignment is" : "assignments are"} reused by seating outputs.`,
  );
  if (input.budgetTracking.budgetTargetAmount !== null) connectedFactLabels.push(
    `The ${money(input.budgetTracking.budgetTargetAmount)} target is the same limit used by budget and decision trade-offs.`,
  );
  const activePartner = input.collaboration?.invites.some((invite) => invite.status === "accepted");
  if (activePartner) connectedFactLabels.push("Accepted partners read the same scoped wedding plan rather than a copied version.");
  const attentionCount = candidates.length;
  return {
    statusLabel: attentionCount === 0 ? "Connected" : `${attentionCount} ${attentionCount === 1 ? "connection" : "connections"} to review`,
    summaryLabel: attentionCount === 0
      ? "RSVP, seating, budget, timeline, and shared planning are consistent with the saved facts available now."
      : "These are downstream effects of saved wedding facts—not a separate checklist. Fixing the source updates the connected views.",
    attentionCount,
    items,
    connectedFactLabels: connectedFactLabels.slice(0, 3),
  };
}
