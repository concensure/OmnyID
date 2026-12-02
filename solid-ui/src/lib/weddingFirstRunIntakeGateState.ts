// @locs-version: 1.0
export type WeddingFirstRunIntakeGateInput = {
  hasTemplateLaunch: boolean;
  hasPersistedWorkspaceContent: boolean;
  followUpRequested: boolean;
  /** Reserved demo accounts open their prepared workspace instead of intake. */
  skipFirstRunIntake?: boolean;
};

export function shouldShowWeddingFirstRunIntake(input: WeddingFirstRunIntakeGateInput): boolean {
  return input.hasTemplateLaunch
    && !input.hasPersistedWorkspaceContent
    && !input.followUpRequested
    && !input.skipFirstRunIntake;
}
