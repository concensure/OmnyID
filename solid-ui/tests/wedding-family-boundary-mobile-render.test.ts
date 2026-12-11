import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");
const intake = read("src/components/WeddingSiteIntakeWizard.tsx");
const boundary = read("src/components/WeddingBoundaryManagementCard.tsx");
const mobilePage = read("src/components/WeddingMobilePage.tsx");
const styles = read("src/index.css");
const app = read("src/App.tsx");
const contextPanels = read("src/components/WeddingWorkspaceContextPanels.tsx");
const governanceApi = read("src/lib/weddingBoundaryGovernanceApi.ts");
const boundaryAccess = read("src/components/WeddingBoundaryAccessManagementPanel.tsx");

test("atmosphere photographs toggle exact selections without technical image copy", () => {
  assert.match(intake, /selectedIndex >= 0/);
  assert.match(intake, /parts\.filter\(\(_, index\) => index !== selectedIndex\)/);
  assert.doesNotMatch(intake, /Select a photograph again to remove it\./);
  assert.doesNotMatch(intake, /local WebP thumbnails/i);
  assert.match(intake, /group flex min-w-0 flex-col/);
  assert.match(intake, /aspect-\[3\/2\] w-full max-w-none/);
});
test("Wedding mobile content removes the desktop outer frame while retaining a safe reading gutter", () => {
  assert.match(mobilePage, /wedding-mobile-content wedding-mobile-tab-content/);
  assert.match(styles, /\.wedding-mobile-content\s*\{[\s\S]*padding-inline-start: max\(1rem, env\(safe-area-inset-left\)\)/);
  assert.match(styles, /padding-inline-end: max\(1rem, env\(safe-area-inset-right\)\)/);
  assert.match(styles, /\[data-wedding-mobile-full-bleed\]/);
  assert.match(app, /weddingReturnContextActive\(\) && activeView\(\) === "response_queue" \? "p-0 sm:p-6"/);
  assert.match(app, /phone:rounded-none phone:border-0 phone:bg-transparent phone:shadow-none/);
});

test("Family boundaries prioritises request and household metrics and discloses existing controls", () => {
  assert.match(boundary, /Manage requests and family permissions/);
  assert.match(boundary, />Requests</);
  assert.match(boundary, /pendingReviewCount\(\)/);
  assert.match(boundary, />Households</);
  assert.match(boundary, /props\.state\.householdCount/);
  assert.match(boundary, /aria-controls="wedding-family-boundary-details"/);
  assert.match(boundary, /<Show when=\{expanded\(\)\}>/);
  assert.match(boundary, /focusSection\("wedding-boundary-requests"\)/);
  assert.match(boundary, /focusSection\("wedding-boundary-people"\)/);
  assert.match(boundary, /queueMicrotask\(\(\) => disclosureButton\?\.focus\(\)\)/);
  assert.match(boundary, /props\.state\.householdRows/);
  assert.match(boundary, /Edit group and allocation/);
  assert.match(boundary, /Invitation allocation/);
  assert.match(boundary, /Request deadline/);
  assert.match(boundary, /Replace rule/);
  assert.match(boundary, /Archive rule/);
  assert.match(boundary, /Split, merge or archive/);
  assert.match(boundary, /Confirm this household change/);
  assert.match(boundary, /No invitation is sent and no attendance or spend is inferred/);
  assert.match(contextPanels, /applyWeddingBoundaryRuleCommand/);
  assert.match(contextPanels, /applyWeddingBoundaryHouseholdCommand/);
  assert.match(governanceApi, /\/wedding\/boundaries\/rules\/commands/);
  assert.match(governanceApi, /\/wedding\/boundaries\/households\/commands/);
  assert.match(contextPanels, /weddingBoundaryLedgerObjectToAfpSendInput\(\{/);
  assert.match(contextPanels, /household_revision: currentRevision \+ 1/);
  assert.doesNotMatch(boundary, />Shared</);
});

test("Family access settings preserve touch targets and single-column mobile flow", () => {
  assert.match(boundaryAccess, /grid gap-4 xl:grid-cols-2/);
  assert.match(boundaryAccess, /sm:p-4/);
  assert.match(boundaryAccess, /min-h-11/);
  assert.match(boundaryAccess, /grid grid-cols-2 gap-2/);
  assert.doesNotMatch(boundaryAccess, /overflow-x-auto|whitespace-nowrap/);
});
