import { WEDDING_VENDOR_CHECKLIST } from "./weddingVendorChecklistState";

export const coverageCategories = WEDDING_VENDOR_CHECKLIST.map(item => ({ id: `coverage-category:${item.id}`, categoryId: item.id, title: item.label, terms: item.searchTerms }));
export function decisionCategory(item: { id: string; actionMetadata?: Record<string, unknown> | null }): string | null {
  if (item.id.startsWith("coverage-category:")) return item.id.slice("coverage-category:".length);
  const metadata = item.actionMetadata ?? {};
  return typeof metadata.vendor_lead_time_category_id === "string" ? metadata.vendor_lead_time_category_id : null;
}
export function categoryMatches(item: { id: string; actionMetadata?: Record<string, unknown> | null }, categoryId: string): boolean {
  return decisionCategory(item) === categoryId;
}

export function categoryDecisionFollowUps<T extends { id: string; actionMetadata?: Record<string, unknown> | null }>(items: readonly T[], id: string): T[] {
  return id.startsWith("coverage-category:") ? items.filter(item => item.id !== id && categoryMatches(item, id.slice("coverage-category:".length))) : [];
}
