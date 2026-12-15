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
    await expect(page.getByText("Blank room ready — add a table or area to start your layout.")).toBeVisible();
    await page.getByRole("button", { name: "+ Add table" }).click();
    await page.getByRole("button", { name: /Round.*10 seats/ }).click();
    await expect(page.getByRole("group", { name: /Round table 1, 0 of 10 seats filled/ })).toBeVisible();
    await page.getByRole("button", { name: "+ Add area" }).click();
    await page.getByRole("button", { name: "Dance floor" }).click();
    await expect(page.getByRole("group", { name: /Dance floor/ })).toBeVisible();

    await page.getByRole("button", { name: /Alex.*Drag to a table/ }).click();
    await page.getByRole("button", { name: "Round table 1 empty chair 1. Drop or select a guest here." }).click();
    await expect(page.getByRole("button", { name: /Alex, Round table 1 chair 1/ })).toBeVisible();
    await expect(page.getByText("1 to seat")).toBeVisible();

    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page.getByText("2 to seat")).toBeVisible();
    await page.getByRole("button", { name: "Redo" }).click();
    await expect(page.getByRole("button", { name: /Alex, Round table 1 chair 1/ })).toBeVisible();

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
  await page.getByRole("button", { name: "+ Add table" }).click();
  await page.getByRole("button", { name: /Square.*4 seats/ }).click();
  await page.getByRole("button", { name: "Alex's household (2)" }).click();
  await expect(page.getByText("2 selected")).toBeVisible();
  const table = page.getByRole("group", { name: /Square table 1, 0 of 4 seats filled/ });
  await table.focus();
  await table.press("Enter");
  await expect(page.getByText("0 to seat")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("2 to seat")).toBeVisible();
});

test("canvas tools visibly support discovery, safe table controls and touch-safe palettes", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/workspace/e2e/wedding-seating-living-canvas.html", { waitUntil: "domcontentloaded" });
  const tableToggle = page.getByRole("button", { name: "+ Add table" });
  await tableToggle.click();
  await expect(page.getByRole("group", { name: "Choose table shape" })).toBeVisible();
  await tableToggle.click();
  await expect(page.getByRole("group", { name: "Choose table shape" })).toBeHidden();
  await tableToggle.click();
  await page.getByRole("button", { name: /Round.*10 seats/ }).click();
  const table = page.getByRole("group", { name: /Round table 1, 0 of 10 seats filled/ });
  await expect(table.getByRole("button", { name: "Duplicate Round table 1" })).toBeHidden();
  await table.getByRole("textbox", { name: "Table name for Round table 1" }).focus();
  await expect(table.getByRole("button", { name: "Duplicate Round table 1" })).toBeVisible();
  await table.getByRole("button", { name: "Duplicate Round table 1" }).click();
  await expect(page.getByRole("group", { name: /Round table 1 copy, 0 of 10 seats filled/ })).toBeVisible();
  await table.getByRole("button", { name: "Lock Round table 1" }).click();
  await expect(table.getByRole("button", { name: "Unlock Round table 1" })).toBeVisible();
  await page.getByRole("searchbox", { name: "Find an unseated guest" }).fill("Alex");
  await expect(page.getByRole("button", { name: /Alex.*Drag to a table/ })).toBeVisible();
  await page.getByRole("searchbox", { name: "Find an unseated guest" }).fill("Nobody");
  await expect(page.getByText("No unseated guests match this filter.")).toBeVisible();
});

test("a mappable optimiser draft visibly fills the existing room but remains unsaved", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/workspace/e2e/wedding-seating-living-canvas.html?draft=1", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Preview draft placement" }).click();
  await expect(page.getByText("Draft preview — unsaved")).toBeVisible();
  await expect(page.getByRole("button", { name: /Alex, Round table chair 1/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Billie, Round table chair 2/ })).toBeVisible();
  await page.getByRole("button", { name: "Discard draft" }).click();
  await expect(page.getByText("2 to seat")).toBeVisible();
});

test("an evaluated keep-apart conflict has a visible room-level dotted connector", async ({ page }) => {
  await page.goto("/workspace/e2e/wedding-seating-living-canvas.html?conflict=1", { waitUntil: "domcontentloaded" });
  await expect(page.getByText(/including 1 dotted guest connection/)).toBeVisible();
  await expect(page.locator('svg line[stroke="#e11d48"]')).toHaveCount(1);
});

test("manual placement keeps the choice visible and offers the rule co-pilot undo", async ({ page }) => {
  await page.goto("/workspace/e2e/wedding-seating-living-canvas.html?copilot=1", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: /Alex.*Drag to a table/ }).click();
  await page.getByRole("button", { name: "Round table empty chair 1. Drop or select a guest here." }).click();
  const coPilot = page.getByRole("region", { name: "Placement co-pilot" });
  await expect(coPilot).toBeVisible();
  await expect(coPilot.getByText("A keep-apart rule needs review.")).toBeVisible();
  await coPilot.getByRole("button", { name: "Undo last placement" }).click();
  await expect(page.getByText("2 to seat")).toBeVisible();
});

