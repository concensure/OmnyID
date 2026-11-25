import type { AfpMessage, SendAfpMessageInput } from "@/lib/api";
import type { WeddingGuestTrackingRow } from "@/lib/weddingGuestTrackingState";
import type { WeddingSeatingOptimizationAssignment } from "@/lib/weddingSeatingOptimizationState";
import { normalizeWeddingPlanningMetadata, safeWeddingLabel } from "@/lib/weddingPlanningTemplateState";

export type WeddingSeatingChangeKind =
  | "confirmed_unseated"
  | "declined_assigned"
  | "plus_one_context"
  | "meal_recheck"
  | "accessibility_recheck"
  | "post_lock_change";

export type WeddingSeatingChange = {
  id: string;
  kind: WeddingSeatingChangeKind;
  guestId: string;
  guestLabel: string;
  tableId: string | null;
  seatId: string | null;
  priority: "urgent" | "high" | "normal";
  title: string;
  detail: string;
  nextActionLabel: string;
  inputRevision: string;
};

export type WeddingSeatingChangeReview = {
  fingerprint: string;
  baseSeatingFingerprint: string;
  inputRevisionLabels: string[];
  changes: WeddingSeatingChange[];
  summaryLabel: string;
  hasChanges: boolean;
};

export type WeddingSeatingChangeReviewEvidence = {
  reviewFingerprint: string;
  baseSeatingFingerprint: string;
  changeIds: string[];
  action: "acknowledged" | "reopen";
  createdAt: string;
};

type ReviewInput = {
  guests?: readonly WeddingGuestTrackingRow[] | null;
  assignments?: readonly WeddingSeatingOptimizationAssignment[] | null;
  baseSeatingFingerprint?: string | null;
  acknowledgedChangeIds?: readonly string[] | null;
  limit?: number | null;
};

