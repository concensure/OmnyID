import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import UTIF from "utif";

for (const viewport of [{ width: 320, height: 720 }, { width: 375, height: 812 }, { width: 390, height: 844 }, { width: 1280, height: 800 }]) {
  test(`a full Photo Wall remains accessible and bounded at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/workspace/e2e/wedding-photo-wall.html", { waitUntil: "networkidle" });
    if (await page.getByText("More import options", {exact:true}).count()) await page.getByText("More import options", {exact:true}).click();

    await expect(page.getByRole("heading", { name: "Photo Wall" })).toBeVisible();
    await expect(page.getByText("1.0 MB of 1 MB previews")).toBeVisible();
    await expect(page.getByText("100 / 100 photos used")).toBeVisible();
    const river = page.getByRole("application", { name: /Interactive Photo Wall river with 100 private memories/ });
    await expect(river).toBeVisible();
    await expect(page.getByRole("button", { name: "Add photos" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Import link" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Import link" })).toHaveAttribute("title", /already has 100 photos/i);
    await expect(page.getByText("Open Edit wall to replace or remove a saved photo before importing another.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Share Photo Wall" })).toBeEnabled();
    await expect(page.getByRole("status", { name: "Photo Wall sharing status" })).toContainText("accepted wedding partner");

    if (viewport.width === 1280) {
      await page.getByRole("button", { name: "Edit wall" }).click();
      await expect(page.getByRole("list", { name: "Photo Wall previews" }).getByRole("listitem")).toHaveCount(100);
      await expect(page.getByLabel("New chapter title")).toBeVisible();
      await page.getByRole("button", { name: "Open Wedding memory 1", exact: true }).click();
      await expect(page.getByRole("button", { name: "Move Wedding memory 1 later" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Set cover" })).toHaveCount(1);
      await expect(page.getByRole("button", { name: "Replace preview" })).toHaveCount(1);
      await expect(page.getByRole("button", { name: "Add zoom quality" })).toHaveCount(1);
      await expect(page.getByRole("button", { name: "Add zoom quality" }).first()).toBeDisabled();
      await page.getByRole("button", { name: "Open Wedding memory 1", exact: true }).click();
      await expect(page.getByRole("dialog", { name: "Photo Wall viewer" })).toBeVisible();
      await expect(page.getByRole("link", { name: "Download rendition" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Zoom in" })).toBeVisible();
      await page.getByRole("button", { name: "Close viewer" }).click();
      await page.getByRole("button", { name: "Open Wedding memory 1", exact: true }).click();
      await page.getByRole("button", { name: "Remove", exact: true }).first().click();
      await expect(page.getByText("Remove this preview from your private Photo Wall? You can undo this until you choose Done.")).toBeVisible();
      await expect(page.getByRole("button", { name: "Remove photo" })).toBeVisible();
    }

    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    const accessibility = await new AxeBuilder({ page }).analyze();
    expect(accessibility.violations.filter(({ impact }) => impact === "serious" || impact === "critical")).toEqual([]);
  });
}

test.describe("Photo Wall preference accessibility", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("keeps 200% text, keyboard editing, reduced motion and touch controls usable", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/workspace/e2e/wedding-photo-wall.html", { waitUntil: "networkidle" });
    if (await page.getByText("More import options", {exact:true}).count()) await page.getByText("More import options", {exact:true}).click();
    await page.addStyleTag({ content: "html { font-size: 200%; }" });

    const editWall = page.getByRole("button", { name: "Edit wall" });
    await expect(page.getByRole("heading", { name: "Photo Wall" })).toBeVisible();
    await expect(editWall).toBeVisible();
    await editWall.focus();
    await expect(editWall).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByLabel("New chapter title")).toBeVisible();

    await page.getByRole("button", { name: "Open Wedding memory 1", exact: true }).tap();
    await page.getByRole("button", { name: "Move Wedding memory 1 later" }).tap();
    await expect(page.getByRole("status").filter({ hasText: "Photo Wall arrangement saved." })).toContainText("Photo Wall arrangement saved.");
    expect(await page.evaluate(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });
});

test("a downgraded Photo Wall preserves zoom media for recovery", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/workspace/e2e/wedding-photo-wall.html?recovery=1", { waitUntil: "networkidle" });
    if (await page.getByText("More import options", {exact:true}).count()) await page.getByText("More import options", {exact:true}).click();

  await expect(page.getByRole("status", { name: "Photo Wall recovery" })).toContainText("Nothing will be deleted or recompressed automatically.");
  await page.getByRole("button", { name: "Edit wall" }).click();
  await page.getByRole("button", { name: "Open Wedding memory 1", exact: true }).click();
  await page.getByRole("button", { name: "Open Wedding memory 1", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Photo Wall viewer" }).getByRole("link", { name: "Download rendition" })).toBeVisible();
  await page.getByRole("button", { name: "Close viewer" }).click();
      await page.getByRole("button", { name: "Open Wedding memory 1", exact: true }).click();
  await page.getByRole("button", { name: "Remove", exact: true }).first().click();
  await expect(page.getByText("Remove this zoom rendition from your private Photo Wall? You can undo this until you choose Done.")).toBeVisible();
});

test("a conventional TIFF becomes a private prepared preview through the worker", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/workspace/e2e/wedding-photo-wall.html?empty=1", { waitUntil: "networkidle" });
    if (await page.getByText("More import options", {exact:true}).count()) await page.getByText("More import options", {exact:true}).click();

  const tiff = UTIF.encodeImage(new Uint8Array([255, 0, 0, 255, 0, 255, 0, 255]), 2, 1);
  await page.getByLabel("Choose photo previews").setInputFiles({
    name: "wedding-memory.tiff",
    mimeType: "image/tiff",
    buffer: Buffer.from(tiff),
  });

  await expect(page.getByRole("status").filter({ hasText: "1 preview prepared" })).toContainText("1 preview prepared");
  await expect(page.getByRole("application", { name: /Interactive Photo Wall river with 1 private memories/ })).toBeVisible();
});

test("a direct HTTPS image uses the local private preparation path", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/workspace/e2e/wedding-photo-wall.html?empty=1", { waitUntil: "networkidle" });
    if (await page.getByText("More import options", {exact:true}).count()) await page.getByText("More import options", {exact:true}).click();

  await page.getByLabel("Add from a direct HTTPS image link").fill("https://images.example.test/wedding-memory.tiff");
  await page.getByRole("button", { name: "Import link" }).click();

  await expect(page.getByRole("status").filter({ hasText: "1 preview prepared" })).toContainText("1 preview prepared");
  await expect(page.getByRole("application", { name: /Interactive Photo Wall river with 1 private memories/ })).toBeVisible();
});

test("a Dropbox individual-image share is normalised before the local private preparation path", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/workspace/e2e/wedding-photo-wall.html?empty=1", { waitUntil: "networkidle" });
    if (await page.getByText("More import options", {exact:true}).count()) await page.getByText("More import options", {exact:true}).click();

  await page.getByLabel("Add from a direct HTTPS image link").fill("https://www.dropbox.com/scl/fi/file-token/wedding-memory.tiff?rlkey=share-token&dl=0");
  await page.getByRole("button", { name: "Import link" }).click();

  await expect(page.getByRole("status").filter({ hasText: "1 preview prepared" })).toContainText("1 preview prepared");
});

test("disabled conversion and link import stay unavailable in the client", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/workspace/e2e/wedding-photo-wall.html?empty=1&conversion=0&link=0", { waitUntil: "networkidle" });
    if (await page.getByText("More import options", {exact:true}).count()) await page.getByText("More import options", {exact:true}).click();

  await expect(page.getByLabel("Add from a direct HTTPS image link")).toHaveCount(0);
  await expect(page.getByLabel("Choose photo previews")).toHaveAttribute("accept", /image\/jpeg/);
  await expect(page.getByLabel("Choose photo previews")).not.toHaveAttribute("accept", /image\/tiff/);
});

test("a malformed TIFF is rejected by the worker before private upload", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/workspace/e2e/wedding-photo-wall.html?empty=1", { waitUntil: "networkidle" });
    if (await page.getByText("More import options", {exact:true}).count()) await page.getByText("More import options", {exact:true}).click();

  await page.getByLabel("Choose photo previews").setInputFiles({
    name: "truncated-memory.tiff",
    mimeType: "image/tiff",
    buffer: Buffer.from([0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0xff, 0xff]),
  });

  await expect(page.getByRole("status").filter({ hasText: "truncated image directory" })).toContainText("truncated image directory");
  await expect(page.getByText("Your Photo Wall is private and empty.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Edit wall" })).toBeDisabled();
  await expect(page.getByRole("list", { name: "Photo Wall previews" })).toHaveCount(0);
  await expect(page.getByRole("list", { name: "Photo import progress" })).toHaveCount(0);
});

test("a DNG renamed as TIFF is rejected by the worker before private upload", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/workspace/e2e/wedding-photo-wall.html?empty=1", { waitUntil: "networkidle" });
    if (await page.getByText("More import options", {exact:true}).count()) await page.getByText("More import options", {exact:true}).click();

  await page.getByLabel("Choose photo previews").setInputFiles({
    name: "renamed-camera.tiff",
    mimeType: "image/tiff",
    buffer: Buffer.from([
      0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00,
      0x12, 0xc6, 0x01, 0x00, 0x04, 0x00, 0x00, 0x00, 0x01, 0x04, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    ]),
  });

  await expect(page.getByRole("status").filter({ hasText: "DNG camera raw data" })).toContainText("DNG camera raw data");
  await expect(page.getByText("Your Photo Wall is private and empty.")).toBeVisible();
  await expect(page.getByRole("list", { name: "Photo Wall previews" })).toHaveCount(0);
  await expect(page.getByRole("list", { name: "Photo import progress" })).toHaveCount(0);
});
