import type { AfpMessage } from "@/lib/api";
import type { WeddingWorkspaceMenuId } from "@/lib/weddingWorkspaceMenuState";

export type WeddingSharedActivityItem = {
  id: string;
  actorLabel: "You" | "Your partner";
  actionLabel: string;
  objectLabel: string;
  timestamp: string;
  target: WeddingWorkspaceMenuId;
};

type ActivityDefinition = {
  pattern: RegExp;
  actionLabel: string;
  objectLabel: string;
  target: WeddingWorkspaceMenuId;
};

const DEFINITIONS: ActivityDefinition[] = [
  { pattern: /wedding_budget|budget_allocation|budget_contribution/, actionLabel: "updated", objectLabel: "the Wedding budget", target: "budget" },
  { pattern: /wedding_seating/, actionLabel: "updated", objectLabel: "the seating plan", target: "seating" },
  { pattern: /wedding_rsvp|guest_response|meal_choice/, actionLabel: "updated", objectLabel: "guest and RSVP details", target: "guests" },
  { pattern: /wedding_task|task_assignment/, actionLabel: "updated", objectLabel: "a Wedding task", target: "tasks" },
  { pattern: /wedding_decision|decision_selection/, actionLabel: "updated", objectLabel: "a Wedding decision", target: "home" },
  { pattern: /wedding_custom_surface/, actionLabel: "updated", objectLabel: "a Wedding page card", target: "home" },
  { pattern: /wedding_runsheet/, actionLabel: "updated", objectLabel: "the run sheet", target: "timeline" },
  { pattern: /wedding_partner|shared_contact/, actionLabel: "updated", objectLabel: "Wedding collaboration access", target: "people" },
];

function metadata(message: AfpMessage): Record<string, unknown> {
  return message.metadata && typeof message.metadata === "object" && !Array.isArray(message.metadata)
    ? message.metadata as Record<string, unknown>
    : {};
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/**
 * Content-light by design: only an allowlisted event kind, actor relation,
 * object class and timestamp are projected. Message content, private notes,
 * guest names and vendor text never enter this feed.
 */
export function buildWeddingSharedActivity(input: {
  messages: readonly AfpMessage[];
  weddingPlanId: string;
  responseWorkspaceId: string;
  currentUserId?: string | null;
  limit?: number;
}): WeddingSharedActivityItem[] {
  const currentUserId = text(input.currentUserId);
  const planId = text(input.weddingPlanId);
  const workspaceId = text(input.responseWorkspaceId);
  const rows = input.messages.flatMap((message): WeddingSharedActivityItem[] => {
    const meta = metadata(message);
    const actorUserId = text(meta.actorUserId ?? meta.actor_user_id);
    const ownerUserId = text(meta.ownerUserId ?? meta.owner_user_id);
    const messagePlanId = text(meta.weddingPlanId ?? meta.wedding_plan_id);
    const messageWorkspaceId = text(meta.responseWorkspaceId ?? meta.response_workspace_id);
    if (!actorUserId || !ownerUserId || messagePlanId !== planId || messageWorkspaceId !== workspaceId) return [];
    const kind = `${message.kind ?? ""} ${message.subtype ?? ""} ${text(meta.ledger_kind)}`.toLowerCase();
    const definition = DEFINITIONS.find((candidate) => candidate.pattern.test(kind));
    if (!definition || !Number.isFinite(Date.parse(message.timestamp))) return [];
    return [{
      id: message.id,
      actorLabel: currentUserId && actorUserId === currentUserId ? "You" : "Your partner",
      actionLabel: definition.actionLabel,
      objectLabel: definition.objectLabel,
      timestamp: message.timestamp,
      target: definition.target,
    }];
  });
  rows.sort((left, right) => Date.parse(right.timestamp) - Date.parse(left.timestamp));
  return rows.slice(0, Math.max(1, Math.min(input.limit ?? 12, 30)));
}

export function weddingSharedActivitySince(items: readonly WeddingSharedActivityItem[], cursor: string | null): WeddingSharedActivityItem[] {
  const cursorTime = cursor ? Date.parse(cursor) : Number.NaN;
  if (!Number.isFinite(cursorTime)) return [...items];
  return items.filter((item) => Date.parse(item.timestamp) > cursorTime);
}
