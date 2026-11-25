import type { WeddingHomeSectionId } from "@/lib/weddingHomeSectionPolicyState";
import { weddingAccountScopedStorageKey } from "@/lib/weddingLocalAccountScope";
import type { WeddingWorkspaceMenuId } from "@/lib/weddingWorkspaceMenuState";

export type WeddingAssistantWorkspaceCommand =
  | { kind: "focus_home_card"; sectionId: WeddingHomeSectionId }
  | { kind: "reorder_home_card"; sectionId: WeddingHomeSectionId; placement: "first" | "last" | "before" | "after"; relativeTo: WeddingHomeSectionId | null }
  | { kind: "add_home_photo" }
  | { kind: "prepare_seating_assignment"; guestLabel: string; tableLabel: string; seatLabel: string | null };

export type WeddingAssistantWorkspaceCommandEnvelope = {
  target: WeddingWorkspaceMenuId;
  command: WeddingAssistantWorkspaceCommand;
  stagedAt: string;
};

const STORAGE_KEY = "omnyid.wedding-assistant.workspace-command.v1";
export const WEDDING_ASSISTANT_WORKSPACE_COMMAND_EVENT = "omnyid:wedding-assistant-workspace-command";

function storageKey(): string {
  return weddingAccountScopedStorageKey(STORAGE_KEY);
}

export function stageWeddingAssistantWorkspaceCommand(
  target: WeddingWorkspaceMenuId,
  command: WeddingAssistantWorkspaceCommand,
  storage: Storage = localStorage,
): WeddingAssistantWorkspaceCommandEnvelope {
  const envelope = { target, command, stagedAt: new Date().toISOString() };
  storage.setItem(storageKey(), JSON.stringify(envelope));
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(WEDDING_ASSISTANT_WORKSPACE_COMMAND_EVENT, { detail: envelope }));
  }
  return envelope;
}

export function peekWeddingAssistantWorkspaceCommand(storage: Storage = localStorage): WeddingAssistantWorkspaceCommandEnvelope | null {
  try {
    const raw = storage.getItem(storageKey());
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WeddingAssistantWorkspaceCommandEnvelope>;
    if (!parsed.target || !parsed.command || typeof parsed.stagedAt !== "string") return null;
    return parsed as WeddingAssistantWorkspaceCommandEnvelope;
  } catch {
    return null;
  }
}

export function consumeWeddingAssistantWorkspaceCommand(
  target: WeddingWorkspaceMenuId,
  acceptedKinds: readonly WeddingAssistantWorkspaceCommand["kind"][],
  storage: Storage = localStorage,
): WeddingAssistantWorkspaceCommandEnvelope | null {
  const envelope = peekWeddingAssistantWorkspaceCommand(storage);
  if (!envelope || envelope.target !== target || !acceptedKinds.includes(envelope.command.kind)) return null;
  storage.removeItem(storageKey());
  return envelope;
}

export function dispatchWeddingAssistantWorkspaceCommand(action: {
  target: WeddingWorkspaceMenuId;
  command?: WeddingAssistantWorkspaceCommand | null;
}): void {
  if (!action.command) return;
  stageWeddingAssistantWorkspaceCommand(action.target, action.command);
}

const HOME_SECTION_ALIASES: Array<[RegExp, WeddingHomeSectionId]> = [
  [/\b(decision(?: focus)?|decision card)\b/i, "decision_focus"],
  [/\b(vendor search|find vendors?)\b/i, "vendor_search"],
  [/\b(quote repl(?:y|ies)|vendor repl(?:y|ies))\b/i, "quote_replies"],
  [/\b(vendor follow[- ]?up|follow[- ]?ups?)\b/i, "vendor_follow_up"],
  [/\b(overview|wedding overview)\b/i, "overview"],
  [/\b(next step)\b/i, "next_step"],
  [/\b(notices?)\b/i, "notice"],
  [/\b(status)\b/i, "status"],
  [/\b(threads?|messages?)\b/i, "threads"],
  [/\b(resilience|backup plan)\b/i, "resilience"],
  [/\b(approval(?: queue)?)\b/i, "approval"],
  [/\b(photos?|pictures?|images?)\b/i, "photos"],
  [/\b(shared activity|activity|catch[- ]?up)\b/i, "activity"],
];

