// @locs-version: 1.0
import type { WeddingEntrySource } from "@/lib/weddingEntrySourceState";
import type { WorkspaceLens } from "@/lib/workspaceLensState";

export type InitialWeddingPresentationInput = {
  operator: boolean;
  authSource?: string | null;
  fromQuiz?: string | null;
  workspaceLens?: WorkspaceLens | null;
  weddingEntrySource?: WeddingEntrySource | null;
};

/** Decides the pre-render Wedding theme without reading private profile data. */
export function shouldApplyInitialWeddingPresentation(
  input: InitialWeddingPresentationInput,
): boolean {
  if (input.operator) return false;
  return input.authSource === "wedding"
    || input.authSource === "marketing"
    || input.authSource === "wedding_quiz"
    || input.authSource === "proposal_yes"
    || input.fromQuiz === "quiz"
    || input.workspaceLens === "wedding"
    || input.weddingEntrySource === "wedding_site"
    || input.weddingEntrySource === "wedding_quiz";
}

export function initialWorkspaceLensForWeddingEntry(input: {
  operator: boolean;
  adminWorkspaceRoute: boolean;
  authSource?: string | null;
  hasSavedLens: boolean;
  savedLens: WorkspaceLens;
  weddingEntrySource?: WeddingEntrySource | null;
}): WorkspaceLens {
  if (input.operator || input.adminWorkspaceRoute) return "general";
  if (["wedding", "marketing", "wedding_quiz", "proposal_yes"].includes(input.authSource ?? "")) return "wedding";
  if (input.hasSavedLens) return input.savedLens;
  return input.weddingEntrySource ? "wedding" : input.savedLens;
}

export function shouldRecoverWeddingEntryFromAccountProfile(input: {
  operator: boolean;
  adminWorkspaceRoute: boolean;
  hasSavedLens: boolean;
  hasExplicitView: boolean;
  profileKind?: string | null;
  profileStatus?: string | null;
}): boolean {
  return !input.operator
    && !input.adminWorkspaceRoute
    && !input.hasSavedLens
    && !input.hasExplicitView
    && input.profileKind === "wedding_planning"
    && input.profileStatus === "active";
}
