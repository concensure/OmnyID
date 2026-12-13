import { expect, test } from "@playwright/test";

test("metric furniture and layout locks survive browser recovery", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/workspace/e2e/wedding-seating-living-canvas.html?draft=1");
  await page.getByText("Room layout and furniture dimensions", { exact: true }).click();
  await page.getByLabel("Furniture", { exact: true }).selectOption("fixture-round");
  await page.getByLabel("Width (m)", { exact: true }).fill("2.2");
  await page.getByLabel("Width (m)", { exact: true }).press("Tab");
  await page.getByRole("button", { name: "Lock Round table", exact: true }).click();
  await expect(page.getByLabel("Width (m)", { exact: true })).toBeDisabled();
  await expect.poll(async () => page.evaluate(() => Object.keys(localStorage).filter(key => key.includes("seating.draft")).length)).toBe(1);
  await page.reload();
  await page.getByRole("button", { name: "Restore browser draft" }).click();
  await expect(page.getByRole("button", { name: "Unlock Round table", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Save visual seating plan" }).click();
  const saved = await page.evaluate(() => (window as any).__savedSeating.tableLayout[0]);
  expect(saved.widthMeters).toBe(2.2); expect(saved.depthMeters).toBe(2.2); expect(saved.layoutLocked).toBe(true);
});

test("guest lookup only sends the searched name and handles expired publication", async ({ page }) => {
  const requests: string[] = [];
  await page.route("**/wedding/seating/lookup/*", route => {
    const name = route.request().postDataJSON().name; requests.push(name);
    return route.fulfill({ json: { title: "Alex and Sam", event_information: "Dinner at 6 pm", matches: name ? [{ name: "José García", table: "Garden", chair: "3", tablemates: [], position: { x: 20, y: 20 } }] : [] } });
  });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/workspace/seating-lookup.html#01AAAAAAAAAAAAAAAAAAAAAAAA");
  await expect(page.getByRole("heading", { name: "Alex and Sam" })).toBeVisible();
  await page.getByLabel("Your full name").fill("Jose Garcia");
  await page.getByRole("button", { name: "Find my seat" }).click();
  await expect(page.getByRole("heading", { name: "José García" })).toBeVisible();
  expect(requests).toEqual(["", "Jose Garcia"]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.unroute("**/wedding/seating/lookup/*");
  await page.route("**/wedding/seating/lookup/*", route => route.fulfill({ status: 404, body: "expired" }));
  await page.getByRole("button", { name: "Find my seat" }).click();
  await expect(page.getByRole("status")).toContainText("expired");
  await expect(page.getByRole("heading", { name: "José García" })).toHaveCount(0);
});
