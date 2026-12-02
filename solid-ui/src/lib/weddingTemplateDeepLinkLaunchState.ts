// @locs-version: 1.0
import { buildTemplateCatalogState } from "@/lib/templateCatalogState";
import { photoWallDemoScopeForEmail } from "@/lib/onboardingLocalState";
import {
  buildWeddingNavigationIntentFromPresentationAction,
  dispatchWeddingNavigationIntent,
  type WeddingNavigationIntent,
} from "@/lib/weddingNavigationState";
import type { ViewName } from "@/lib/viewNames";

export type WeddingTemplateDeepLinkLaunchState = {
  viewTarget: ViewName;
  intent: WeddingNavigationIntent | null;
};

export function buildWeddingTemplateDeepLinkLaunch(email?: string | null): WeddingTemplateDeepLinkLaunchState {
  const weddingTemplate = buildTemplateCatalogState().find((item) => item.id === "wedding_planning");
  const demoScope = photoWallDemoScopeForEmail(email);
  return {
    viewTarget: weddingTemplate?.viewTarget ?? "response_queue",
    intent: demoScope ? buildWeddingNavigationIntentFromPresentationAction({
      kind: "open_planning_files",
      label: "Open Photo Wall demo",
      ...demoScope,
      sourceResponseId: null,
      artifactId: null,
      sectionId: "artifacts",
    }) : weddingTemplate?.launchIntent ?? null,
  };
}

export function dispatchWeddingTemplateDeepLinkLaunch(
  launch: WeddingTemplateDeepLinkLaunchState,
  target: Window = window,
): void {
  if (launch.intent) dispatchWeddingNavigationIntent(launch.intent, target);
}
