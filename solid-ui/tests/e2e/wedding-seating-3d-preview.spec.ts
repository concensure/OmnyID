import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  test(`private 3D seating preview recovers and stays usable at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/workspace/e2e/wedding-seating-3d-preview.html", { waitUntil: "networkidle" });

    await expect(page.getByRole("heading", { name: "Your room, revealed in 3D" })).toBeVisible();
    await expect(page.locator("canvas")).toHaveCount(1);
    await expect(page.getByText(/Nothing is sent or saved from this view/)).toBeVisible();
    await page.getByRole("button", { name: "Reveal room" }).click();
    await expect(page.getByRole("status")).toContainText("Miniature Reveal is complete");
    await page.getByText("Accessible seating list").click();
    await page.getByRole("button", { name: "Table 1", exact: true }).click();
    await expect(page.getByText("Selected table")).toBeVisible();
    await expect(page.locator("canvas")).toHaveAttribute("data-selected-kind", "table");
    await page.getByRole("button", { name: "Chair 1 · Guest 1", exact: true }).click();
    await expect(page.locator("canvas")).toHaveAttribute("data-selected-kind", "guest");
    await page.getByRole("button", { name: "Dance floor", exact: true }).click();
    await expect(page.locator("canvas")).toHaveAttribute("data-selected-kind", "dance_floor");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);

    const accessibility = await new AxeBuilder({ page }).analyze();
    expect(accessibility.violations.filter(({ impact }) => impact === "serious" || impact === "critical")).toEqual([]);

    await page.locator("canvas").dispatchEvent("webglcontextlost");
    await expect(page.getByRole("status")).toContainText("graphics context was lost");
    await page.getByRole("button", { name: "Back to seating plan" }).click();
    await expect(page.getByRole("button", { name: "Open preview again" })).toBeVisible();
    const reopenedAt = await page.evaluate(() => performance.now());
    await page.getByRole("button", { name: "Open preview again" }).click();
    await expect(page.getByText(/Nothing is sent or saved from this view/)).toBeVisible();
    const repeatOpenMs = await page.evaluate((startedAt) => performance.now() - startedAt, reopenedAt);
    console.info(`WED-412 repeat-open ${viewport.width}px: ${repeatOpenMs.toFixed(1)}ms`);
    expect(repeatOpenMs).toBeLessThan(3000);
  });
}

test("120 fictional guests render and the 40 guest reveal sustains the target frame cadence", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/workspace/e2e/wedding-seating-3d-preview.html?guests=120", { waitUntil: "networkidle" });
  await expect(page.locator("canvas")).toHaveCount(1);
  await expect(page.getByText(/Nothing is sent or saved from this view/)).toBeVisible();
  await page.goto("/workspace/e2e/wedding-seating-3d-preview.html?guests=40", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Reveal room" }).click();
  const cadence = await page.evaluate(async () => {
    const samples: number[] = [];
    await new Promise<void>((resolve) => {
      const tick = (now: number) => {
        samples.push(now);
        if (samples.length >= 31) resolve();
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    const duration = samples.at(-1)! - samples[0]!;
    return { fps: 30_000 / duration, duration };
  });
  console.info(`WED-412 Chromium ${page.context().browser()?.version() ?? "unknown"} 40-guest cadence: ${cadence.fps.toFixed(1)}fps over ${cadence.duration.toFixed(1)}ms`);
  expect(cadence.fps).toBeGreaterThanOrEqual(28);
});
