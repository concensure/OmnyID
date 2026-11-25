import { normalizeWeddingHomeSectionOrder, WEDDING_HOME_SECTION_IDS, type WeddingHomeSectionId } from "@/lib/weddingHomeSectionPolicyState";
import { weddingAccountScopedStorageKey } from "@/lib/weddingLocalAccountScope";

function storageKey(scope: string): string {
  return weddingAccountScopedStorageKey(`omnyid:wedding_home_card_order:${scope}`);
}

export function loadWeddingHomeSectionOrder(scope: string): WeddingHomeSectionId[] {
  if (typeof localStorage === "undefined") return [...WEDDING_HOME_SECTION_IDS];
  try {
    return normalizeWeddingHomeSectionOrder(JSON.parse(localStorage.getItem(storageKey(scope)) ?? "[]"));
  } catch {
    return [...WEDDING_HOME_SECTION_IDS];
  }
}

export function saveWeddingHomeSectionOrder(scope: string, order: readonly WeddingHomeSectionId[]): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(storageKey(scope), JSON.stringify(normalizeWeddingHomeSectionOrder(order)));
  } catch {
    // Layout remains usable for the current page when storage is unavailable.
  }
}
