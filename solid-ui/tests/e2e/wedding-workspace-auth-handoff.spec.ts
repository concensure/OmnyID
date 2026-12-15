import { expect, test } from "@playwright/test";

test("OAuth-style session handoff never leaves the workspace blank", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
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
  await expect(page).toHaveURL(/view=response_queue/);
  await expect(page.locator("#root")).not.toBeEmpty();
  await expect(page.locator("html")).toHaveAttribute("data-workspace-mounted", "true");
  await expect(page.locator("#workspace-boot-status")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Reload a fresh copy" })).toHaveCount(0);
  await expect(page.getByText("Your wedding plan could not be checked just now")).toHaveCount(0);
  const plannerNavigation = page.getByRole("navigation", { name: "Wedding planner" });
  await expect(plannerNavigation).toBeVisible({ timeout: 20_000 });
  const scrollRoot = page.locator("[data-wedding-mobile-scroll-root]");
  const scrollBox = await scrollRoot.boundingBox();
  expect(scrollBox?.y).toBe(0);
  expect(scrollBox?.height).toBeGreaterThanOrEqual(843);
  const decisionActions = page.getByRole("navigation", { name: "Decision actions" });
  await expect(decisionActions).toBeVisible();
  const actionBox = await decisionActions.boundingBox();
  const plannerBox = await plannerNavigation.boundingBox();
  expect(actionBox && plannerBox ? actionBox.y + actionBox.height <= plannerBox.y + 1 : false).toBe(true);
  const today = plannerNavigation.getByRole("tab", { name: "Today" });
  const vendors = plannerNavigation.getByRole("tab", { name: "Vendors" });
  await expect(today).toHaveAttribute("aria-selected", "true");
  await vendors.click();
  await expect(vendors).toHaveAttribute("aria-selected", "true");
  await today.click();
  await expect(today).toHaveAttribute("aria-selected", "true");
  const openDecision = decisionActions.getByRole("button").last();
  await openDecision.click();
  const openedDecisionCard = page.locator('[data-wedding-mobile-opened-card="decision_focus"]');
  await expect(openedDecisionCard).toBeVisible();
  await expect(openedDecisionCard).toBeFocused();

  for (const menu of ["budget", "plan", "people", "tasks", "documents", "seating"] as const) {
    await page.evaluate((nextMenu) => {
      window.dispatchEvent(new CustomEvent("omnyid:wedding-workspace-menu", { detail: { menu: nextMenu } }));
    }, menu);
    await expect(page).toHaveURL(new RegExp(`weddingMenu=${menu}`));
    await expect(page.locator("#wedding-tabpanel")).toBeVisible();
    const containment = await page.evaluate(() => {
      const root = document.querySelector<HTMLElement>("[data-wedding-mobile-scroll-root]");
      const spatial = (element: Element) => Boolean(element.closest("[data-wedding-spatial-canvas]"));
      const horizontalScrollers = root ? Array.from(root.querySelectorAll<HTMLElement>("*"))
        .filter((element) => {
          const style = getComputedStyle(element);
          return !spatial(element)
            && (style.overflowX === "auto" || style.overflowX === "scroll")
            && element.scrollWidth > element.clientWidth + 1;
        })
        .map((element) => element.getAttribute("aria-label") || element.className || element.tagName)
        .slice(0, 5) : [];
      return {
        documentContained: document.documentElement.scrollWidth <= document.documentElement.clientWidth,
        rootContained: Boolean(root && root.scrollWidth <= root.clientWidth + 1),
        horizontalScrollers,
      };
    });
    expect(containment).toEqual({ documentContained: true, rootContained: true, horizontalScrollers: [] });
  }
  expect(startupErrors).toEqual([]);
});

test("signed-out mobile users see the bounded Beta notice without a clipped form", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/workspace/?open_auth=1", { waitUntil: "domcontentloaded" });
  await expect(page.getByText("OmnyID is currently in Beta")).toBeVisible();
  await expect(page.getByRole("button", {name: "Continue as guest"})).toBeVisible();
  await expect(page.getByText(/Guest records are temporary/)).toBeVisible();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate((element) => element.scrollHeight <= element.clientHeight || getComputedStyle(element).overflowY === "auto")).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});

