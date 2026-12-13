import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";

const components = path.resolve(import.meta.dirname, "../src/components");

function weddingComponentFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) return weddingComponentFiles(absolute);
    if (!entry.name.startsWith("Wedding") || !entry.name.endsWith(".tsx")) return [];
    return [absolute];
  });
}

test("wedding phone views use vertical reflow instead of horizontal scrollers", () => {
  const offenders = weddingComponentFiles(components).flatMap((file) => {
    const source = readFileSync(file, "utf8");
    return source.match(/(?<!:)overflow-x-(?:auto|scroll)/g)?.map((token) => `${path.basename(file)}: ${token}`) ?? [];
  });

  assert.deepEqual(offenders, []);
});

test("the wedding mobile shell clips lateral page movement and evidence tables reflow", () => {
  const shell = readFileSync(path.join(components, "WeddingMobilePage.tsx"), "utf8");
  const tabBar = readFileSync(path.join(components, "WeddingMobileTabBar.tsx"), "utf8");
  const focusHome = readFileSync(path.join(components, "MobileFocusHome.tsx"), "utf8");
  const styles = readFileSync(path.resolve(import.meta.dirname, "../src/index.css"), "utf8");

  assert.match(shell, /overflow-x-clip/);
  assert.match(shell, /overscroll-x-none/);
  assert.match(shell, /--wedding-mobile-tab-height/);
  assert.match(tabBar, /ResizeObserver/);
  assert.match(tabBar, /--wedding-mobile-tab-height/);
  assert.match(focusHome, /--wedding-mobile-tab-height/);
  assert.match(styles, /\.wedding-mobile-dialog/);
  assert.match(styles, /max-height: calc\(100dvh/);
  assert.match(styles, /min-height: 2\.75rem/);
  assert.match(styles, /:focus-visible/);
  assert.match(styles, /\.wedding-responsive-table td::before/);
  assert.match(styles, /content: attr\(data-mobile-label\)/);
});

test("wedding modal surfaces opt into the shared visual-viewport contract", () => {
  const required = [
    "WeddingConfirmDialog.tsx",
    "WeddingDecisionPlanControls.tsx",
    "WeddingDecisionFocusCard.tsx",
    "WeddingBudgetEvidenceHub.tsx",
    "WeddingBoundaryManagementCard.tsx",
    "WeddingMobileMoreSheet.tsx",
    "WeddingPlannerWalkthrough.tsx",
    "WeddingRunSheetProfileToolbar.tsx",
    "WeddingRunSheetContextCards.tsx",
    "WeddingRunSheetSavedViews.tsx",
    "WeddingUploadFilesButton.tsx",
  ];
  const missing = required.filter((file) => !readFileSync(path.join(components, file), "utf8").includes("wedding-mobile-dialog"));
  assert.deepEqual(missing, []);
});

test("decision reminder actions clear the measured phone navigation", () => {
  const decision = readFileSync(path.join(components, "WeddingDecisionFocusCard.tsx"), "utf8");
  const focusDeck = readFileSync(path.join(components, "MobileFocusDeck.tsx"), "utf8");
  const measuredClearance = /pb-\[calc\(var\(--wedding-mobile-tab-height,3rem\)\+0\.75rem\)\]/;

  assert.match(decision, measuredClearance);
  assert.match(focusDeck, measuredClearance);
});
