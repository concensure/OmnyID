// @locs-version: 1.0
import type { WeddingDecisionRecordCard, WeddingNeedToKnowContextCard } from "@/lib/weddingResponseWorkspaceViewState";
import type { WeddingGuestFinalCountApproval } from "@/lib/weddingGuestFinalCountApprovalState";

export type WeddingMemoriesTimelineItem = {
  id: string;
  date: string;
  dateLabel: string;
  title: string;
  detail: string;
  kind: "engagement" | "wedding" | "venue" | "guest" | "decision";
};

function exactDate(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const match = value.match(/\b(20\d{2}-\d{2}-\d{2})(?=$|\D)/);
  return match ? match[1] : null;
}

function dateLabel(date: string): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-AU", {
    day: "numeric", month: "short", year: "numeric",
  });
}

function venueDecision(record: WeddingDecisionRecordCard): boolean {
  return /\b(venue|reception|ceremony|function room)\b/i.test([
    record.title,
    record.detailLabel,
    ...record.metadataLabels,
    ...record.evidenceLabels,
  ].join(" "));
}

function engagementDate(contextCards: readonly WeddingNeedToKnowContextCard[]): string | null {
  for (const card of contextCards) {
    for (const label of card.planningContext.relationshipFactLabels ?? []) {
      if (/\bengag(?:ed|ement)\b/i.test(label)) {
        const date = exactDate(label);
        if (date) return date;
      }
    }
  }
  return null;
}

function weddingDate(contextCards: readonly WeddingNeedToKnowContextCard[]): string | null {
  for (const card of contextCards) {
    const date = exactDate(card.planningContext.dateOrSeason);
    if (date) return date;
  }
  return null;
}

/**
 * Builds an evidence-only memory timeline. It never guesses a milestone date:
 * future wedding and engagement rows are shown only when an exact saved date
 * exists, while decision and guest-count rows use their own audit timestamps.
 */
export function buildWeddingMemoriesDecisionTimeline(input: {
  contextCards: readonly WeddingNeedToKnowContextCard[];
  decisionRecords: readonly WeddingDecisionRecordCard[];
  approvedFinalCount?: WeddingGuestFinalCountApproval | null;
}): WeddingMemoriesTimelineItem[] {
  const result: WeddingMemoriesTimelineItem[] = [];
  const engagement = engagementDate(input.contextCards);
  if (engagement) result.push({
    id: `engagement:${engagement}`,
    date: engagement,
    dateLabel: dateLabel(engagement),
    title: "Engagement remembered",
    detail: "An engagement date was saved with your wedding details.",
    kind: "engagement",
  });
  const wedding = weddingDate(input.contextCards);
  if (wedding) result.push({
    id: `wedding:${wedding}`,
    date: wedding,
    dateLabel: dateLabel(wedding),
    title: "Wedding day set",
    detail: "Your wedding date is now anchoring the plan.",
    kind: "wedding",
  });
  for (const record of input.decisionRecords) {
    const date = record.metadataLabels.map(exactDate).find((value): value is string => Boolean(value));
    if (!date) continue;
    const isVenue = venueDecision(record);
    result.push({
      id: `decision:${record.id}`,
      date,
      dateLabel: dateLabel(date),
      title: isVenue ? "Venue direction saved" : "Decision saved",
      detail: record.title || record.detailLabel || "A wedding decision was recorded.",
      kind: isVenue ? "venue" : "decision",
    });
  }
  const finalCount = input.approvedFinalCount;
  const countDate = exactDate(finalCount?.approvedAt);
  if (finalCount && countDate) result.push({
    id: `guest-count:${finalCount.taskId}:${finalCount.optionId}`,
    date: countDate,
    dateLabel: dateLabel(countDate),
    title: "Guest list confirmed",
    detail: `${finalCount.headcount} guests approved for the final count.`,
    kind: "guest",
  });
  return result
    .sort((left, right) => left.date.localeCompare(right.date) || left.id.localeCompare(right.id))
    .filter((item, index, values) => values.findIndex((candidate) => candidate.id === item.id) === index)
    .slice(0, 12);
}