function sectionMatches(text: string): Array<{ id: WeddingHomeSectionId; index: number }> {
  return HOME_SECTION_ALIASES.flatMap(([pattern, id]) => {
    const match = pattern.exec(text);
    return match ? [{ id, index: match.index }] : [];
  }).sort((left, right) => left.index - right.index);
}

function cleanHint(value: string): string {
  return value.trim().replace(/^["']|["'.,!?]+$/g, "").replace(/\s+/g, " ").slice(0, 100);
}

/**
 * Deterministic, current-account commands. The model never invents these and
 * never receives ledger data; mounted Wedding surfaces resolve the hints
 * against their already-authorised projection and keep durable saves gated.
 */
export function weddingAssistantWorkspaceCommand(question: string): {
  answer: string;
  target: WeddingWorkspaceMenuId;
  label: string;
  command: WeddingAssistantWorkspaceCommand;
} | null {
  const text = question.trim();
  const lower = text.toLowerCase();

  if (/\b(add|upload|insert|put)\b/.test(lower) && /\b(photo|picture|image)(?:\s+card)?\b/.test(lower)) {
    return {
      answer: "I’ll open Today at your photo cards and start the image picker. The photo stays in your signed-in Wedding workspace after you choose it.",
      target: "home",
      label: "Choose a photo for Today",
      command: { kind: "add_home_photo" },
    };
  }

  const seating = text.match(/\b(?:seat|put|move)\s+["']?(.+?)["']?\s+(?:at|on|to|into)\s+["']?((?:table|head table|bridal table)[^"',.!?]*?)["']?(?:\s+(?:chair|seat)\s*([\w-]+))?\s*[.!?]?$/i);
  if (seating) {
    const guestLabel = cleanHint(seating[1] ?? "");
    const tableLabel = cleanHint(seating[2] ?? "");
    const seatLabel = cleanHint(seating[3] ?? "") || null;
    if (guestLabel && tableLabel) return {
      answer: `I’ll open Seating and prepare ${guestLabel} at ${tableLabel}${seatLabel ? `, ${seatLabel}` : ""}. Review the highlighted unsaved plan, then use the existing save confirmation if it is right.`,
      target: "seating",
      label: "Preview the seating move",
      command: { kind: "prepare_seating_assignment", guestLabel, tableLabel, seatLabel },
    };
  }

  const sections = sectionMatches(text);
  if (/\b(move|reorder|put)\b/.test(lower) && /\b(card|section|photos?|overview|decision|activity|vendor|quote|approval|resilience)\b/.test(lower) && sections[0]) {
    const sectionId = sections[0].id;
    const relativeTo = sections.find((section) => section.id !== sectionId)?.id ?? null;
    const placement = /\b(first|top)\b/.test(lower) ? "first"
      : /\b(last|bottom)\b/.test(lower) ? "last"
        : /\b(after|below|under)\b/.test(lower) ? "after"
          : "before";
    return {
      answer: "I’ll reorder that Today card for this signed-in account. The shared Wedding records themselves do not move or change.",
      target: "home",
      label: "Reorder Today",
      command: { kind: "reorder_home_card", sectionId, placement, relativeTo },
    };
  }

  if (/\b(open|show|find|go to|take me to|jump to)\b/.test(lower) && sections[0]) {
    return {
      answer: "I’ll take you to that card and place it in view.",
      target: "home",
      label: "Open the card",
      command: { kind: "focus_home_card", sectionId: sections[0].id },
    };
  }
  return null;
}