function clean(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function stableHash(value: string): string {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

function latestResponse(guest: WeddingGuestTrackingRow) {
  return (guest.eventResponses ?? []).slice().sort((left, right) => {
    const revisionDifference = (right.revision ?? -1) - (left.revision ?? -1);
    return revisionDifference || clean(right.respondedAt).localeCompare(clean(left.respondedAt));
  })[0] ?? null;
}

function priorityRank(priority: WeddingSeatingChange["priority"]): number {
  if (priority === "urgent") return 0;
  if (priority === "high") return 1;
  return 2;
}

function change(input: Omit<WeddingSeatingChange, "id">): WeddingSeatingChange {
  return { ...input, id: `${input.kind}:${input.guestId}:${input.tableId ?? "unseated"}:${input.inputRevision}` };
}

export function buildWeddingSeatingChangeReview(input: ReviewInput): WeddingSeatingChangeReview {
  const assignmentByPerson = new Map((input.assignments ?? []).map((item) => [item.personId, item]));
  const changes: WeddingSeatingChange[] = [];
  const inputRevisionLabels: string[] = [];
  const guests = (input.guests ?? []).slice().sort((left, right) => (
    left.displayName.localeCompare(right.displayName) || left.id.localeCompare(right.id)
  ));

  for (const guest of guests) {
    const assignment = assignmentByPerson.get(guest.personId || guest.id) ?? assignmentByPerson.get(guest.id) ?? null;
    const response = latestResponse(guest);
    const revisionLabel = `${guest.id}:${response?.revision ?? "none"}:${guest.rsvpStatus}`;
    inputRevisionLabels.push(revisionLabel);
    const common = {
      guestId: guest.id,
      guestLabel: guest.displayName,
      tableId: assignment?.tableId ?? null,
      seatId: assignment?.seatId ?? null,
      inputRevision: revisionLabel,
    };

    if (guest.rsvpStatus === "Attending" && !assignment) {
      changes.push(change({
        ...common,
        kind: "confirmed_unseated",
        priority: "high",
        title: `${guest.displayName} confirmed and needs a seat`,
        detail: "Their RSVP is accepted, but the current saved seating revision has no table or chair for them.",
        nextActionLabel: "Choose a seat",
      }));
    }
    if (guest.rsvpStatus === "Not attending" && assignment) {
      changes.push(change({
        ...common,
        kind: "declined_assigned",
        priority: "high",
        title: `${guest.displayName}'s chair can be released`,
        detail: `They are no longer attending, but remain assigned to ${assignment.tableLabel}${assignment.seatId ? " at a specific chair" : ""}. No other guest has been moved.`,
        nextActionLabel: "Review chair",
      }));
    }
    if (guest.rsvpStatus === "Attending" && response?.guestRole === "plus_one" && (response.namePending || !clean(response.companionToPersonId))) {
      changes.push(change({
        ...common,
        kind: "plus_one_context",
        priority: "high",
        title: `${guest.displayName} needs party context`,
        detail: "This plus-one is attending, but the saved RSVP does not identify the guest or household they should be considered with.",
        nextActionLabel: "Confirm party",
      }));
    }
    if (response?.changed && response.lockedAt) {
      changes.push(change({
        ...common,
        kind: "post_lock_change",
        priority: "urgent",
        title: `${guest.displayName} changed a locked response`,
        detail: "The response changed after it was locked. Check the final count and seating before sharing a revised plan.",
        nextActionLabel: "Review response",
      }));
    }
    if (response?.changed && assignment && guest.rsvpStatus === "Attending" && clean(guest.mealPreference)) {
      changes.push(change({
        ...common,
        kind: "meal_recheck",
        priority: "normal",
        title: `Recheck ${guest.displayName}'s meal at ${assignment.tableLabel}`,
        detail: "Their RSVP changed. The current meal choice remains saved, but the table meal count should be checked before a caterer export.",
        nextActionLabel: "Check meal",
      }));
    }
    if (response?.changed && assignment && guest.rsvpStatus === "Attending" && clean(guest.accessibilityNote)) {
      changes.push(change({
        ...common,
        kind: "accessibility_recheck",
        priority: "high",
        title: `Recheck access at ${assignment.tableLabel}`,
        detail: `${guest.displayName}'s RSVP changed and has a private accessibility note. Confirm the placement without exposing the note in public or general vendor output.`,
        nextActionLabel: "Check placement",
      }));
    }
  }

  const acknowledgedChangeIds = new Set(input.acknowledgedChangeIds ?? []);
  const sorted = changes
    .filter((item) => !acknowledgedChangeIds.has(item.id))
    .sort((left, right) => priorityRank(left.priority) - priorityRank(right.priority)
      || left.guestLabel.localeCompare(right.guestLabel)
      || left.kind.localeCompare(right.kind))
    .slice(0, Math.max(1, Math.min(20, Math.trunc(input.limit ?? 12))));
  const baseSeatingFingerprint = clean(input.baseSeatingFingerprint) || "no-saved-seating";
  const fingerprint = stableHash([
    baseSeatingFingerprint,
    ...inputRevisionLabels,
    ...sorted.map((item) => item.id),
  ].join("|"));
  return {
    fingerprint,
    baseSeatingFingerprint,
    inputRevisionLabels,
    changes: sorted,
    summaryLabel: sorted.length === 0
      ? "No RSVP changes need seating review."
      : `${sorted.length} seating check${sorted.length === 1 ? "" : "s"} from the latest guest responses. No one has been moved.`,
    hasChanges: sorted.length > 0,
  };
}

export function weddingSeatingChangeReviewEvidenceToAfpSendInput(input: {
  review: WeddingSeatingChangeReview;
  metadata?: unknown;
  action?: WeddingSeatingChangeReviewEvidence["action"];
  createdAt?: string;
}): SendAfpMessageInput {
  const metadata = normalizeWeddingPlanningMetadata(input.metadata);
  const createdAt = input.createdAt ?? new Date().toISOString();
  const action = input.action ?? "acknowledged";
  return {
    thread_id: `wedding_seating:${safeWeddingLabel(metadata.responseWorkspaceId)}`,
    from: "system://wedding-planning",
    to: ["agent://wedding-planning", "agent://decision-queue"],
    timestamp: createdAt,
    type: "ledger",
    kind: "wedding_seating_change_review",
    subtype: "wedding_seating_change_review",
    content: {
      ledger_kind: "wedding_seating_change_review",
      review_fingerprint: input.review.fingerprint,
      base_seating_fingerprint: input.review.baseSeatingFingerprint,
      change_ids: input.review.changes.map((item) => item.id),
      review_action: action,
      created_at: createdAt,
      markdown: action === "acknowledged"
        ? "# Seating changes reviewed\n\nThe couple kept the current seating plan for this RSVP revision."
        : "# Seating changes reopened",
    },
    references: [
      { type: "wedding_plan", target: metadata.weddingPlanId, label: "Wedding plan" },
      { type: "response_workspace", target: metadata.responseWorkspaceId, label: "Wedding workspace" },
    ],
    supertags: [
      ...metadata.supertags,
      "wedding_seating",
      "wedding_seating:change_review",
      `wedding_seating_change_review:${action}`,
    ],
    metadata: {
      ...metadata,
      seating_change_review: true,
      seating_change_review_fingerprint: input.review.fingerprint,
      e2ee_required: true,
    },
    store_in_relational: true,
  };
}

export function weddingSeatingChangeReviewEvidenceFromAfpMessage(
  message: AfpMessage,
): WeddingSeatingChangeReviewEvidence | null {
  if (message.kind !== "wedding_seating_change_review" && message.subtype !== "wedding_seating_change_review") return null;
  const content = message.content && typeof message.content === "object"
    ? message.content as Record<string, unknown>
    : {};
  const reviewFingerprint = clean(content.review_fingerprint);
  const action = clean(content.review_action);
  if (!reviewFingerprint || (action !== "acknowledged" && action !== "reopen")) return null;
  return {
    reviewFingerprint,
    baseSeatingFingerprint: clean(content.base_seating_fingerprint) || "no-saved-seating",
    changeIds: Array.isArray(content.change_ids)
      ? content.change_ids.map(clean).filter(Boolean).slice(0, 20)
      : [],
    action,
    createdAt: clean(content.created_at) || message.timestamp,
  };
}
