import test from "node:test";
import assert from "node:assert/strict";

import {
  completeWelcomeOnboarding,
  JUST_REGISTERED_KEY,
  loadOnboardingDone,
  ONBOARDING_DONE_KEY,
  photoWallDemoScopeForEmail,
  saveOnboardingDone,
  shouldSkipOnboardingForEmail,
  shouldQueueOnboardingAfterLogin,
} from "../src/lib/onboardingLocalState.ts";

const localStorageState = new Map<string, string>();

Object.assign(globalThis, {
  localStorage: {
    getItem(key: string) {
      return localStorageState.has(key) ? localStorageState.get(key)! : null;
    },
    setItem(key: string, value: string) {
      localStorageState.set(key, value);
    },
    removeItem(key: string) {
      localStorageState.delete(key);
    },
  },
});

test("onboarding local state defaults to not done for malformed stored values", () => {
  localStorageState.set(ONBOARDING_DONE_KEY, "1");
  assert.equal(loadOnboardingDone(), false);
  assert.equal(localStorageState.get(ONBOARDING_DONE_KEY), "false");
});

test("onboarding local state persists the explicit done flag", () => {
  saveOnboardingDone();
  assert.equal(localStorageState.get(ONBOARDING_DONE_KEY), "true");
  assert.equal(loadOnboardingDone(), true);
});

test("welcome onboarding completion clears the just-registered marker and marks onboarding done", () => {
  localStorageState.set(JUST_REGISTERED_KEY, "true");

  completeWelcomeOnboarding();

  assert.equal(localStorageState.has(JUST_REGISTERED_KEY), false);
  assert.equal(localStorageState.get(ONBOARDING_DONE_KEY), "true");
  assert.equal(loadOnboardingDone(), true);
});

test("completed onboarding never leaks from a deleted account to a recreated account", () => {
  localStorageState.clear();
  saveOnboardingDone("user-old");

  assert.equal(loadOnboardingDone("user-old"), true);
  assert.equal(loadOnboardingDone("user-new"), false);
  assert.equal(loadOnboardingDone(), false);
});

test("post-login onboarding is queued for a recreated account but not a wedding deep link", () => {
  localStorageState.clear();
  saveOnboardingDone("user-old");

  assert.equal(shouldQueueOnboardingAfterLogin({ userId: "user-new", weddingDeepLink: false }), true);
  assert.equal(shouldQueueOnboardingAfterLogin({ userId: "user-new", weddingDeepLink: true }), false);
  assert.equal(shouldQueueOnboardingAfterLogin({ userId: "user-old", weddingDeepLink: false }), false);
});

test("the dedicated Photo Wall demo never queues the generic onboarding questionnaire", () => {
  localStorageState.clear();

  assert.equal(shouldSkipOnboardingForEmail("PHOTO-WALL-DEMO@omnyid.example"), true);
  assert.deepEqual(photoWallDemoScopeForEmail("PHOTO-WALL-DEMO@omnyid.example"), {
    weddingPlanId: "wedding_plan:omnyid-photo-wall-demo-v1",
    responseWorkspaceId: "response_workspace:omnyid-photo-wall-demo-v1",
  });
  assert.equal(photoWallDemoScopeForEmail("couple@example.test"), null);
  assert.equal(shouldSkipOnboardingForEmail("couple@example.test"), false);
  assert.equal(shouldQueueOnboardingAfterLogin({
    userId: "demo-user",
    email: "photo-wall-demo@omnyid.example",
    weddingDeepLink: false,
  }), false);
});
