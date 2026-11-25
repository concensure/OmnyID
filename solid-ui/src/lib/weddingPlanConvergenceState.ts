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

function count(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.round(value) : 0;
}

function pendingRsvpItem(input: WeddingPlanConvergenceInput): WeddingPlanConvergenceItem | null {
  const guestCount = count(input.guestTracking.guestRowCount);
  const missingMeals = count(input.guestTracking.missingMealCount);
  if (guestCount === 0) return {
    id: "guest-list-empty",
    title: "Add the first guest before opening RSVP or seating",
    factLabel: "There are no guest records in this wedding yet.",
    consequenceLabel: "RSVP links, meal counts, seating, and final supplier numbers all project from the same guest list.",
    actionLabel: "Add guests",
    menuId: "guests",
    tone: "attention",
    domains: ["rsvp", "seating", "budget"],
  };
  const pending = count(input.guestTracking.pendingCount);
  if (pending <= 0 && missingMeals > 0) return {
    id: "missing-meals",
    title: `${missingMeals} attending ${missingMeals === 1 ? "guest needs" : "guests need"} a meal choice`,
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
  const unassigned = count(input.seatingPlan.unassignedAttendingCount);
  if (unassigned <= 0) return null;
  const assigned = count(input.seatingPlan.assignedSeatCount);
  const tables = count(input.seatingPlan.tableCount);
  return {
    id: "unassigned-attending",
    title: `${unassigned} attending ${unassigned === 1 ? "guest has" : "guests have"} no chair yet`,
    factLabel: `${assigned} seated across ${tables} ${tables === 1 ? "table" : "tables"}.`,
    consequenceLabel: "The seating plan and venue/caterer outputs remain incomplete until each confirmed guest has a place.",
    actionLabel: "Finish seating",
    menuId: "seating",
    tone: "attention",
    domains: ["rsvp", "seating"],
  };
}

function budgetItem(input: WeddingPlanConvergenceInput): WeddingPlanConvergenceItem | null {
  const budget = input.budgetTracking;
  const known = count(budget.totalKnownAmount);
  const unknowns = count(budget.unknownCount);
  const over = count(budget.overBudgetAmount);
  const target = typeof budget.budgetTargetAmount === "number" && Number.isFinite(budget.budgetTargetAmount) && budget.budgetTargetAmount > 0
    ? budget.budgetTargetAmount
    : null;
  const remaining = typeof budget.remainingAmount === "number" && Number.isFinite(budget.remainingAmount)
    ? budget.remainingAmount
    : null;
  if (target === null) return {
    id: "budget-target",
    title: "The plan does not have one budget limit yet",
    factLabel: known > 0
      ? `${money(known)} of known costs cannot be compared with a target.`
      : "Vendor choices and guest-count changes cannot show what remains.",
    consequenceLabel: "Set one total so quote, RSVP, and category trade-offs use the same limit.",
    actionLabel: "Set the budget",
    menuId: "budget",
    tone: "attention",
    domains: ["budget", "rsvp"],
  };
  if (over > 0) return {
    id: "budget-over",
    title: `The current plan is ${money(over)} over budget`,
    factLabel: `Target ${money(target)}; known and projected costs exceed it.`,
    consequenceLabel: "Review lower-priority categories or negotiate before approving another commitment.",
    actionLabel: "Review budget trade-offs",
    menuId: "budget",
    tone: "urgent",
    domains: ["budget"],
  };
  if (unknowns > 0) return {
    id: "budget-unknowns",
    title: `${unknowns} budget ${unknowns === 1 ? "item is" : "items are"} still unknown`,
    factLabel: remaining === null
      ? "The remaining amount cannot be confirmed yet."
      : `${money(remaining)} remains before those unknowns are priced.`,
    consequenceLabel: "Unknown fees stay unknown; they are not silently treated as zero.",
    actionLabel: "Check missing costs",
    menuId: "budget",
    tone: "attention",
    domains: ["budget"],
  };
  return null;
}

function timelineItem(input: WeddingPlanConvergenceInput): WeddingPlanConvergenceItem | null {
  const risks = input.ganttTimeline.riskLabels ?? [];
  const rows = input.ganttTimeline.rows ?? [];
  const undated = input.ganttTimeline.undatedItems ?? [];
  const risk = risks.find((item) => item.severity === "blocked")
    ?? risks.find((item) => item.severity === "warning");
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
  if (rows.length === 0) return {
    id: "timeline-empty",
    title: "No dated work is visible on the timeline",
    factLabel: undated.length > 0
      ? `${undated.length} ${undated.length === 1 ? "item needs" : "items need"} a usable date or wedding window.`
      : "Add the wedding date or give the first planning task a date.",
    consequenceLabel: "Without dates, the plan cannot show order, urgency, or which task blocks the next one.",
    actionLabel: "Add timeline dates",
    menuId: "timeline",
    tone: "attention",
    domains: ["timeline"],
  };
  if (undated.length > 0) return {
    id: "timeline-undated",
    title: `${undated.length} plan ${undated.length === 1 ? "item has" : "items have"} no date`,
    factLabel: `${rows.length} dated ${rows.length === 1 ? "item is" : "items are"} already shown in order.`,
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
  const invites = collaboration?.invites ?? [];
  if (!collaboration || invites.length === 0) return null;
  const expired = invites.filter((invite) => invite.status === "expired").length;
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
  const warning = (collaboration.blockerLabels ?? [])[0] ?? (collaboration.warningLabels ?? [])[0];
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
  const guestCount = count(input.guestTracking.guestRowCount);
  const attending = count(input.guestTracking.attendingCount);
  const pending = count(input.guestTracking.pendingCount);
  const assigned = count(input.seatingPlan.assignedSeatCount);
  if (guestCount > 0) connectedFactLabels.push(
    `${attending} attending and ${pending} pending feed RSVP, budget, and seating from one guest list.`,
  );
  if (assigned > 0) connectedFactLabels.push(
    `${assigned} accepted seat ${assigned === 1 ? "assignment is" : "assignments are"} reused by seating outputs.`,
  );
  const target = input.budgetTracking.budgetTargetAmount;
  if (typeof target === "number" && Number.isFinite(target) && target > 0) connectedFactLabels.push(
    `The ${money(target)} target is the same limit used by budget and decision trade-offs.`,
  );
  const activePartner = (input.collaboration?.invites ?? []).some((invite) => invite.status === "accepted");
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
