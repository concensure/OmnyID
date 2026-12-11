import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const thisDirectory = dirname(fileURLToPath(import.meta.url));
const demoUrl = pathToFileURL(resolve(thisDirectory, "../../../wedding/userdemo/index.html")).href;

for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
  test(`public Wedding template demo stays self-contained and usable at ${viewport.width}px`, async ({ page }) => {
    const networkRequests: string[] = [];
    page.on("request", (request) => {
      if (/^https?:/i.test(request.url())) networkRequests.push(request.url());
    });
    await page.setViewportSize(viewport);
    await page.goto(demoUrl, { waitUntil: "networkidle" });

    const readOnlyNotice = viewport.width > 760 ? page.locator(".read-only") : page.locator(".mobile-read-only");
    await expect(readOnlyNotice).toBeVisible();
    if (viewport.width > 760) await expect(page.getByText("Sample dates, figures and names are fictional.")).toBeVisible();
    await expect(page.locator(".brand-logo")).toHaveAttribute("src", "../assets/logo/omnyid-logo.png");
    await expect(page.getByText("Lodge your Notice of Intended Marriage (NOIM)")).toBeVisible();
    await expect(page.getByText("Legal requirement · fictional example")).toBeVisible();
    await expect(page.getByRole("link", { name: /Plan your wedding/ })).toHaveAttribute("href", "/wedding/");
    await expect(page.getByText("Sign in", { exact: true })).toHaveCount(0);
    expect(networkRequests).toEqual([]);

    const nav = viewport.width > 760 ? page.locator(".demo-sidebar") : page.locator(".mobile-nav");
    await nav.getByRole("button", { name: "Budget", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Budget, without losing the joy." })).toBeVisible();
    await expect(page.getByText("Illustrative figures")).toBeVisible();

    await nav.getByRole("button", { name: "Memories", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Our story, so far." })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);

    const accessibility = await new AxeBuilder({ page }).analyze();
    expect(accessibility.violations.filter(({ impact }) => impact === "serious" || impact === "critical")).toEqual([]);
  });
}
