// @locs-version: 1.0
export const JUST_REGISTERED_KEY = "omnyid.just_registered";
export const ONBOARDING_DONE_KEY = "omnyid.onboarding.done";
const PHOTO_WALL_DEMO_EMAIL = "photo-wall-demo@omnyid.example";

/** Reserved non-customer fixture scope; never substitute a generated plan. */
export const PHOTO_WALL_DEMO_SCOPE = {
  weddingPlanId: "wedding_plan:omnyid-photo-wall-demo-v1",
  responseWorkspaceId: "response_workspace:omnyid-photo-wall-demo-v1",
} as const;

export function photoWallDemoScopeForEmail(email?: string | null): typeof PHOTO_WALL_DEMO_SCOPE | null {
  return email?.trim().toLowerCase() === PHOTO_WALL_DEMO_EMAIL ? PHOTO_WALL_DEMO_SCOPE : null;
}

/** The dedicated, non-customer Photo Wall demo starts at the product surface. */
export function shouldSkipOnboardingForEmail(email?: string | null): boolean {
  return photoWallDemoScopeForEmail(email) !== null;
}

function scopedKey(baseKey: string, userId?: string | null): string {
  const scope = userId?.trim();
  return scope ? `${baseKey}:${scope}` : baseKey;
}

export function loadOnboardingDone(userId?: string | null): boolean {
  const key = scopedKey(ONBOARDING_DONE_KEY, userId);
  try {
    const stored = localStorage.getItem(key);
    if (stored === "true") return true;
    if (stored === "false" || stored === null) return false;
    localStorage.setItem(key, "false");
    return false;
  } catch {
    return false;
  }
}

export function saveOnboardingDone(userId?: string | null): void {
  try {
    localStorage.setItem(scopedKey(ONBOARDING_DONE_KEY, userId), "true");
  } catch {
    // ignore storage failures
  }
}

export function shouldQueueOnboardingAfterLogin(input: {
  userId?: string | null;
  email?: string | null;
  weddingDeepLink: boolean;
}): boolean {
  const userId = input.userId?.trim();
  return Boolean(userId)
    && !shouldSkipOnboardingForEmail(input.email)
    && !input.weddingDeepLink
    && !loadOnboardingDone(userId);
}

export function completeWelcomeOnboarding(userId?: string | null): void {
  try {
    localStorage.removeItem(scopedKey(JUST_REGISTERED_KEY, userId));
  } catch {
    // ignore storage failures
  }
  saveOnboardingDone(userId);
}
