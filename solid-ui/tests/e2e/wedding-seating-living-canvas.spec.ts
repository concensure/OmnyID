import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const viewport of [
  { width: 320, height: 720 },
  { width: 375, height: 812 },
  { width: 390, height: 844 },
  { width: 1280, height: 900 },
]) {
  test(`living seating canvas keeps chair edits recoverable at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    if (viewport.width === 320) await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/workspace/e2e/wedding-seating-living-canvas.html", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Visual seating plan" })).toBeVisible();
    await expect(page.getByText("2 to seat")).toBeVisible();
    await expect(page.getByText(/Spacing planning aid: 1 close table pair/)).toBeVisible();
    await expect(page.getByText(/does not confirm venue, fire-safety or accessibility clearance/)).toBeVisible();
    await page.getByRole("button", { name: "Spacing aid on" }).click();
    await expect(page.getByText(/Spacing planning aid:/)).toHaveCount(0);
    await page.getByRole("button", { name: "Spacing aid off" }).click();

    await page.getByRole("button", { name: /Alex.*Drag to a table/ }).click();
    await page.getByRole("button", { name: "Table 1 empty chair 1. Drop or select a guest here." }).click();
    await expect(page.getByRole("button", { name: /Alex, Table 1 chair 1/ })).toBeVisible();
    await expect(page.getByText("1 to seat")).toBeVisible();

    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page.getByText("2 to seat")).toBeVisible();
    await page.getByRole("button", { name: "Redo" }).click();
    await expect(page.getByRole("button", { name: /Alex, Table 1 chair 1/ })).toBeVisible();

    await page.getByRole("button", { name: "Save visual seating plan" }).click();
    await expect(page.getByText("Fixture save prepared.")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    const accessibility = await new AxeBuilder({ page }).analyze();
    expect(accessibility.violations.filter(({ impact }) => impact === "serious" || impact === "critical")).toEqual([]);
  });
}

test("an explicit saved household can be selected and capacity-checked as one move", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/workspace/e2e/wedding-seating-living-canvas.html", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Alex's household (2)" }).click();
  await expect(page.getByText("2 selected")).toBeVisible();
  const table = page.getByRole("group", { name: /Table 1, 0 of 2 seats filled/ });
  await table.focus();
  await table.press("Enter");
  await expect(page.getByText("0 to seat")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("2 to seat")).toBeVisible();
});
