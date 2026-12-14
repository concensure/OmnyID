import { WEDDING_VENDOR_CHECKLIST } from "./weddingVendorChecklistState";
import { topicMatches } from "./weddingDecisionTopics";

export const coverageCategories = WEDDING_VENDOR_CHECKLIST.map(item => ({ id: `coverage-category:${item.id}`, categoryId: item.id, title: item.label, terms: item.searchTerms }));
export function decisionCategory(item: { id: string; actionMetadata?: Record<string, unknown> | null }): string | null {
  if (item.id.startsWith("coverage-category:")) return item.id.slice("coverage-category:".length);
  const metadata = item.actionMetadata ?? {};
  return typeof metadata.vendor_lead_time_category_id === "string" ? metadata.vendor_lead_time_category_id : null;
}
export function categoryMatches(item: { id: string; actionMetadata?: Record<string, unknown> | null }, categoryId: string): boolean {
  return decisionCategory(item) === categoryId;
}

export function categoryDecisionFollowUps<T extends { id: string; parentDecisionId?: string | null; actionMetadata?: Record<string, unknown> | null }>(items: readonly T[], id: string): T[] {
  if (!id.startsWith("coverage-category:") && !id.startsWith("coverage-topic:")) return [];
  const matches = items.filter(item => item.id !== id && (id.startsWith("coverage-topic:") ? topicMatches(item, id) : categoryMatches(item, id.slice("coverage-category:".length))));
  const ids = new Set(matches.map(item => item.id));
  return items.filter(item => {
    const metadata = item.actionMetadata ?? {};
    return ids.has(item.id) || (item.parentDecisionId && ids.has(item.parentDecisionId))
      || ["parent_decision_id", "causal_parent_id", "source_decision_id", "depends_on_decision_id"].some(key => typeof metadata[key] === "string" && ids.has(metadata[key] as string))
      || (Array.isArray(metadata.depends_on_decision_ids) && metadata.depends_on_decision_ids.some(value => typeof value === "string" && ids.has(value)));
  });
}
