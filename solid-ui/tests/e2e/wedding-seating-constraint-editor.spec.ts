import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const width of [320, 390, 1280]) {
  test(`private seating rules stay actionable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/workspace/e2e/wedding-seating-constraint-editor.html", { waitUntil: "domcontentloaded" });
    await page.getByRole("combobox", { name: "Guest", exact: true }).selectOption("alex");
    await page.getByRole("combobox", { name: "Other guest", exact: true }).selectOption("billie");
    await page.getByRole("textbox", { name: "Private note (optional)", exact: true }).fill("Couple-only context");
    await page.getByRole("button", { name: "Preview rule" }).click();
    await expect(page.getByRole("status")).toContainText("Preview");
    await page.getByRole("button", { name: "Save private rule" }).click();
    await expect(page.getByRole("status")).toHaveText("Private rule saved without moving a guest.");
    await expect(page.getByLabel("Saved private seating rules")).toContainText("Alex");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    const accessibility = await new AxeBuilder({ page }).analyze();
    expect(accessibility.violations.filter(({ impact }) => impact === "serious" || impact === "critical")).toEqual([]);
  });
}

test("private seating rules reflow at 200 percent zoom", async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 900 });
  await page.goto("/workspace/e2e/wedding-seating-constraint-editor.html", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => { document.documentElement.style.zoom = "2"; });
  await expect(page.getByRole("button", { name: "Preview rule" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});
