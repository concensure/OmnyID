import assert from "node:assert/strict";
import test from "node:test";

import {
  initialWorkspaceLensForWeddingEntry,
  shouldApplyInitialWeddingPresentation,
  shouldRecoverWeddingEntryFromAccountProfile,
} from "../src/lib/weddingInitialPresentationState.ts";

test("Wedding deep links and saved Wedding lens receive the larger typography before render", () => {
  assert.equal(shouldApplyInitialWeddingPresentation({ operator: false, authSource: "wedding" }), true);
  assert.equal(shouldApplyInitialWeddingPresentation({ operator: false, authSource: "proposal_yes" }), true);
  assert.equal(shouldApplyInitialWeddingPresentation({ operator: false, workspaceLens: "wedding" }), true);
  assert.equal(shouldApplyInitialWeddingPresentation({ operator: false, weddingEntrySource: "wedding_site" }), true);
});

test("operator and general workspaces do not inherit a stale Wedding presentation", () => {
  assert.equal(shouldApplyInitialWeddingPresentation({ operator: true, workspaceLens: "wedding" }), false);
  assert.equal(shouldApplyInitialWeddingPresentation({ operator: false, workspaceLens: "general" }), false);
});

test("a Wedding-origin account defaults to the Wedding lens without overriding admin or a saved general choice", () => {
  assert.equal(initialWorkspaceLensForWeddingEntry({
    operator: false, adminWorkspaceRoute: false, authSource: "wedding",
    hasSavedLens: false, savedLens: "general", weddingEntrySource: null,
  }), "wedding");
  assert.equal(initialWorkspaceLensForWeddingEntry({
    operator: false, adminWorkspaceRoute: false, authSource: "proposal_yes",
    hasSavedLens: false, savedLens: "general", weddingEntrySource: null,
  }), "wedding");
  assert.equal(initialWorkspaceLensForWeddingEntry({
    operator: false, adminWorkspaceRoute: false, authSource: null,
    hasSavedLens: true, savedLens: "general", weddingEntrySource: "wedding_site",
  }), "general");
  assert.equal(initialWorkspaceLensForWeddingEntry({
    operator: true, adminWorkspaceRoute: true, authSource: "wedding",
    hasSavedLens: false, savedLens: "wedding", weddingEntrySource: "wedding_site",
  }), "general");
});

test("an active Wedding account profile repairs a lost first-login route only when no deliberate route exists", () => {
  const base = {
    operator: false, adminWorkspaceRoute: false, hasSavedLens: false,
    hasExplicitView: false, profileKind: "wedding_planning", profileStatus: "active",
  };
  assert.equal(shouldRecoverWeddingEntryFromAccountProfile(base), true);
  assert.equal(shouldRecoverWeddingEntryFromAccountProfile({ ...base, hasSavedLens: true }), false);
  assert.equal(shouldRecoverWeddingEntryFromAccountProfile({ ...base, hasExplicitView: true }), false);
  assert.equal(shouldRecoverWeddingEntryFromAccountProfile({ ...base, operator: true }), false);
});
