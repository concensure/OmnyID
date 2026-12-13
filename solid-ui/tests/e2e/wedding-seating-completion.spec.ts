import { expect, test } from "@playwright/test";

test("guest import requires review and skips an existing name by default", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/workspace/e2e/wedding-seating-living-canvas.html?imports=1");
  await page.getByText("Import or paste guests", { exact: true }).click();
  await page.getByRole("textbox", { name: "Guest rows" }).fill("Name,Household,RSVP,Meal\nAlex Smith,Smith,Yes,Vegan\nSam Jones,Jones,No,Vegetarian");
  await page.getByRole("button", { name: "Match columns" }).click();
  await page.getByRole("button", { name: "Review guests" }).click();
  await expect(page.getByText(/Name already present/)).toBeVisible();
  await page.getByRole("button", { name: "Save 1 reviewed guests" }).click();
  await expect(page.getByRole("status")).toContainText("1 guests saved");
  const guests = await page.evaluate(() => (window as any).__importedGuests);
  expect(guests).toHaveLength(1); expect(guests[0].displayName).toBe("Sam Jones"); expect(guests[0].rsvpStatus).toBe("Not attending");
});

test("publication is explicit, revisioned and revocable", async ({ page }) => {
  const commands: any[] = [];
  await page.route("**/wedding/seating/publication**", route => {
    if (route.request().method() === "GET") return route.fulfill({ json: { revision: 0, enabled: false } });
    expect(route.request().headers()["content-type"]).toContain("application/json");
    const command = route.request().postDataJSON(); commands.push(command);
    return route.fulfill({ json: { revision: commands.length, enabled: command.enabled, public_id: "01AAAAAAAAAAAAAAAAAAAAAAAA", expires_at: command.expires_at } });
  });
  await page.goto("/workspace/e2e/wedding-seating-living-canvas.html?publication=1");
  await page.getByText("Guest QR — Find your seat", { exact: true }).click();
  await page.getByLabel("Close after this date (UTC)").fill("2027-12-20");
  expect(commands).toHaveLength(0);
  await page.getByRole("button", { name: "Publish guest lookup", exact: true }).click();
  await expect(page.getByRole("link", { name: "Open guest page" })).toBeVisible();
  expect(commands[0].expected_revision).toBe(0); expect(commands[0].show_tablemates).toBe(false);
  await page.getByRole("button", { name: "Revoke guest lookup" }).click();
  await expect(page.getByRole("status")).toContainText("revoked");
  expect(commands[1].expected_revision).toBe(1); expect(commands[1].enabled).toBe(false);
});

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

test("long-press moves a guest to a chair and remains undoable", async ({ page, context }) => {
  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.goto("/workspace/e2e/wedding-seating-living-canvas.html?draft=1");
  const guest = page.getByRole("button", { name: /Alex.*Drag to a table/ });
  const chair = page.getByRole("button", { name: "Round table empty chair 1. Drop or select a guest here." });
  await chair.scrollIntoViewIfNeeded();
  const from = await guest.boundingBox(), to = await chair.boundingBox();
  expect(from).not.toBeNull(); expect(to).not.toBeNull();
  const cdp = await context.newCDPSession(page);
  const start = { x: from!.x + from!.width / 2, y: from!.y + from!.height / 2 };
  const finish = { x: to!.x + to!.width / 2, y: to!.y + to!.height / 2 };
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ ...start, id: 1 }] });
  await page.waitForTimeout(550);
  for (let i = 1; i <= 5; i++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: start.x + (finish.x - start.x) * i / 5, y: start.y + (finish.y - start.y) * i / 5, id: 1 }] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(page.getByRole("button", { name: /Alex, Round table chair 1/ })).toBeVisible();
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(chair).toBeVisible();
});


test("AI extraction stays in review until the couple saves selected guests", async ({ page }) => {
  await page.route("**/wedding/seating/import-review", route => route.fulfill({ json: { rows: [{ name: "Taylor Jones", household: "Jones", rsvp: "Maybe", meal: "Vegan", plusOne: "Morgan Jones" }], warnings: [], review_required: true } }));
  await page.goto("/workspace/e2e/wedding-seating-living-canvas.html?imports=1");
  await page.getByText("Import or paste guests", { exact: true }).click();
  await page.getByRole("textbox", { name: "Guest rows" }).fill("Taylor and Morgan Jones might come; Taylor wants vegan.");
  await page.getByRole("button", { name: "Extract guest rows with AI" }).click();
  await expect(page.getByRole("status")).toContainText("AI prepared suggested rows");
  expect(await page.evaluate(() => (window as any).__importedGuests)).toBeUndefined();
  await page.getByRole("button", { name: "Review guests" }).click();
  await page.getByRole("button", { name: "Save 1 reviewed guests" }).click();
  await expect(page.getByRole("status")).toContainText("1 guests saved");
  const guests = await page.evaluate(() => (window as any).__importedGuests);
  expect(guests[0].rsvpStatus).toBe("Maybe"); expect(guests[0].plusOneName).toBe("Morgan Jones");
});

test("print packs and image exports download usable artifacts on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/workspace/e2e/wedding-seating-living-canvas.html?prints=1");
  await page.getByText("Print packs, signs and images", { exact: true }).click();
  await page.getByLabel("Paper size").selectOption("poster");
  for (const [label, extension] of [["Print pack: couple", ".html"], ["Floor plan PNG", ".png"], ["Welcome board PNG", ".png"]]) {
    const downloaded = page.waitForEvent("download");
    await page.getByRole("button", { name: label, exact: true }).click();
    const artifact = await downloaded; expect(artifact.suggestedFilename()).toContain(extension);
    const stream = await artifact.createReadStream(); const chunks: Buffer[] = []; for await (const chunk of stream!) chunks.push(chunk);
    const content = Buffer.concat(chunks);
    if (extension === ".png") expect(content.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    else { expect(content.toString()).toContain("30in 40in"); expect(content.toString()).toContain("Alex"); }
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
