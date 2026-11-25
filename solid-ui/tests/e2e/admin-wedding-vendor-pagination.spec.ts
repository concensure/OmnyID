import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("admin vendors use category tags and bounded pages without losing fuzzy search", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/workspace/e2e/admin-wedding-vendor-pagination.html", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "Editable vendor database" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Venue", exact: true })).toBeVisible();
  await expect(page.getByText("Showing 1–10 of 29 matching vendors · Page 1 of 3")).toBeVisible();
  await expect(page.getByRole("article").filter({ hasText: "Venue 01" })).toBeVisible();
  await expect(page.getByRole("article").filter({ hasText: "Venue 11" })).toHaveCount(0);

  await page.getByRole("button", { name: "Next →", exact: true }).click();
  await expect(page.getByRole("article").filter({ hasText: "Venue 11" })).toBeVisible();
  await page.getByLabel("Vendors per page").selectOption("20");
  await expect(page.getByText("Showing 1–20 of 29 matching vendors · Page 1 of 2")).toBeVisible();

  await page.getByRole("button", { name: "Celebrant", exact: true }).click();
  await expect(page.getByText("Showing 1–4 of 4 matching vendors · Page 1 of 1")).toBeVisible();
  await page.getByLabel("Search all wedding vendors").fill("celebrnt 03");
  await expect(page.getByRole("article").filter({ hasText: "Celebrant 03" })).toBeVisible();
  await expect(page.getByText("Showing 1–1 of 1 matching vendors · Page 1 of 1")).toBeVisible();

  const accessibility = await new AxeBuilder({ page }).analyze();
  expect(accessibility.violations.filter(({ impact }) => impact === "serious" || impact === "critical")).toEqual([]);
});
