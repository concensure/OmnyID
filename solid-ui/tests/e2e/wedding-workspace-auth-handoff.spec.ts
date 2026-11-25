import { expect, test } from "@playwright/test";

test("OAuth-style session handoff never leaves the workspace blank", async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("omnyid.preview.session", JSON.stringify({
      token: "synthetic-oauth-session",
      user: {
        id: "oauth-render-regression",
        email: "oauth-render@omnyid.test",
        display_name: "OAuth render regression",
        auth_provider: "google",
      },
    }));
  });
  const startupErrors: string[] = [];
  page.on("pageerror", (error) => startupErrors.push(error.message));

  await page.goto("/workspace/?view=search&source=wedding", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#root")).not.toBeEmpty();
  await expect(page.locator("html")).toHaveAttribute("data-workspace-mounted", "true");
  await expect(page.locator("#workspace-boot-status")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Reload a fresh copy" })).toHaveCount(0);
  expect(startupErrors).toEqual([]);
});

test("signed-out mobile users see the bounded Beta notice without a clipped form", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/workspace/?open_auth=1", { waitUntil: "domcontentloaded" });
  await expect(page.getByText("OmnyID is currently in Beta")).toBeVisible();
  await expect(page.getByText(/Google sign-in works only for Google accounts approved as Beta testers/)).toBeVisible();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate((element) => element.scrollHeight <= element.clientHeight || getComputedStyle(element).overflowY === "auto")).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});

