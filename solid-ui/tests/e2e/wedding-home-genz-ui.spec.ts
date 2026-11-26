import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function openFixture(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.goto("/workspace/e2e/wedding-home-genz-ui.html", { waitUntil: "networkidle" });
}

for (const viewport of [{ width: 320, height: 720 }, { width: 390, height: 844 }, { width: 1280, height: 800 }]) {
  test(`wedding home remains native-feeling and bounded at ${viewport.width}px`, async ({ page }, testInfo) => {
    await openFixture(page, viewport.width, viewport.height);
    await expect(page.getByText("Find vendors", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Wedding planning journey")).toBeVisible();
    await expect(page.getByLabel(/Plan & budget: \d+ of \d+ tasks done/)).toBeVisible();
    await expect(page.getByLabel(/Plan & budget: \d+ of \d+ tasks done/).locator("span").first()).toHaveCSS("background-color", "rgb(245, 158, 11)");
    await expect(page.getByText("Invalid AFP payload from provider")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "A wedding decision to review" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "What changed elsewhere" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Add guests", exact: true })).toBeVisible();

    const brandStyles = await page.evaluate(() => {
      const styles = (selector: string) => getComputedStyle(document.querySelector(selector)!);
      const search = styles('[data-wedding-surface="vendor-search"]');
      const countdown = styles('[data-wedding-surface="countdown"]');
      const decision = styles('[data-wedding-brand="v2"]');
      const primary = styles('button[aria-label="Search vendors"]');
      return {
        search: [search.backgroundColor, search.borderRadius, search.borderColor],
        countdown: [countdown.backgroundColor, countdown.borderRadius],
        decision: [decision.backgroundColor, decision.borderRadius, decision.borderLeftColor],
        primary: [primary.backgroundColor, primary.borderRadius],
      };
    });
    expect(brandStyles).toEqual({
      search: ["rgb(255, 255, 255)", "12px", "rgb(232, 226, 217)"],
      countdown: ["rgb(255, 255, 255)", "12px"],
      decision: ["rgb(255, 255, 255)", "12px", "rgb(15, 95, 90)"],
      primary: ["rgb(15, 95, 90)", "8px"],
    });

    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    const accessibility = await new AxeBuilder({ page }).analyze();
    expect(accessibility.violations.filter(({ impact }) => impact === "serious" || impact === "critical")).toEqual([]);

    await page.getByRole("button", { name: "Add guests", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("Current page: guests");

    if (viewport.width < 640) {
      const plannerNavigation = page.getByRole("navigation", { name: "Wedding planner" });
      const tabs = plannerNavigation.getByRole("tab");
      await expect(tabs).toHaveCount(5);
      await expect(page.getByRole("tab", { name: "Today" })).toBeVisible();
      await expect(page.getByRole("tab", { name: "Vendors", exact: true })).toBeVisible();
      await expect(page.getByRole("tab", { name: "Plan" })).toBeVisible();
      const navBox = await page.getByRole("navigation", { name: "Wedding planner" }).boundingBox();
      expect(navBox?.y).toBeGreaterThanOrEqual(viewport.height - 80);
      const touchTargets = await tabs.evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().height));
      expect(touchTargets.every((height) => height >= 44)).toBe(true);
      const clearance = await page.evaluate(() => {
        const navigation = document.querySelector<HTMLElement>("[data-wedding-mobile-tab-bar]");
        const content = document.querySelector<HTMLElement>(".wedding-mobile-tab-content");
        return {
          navigationHeight: navigation?.getBoundingClientRect().height ?? 0,
          publishedHeight: Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--wedding-mobile-tab-height")),
          contentPadding: content ? Number.parseFloat(getComputedStyle(content).paddingBottom) : 0,
        };
      });
      expect(clearance.publishedHeight).toBeGreaterThanOrEqual(clearance.navigationHeight);
      expect(clearance.contentPadding).toBeGreaterThan(clearance.navigationHeight);

      await page.getByRole("tab", { name: "More" }).click();
      const moreDialog = page.getByRole("dialog", { name: "More" });
      await expect(moreDialog).toBeVisible();
      await expect.poll(async () => {
        const box = await moreDialog.boundingBox();
        return Boolean(box && box.y + box.height <= viewport.height + 1);
      }).toBe(true);
      const dialogBox = await moreDialog.boundingBox();
      expect(dialogBox?.x).toBeGreaterThanOrEqual(0);
      expect(dialogBox && dialogBox.x + dialogBox.width <= viewport.width + 1).toBe(true);
      expect(dialogBox?.y).toBeGreaterThanOrEqual(0);
      await page.getByRole("button", { name: "Close More" }).click();

      await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
      await page.waitForFunction(() => {
        const navigation = document.querySelector<HTMLElement>("[data-wedding-mobile-tab-bar]");
        const published = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--wedding-mobile-tab-height"));
        return Boolean(navigation && published >= navigation.getBoundingClientRect().height);
      });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
      const enlargedClearance = await page.evaluate(() => {
        const navigation = document.querySelector<HTMLElement>("[data-wedding-mobile-tab-bar]")!;
        const content = document.querySelector<HTMLElement>(".wedding-mobile-tab-content")!;
        return Number.parseFloat(getComputedStyle(content).paddingBottom) > navigation.getBoundingClientRect().height;
      });
      expect(enlargedClearance).toBe(true);
      await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
    }
    if (viewport.width === 320) await page.screenshot({ path: testInfo.outputPath("wedding-home-320.png"), fullPage: true });
  });
}
