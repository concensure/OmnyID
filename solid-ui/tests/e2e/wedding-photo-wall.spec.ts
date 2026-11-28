import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const viewport of [{ width: 320, height: 720 }, { width: 390, height: 844 }, { width: 1280, height: 800 }]) {
  test(`a full Photo Wall remains accessible and bounded at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/workspace/e2e/wedding-photo-wall.html", { waitUntil: "networkidle" });

    await expect(page.getByRole("heading", { name: "Photo Wall" })).toBeVisible();
    await expect(page.getByText("1000 kB of 1 MB previews")).toBeVisible();
    await expect(page.getByText("0 photo slots remain")).toBeVisible();
    await expect(page.getByRole("list", { name: "Photo Wall previews" }).getByRole("listitem")).toHaveCount(100);
    await expect(page.getByAltText("Wedding memory 1", { exact: true })).toBeVisible();
    await expect(page.getByAltText("Wedding memory 100", { exact: true })).toBeAttached();
    await expect(page.getByText("Preview quality")).toHaveCount(100);
    await expect(page.getByRole("button", { name: "Add previews" })).toBeDisabled();

    if (viewport.width === 1280) {
      await page.getByRole("button", { name: "Edit wall" }).click();
      await expect(page.getByLabel("New chapter title")).toBeVisible();
      await expect(page.getByRole("button", { name: "Move Wedding memory 1 later" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Set cover" })).toHaveCount(100);
      await expect(page.getByRole("button", { name: "Replace preview" })).toHaveCount(100);
      await expect(page.getByRole("button", { name: "Add zoom quality" })).toHaveCount(100);
      await expect(page.getByRole("button", { name: "Add zoom quality" }).first()).toBeDisabled();
      await page.getByRole("button", { name: "Open Wedding memory 1", exact: true }).click();
      await expect(page.getByRole("dialog", { name: "Photo Wall viewer" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Zoom in" })).toBeVisible();
      await page.getByRole("button", { name: "Close viewer" }).click();
      await page.getByRole("button", { name: "Remove" }).first().click();
      await expect(page.getByText("Remove this preview from your private Photo Wall? It cannot be restored from the soft preview.")).toBeVisible();
      await expect(page.getByRole("button", { name: "Remove preview" })).toBeVisible();
    }

    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    const accessibility = await new AxeBuilder({ page }).analyze();
    expect(accessibility.violations.filter(({ impact }) => impact === "serious" || impact === "critical")).toEqual([]);
  });
}