test("the local 2D room can deliberately reveal its current private miniature", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/workspace/e2e/wedding-seating-living-canvas.html", { waitUntil: "domcontentloaded" });
  const reveal = page.getByRole("button", { name: "Reveal in 3D" });
  await expect(reveal).toBeDisabled();
  await expect(reveal).toHaveAccessibleDescription("Add a table to the room before revealing it in 3D.");
  await page.getByRole("button", { name: "+ Add table" }).click();
  await page.getByRole("button", { name: /Round.*10 seats/ }).click();
  await page.getByRole("button", { name: /Alex.*Drag to a table/ }).click();
  await page.getByRole("button", { name: "Round table 1 empty chair 1. Drop or select a guest here." }).click();
  await expect(reveal).toBeEnabled();
  await expect(reveal).toHaveAccessibleDescription("Opens a private, read-only miniature of this current room.");
  await reveal.click();
  await expect(page.getByRole("heading", { name: "Your room, revealed in 3D" })).toBeVisible();
  await expect(page.getByText("1 table · 1 seated guest · 1 unseated guest · 0 planned areas")).toBeVisible();
  await page.getByRole("button", { name: "Reveal room" }).click();
  await expect(page.getByRole("status")).toContainText("Miniature Reveal is complete");
  await page.getByRole("button", { name: "Back to seating plan" }).click();
  await expect(reveal).toBeFocused();
});

for (const pointer of ["mouse", "touch"]) for (const kind of ["table", "stage"]) {
  test(`continuous ${pointer} ${kind} drag keeps its DOM node and records one undo`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1100 });
    await page.goto("/workspace/e2e/wedding-seating-living-canvas.html");
    await page.getByRole("button", { name: kind === "table" ? "+ Add table" : "+ Add area" }).click();
    await page.getByRole("button", { name: kind === "table" ? /Round.*10 seats/ : "Band stage" }).click();
    const group = page.getByRole("group", { name: kind === "table" ? /Round table 1, 0/ : /Band stage,/ });
    const handle = kind === "table" ? group.locator("[data-table-body]") : group;
    await handle.scrollIntoViewIfNeeded();
    const before = await group.boundingBox();
    const box = (await handle.boundingBox())!;
    await group.evaluate((node) => { (window as any).__dragNode = node; });
    const x = box.x + box.width / 2;
    const y = box.y + 12;
    const cdp = pointer === "touch" ? await page.context().newCDPSession(page) : null;
    if (cdp) await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    else { await page.mouse.move(x, y); await page.mouse.down(); }
    for (let step = 1; step <= 8; step++) {
      if (cdp) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + step * 12, y: y + step * 4 }] });
      else await page.mouse.move(x + step * 12, y + step * 4);
      await page.waitForTimeout(30);
    }
    if (cdp) await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    else await page.mouse.up();
    const after = (await group.boundingBox())!;
    expect(after.x - before!.x).toBeGreaterThan(65);
    expect(await group.evaluate((node) => node === (window as any).__dragNode)).toBe(true);
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    expect(Math.abs((await group.boundingBox())!.x - before!.x)).toBeLessThan(2);
  });
}

test("RSVP filters retain every status and keep-apart colours accompany labels", async ({ page }) => {
  await page.goto("/workspace/e2e/wedding-seating-living-canvas.html?statuses=1");
  const filter = page.getByLabel("Filter guests by RSVP");
  for (const [status, name] of [["Pending", "Pending guest"], ["Not attending", "Declined guest"], ["Maybe", "Maybe guest"]]) {
    await filter.selectOption(status!);
    await expect(page.getByRole("button", { name: new RegExp(`${name}.*Drag to a table`) })).toBeVisible();
    await expect(page.getByRole("button", { name: /Alex.*Drag to a table/ })).toHaveCount(0);
  }
  await filter.selectOption("all");
  const alex = page.getByRole("button", { name: /Alex.*Drag to a table/ });
  await expect(alex).toContainText("Keep apart 1");
  await expect(alex).toContainText("Vegetarian");
  await expect(alex).toHaveCSS("color", "rgb(153, 27, 27)");
});

test("auto-seat uses current room chairs and can be undone as one edit", async ({ page }) => {
  await page.goto("/workspace/e2e/wedding-seating-living-canvas.html?draft=1");
  await page.getByText("Auto-seat and seat locks", { exact: true }).click();
  await page.getByRole("button", { name: "Draft open seats", exact: true }).click();
  await expect(page.getByText("0 to seat", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(page.getByText("2 to seat", { exact: true })).toBeVisible();
});
