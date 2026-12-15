import {test, expect} from "@playwright/test";
for (const width of [390, 1280]) {
 test(`photo removal undo and contextual controls ${width}`, async ({page}) => {
  await page.setViewportSize({width,height:900});
  await page.goto("/workspace/e2e/wedding-photo-wall.html");
  await expect(page.getByText("100 / 100 photos used")).toBeVisible();
  await page.getByRole("button",{name:"Pause",exact:true}).click();
  await expect(page.getByRole("button",{name:"Play",exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Edit wall",exact:true}).click();
  await expect(page.getByRole("button",{name:"Set cover",exact:true})).toHaveCount(0);
  await page.getByRole("button",{name:"Open Wedding memory 1",exact:true}).click();
  await expect(page.getByRole("button",{name:"Set cover",exact:true})).toHaveCount(1);
  await page.getByRole("heading",{name:"Photo Wall",exact:true}).click();
  await expect(page.getByRole("button",{name:"Set cover",exact:true})).toHaveCount(0);
  await page.getByLabel("Select Wedding memory 1",{exact:true}).check();
  await page.getByLabel("Select Wedding memory 2",{exact:true}).check();
  await page.getByRole("button",{name:"Remove selected (2)"}).click();
  await expect(page.getByRole("listitem")).toHaveCount(98);
  await page.getByRole("button",{name:"Undo removal (2)"}).click();
  await expect(page.getByRole("listitem")).toHaveCount(100);
  await page.getByLabel("Select Wedding memory 1",{exact:true}).check();
  await page.getByRole("button",{name:"Remove selected (1)"}).click();
  await page.getByRole("button",{name:"Done",exact:true}).click();
  await expect(page.getByText("99 / 100 photos used")).toBeVisible();
 });
}
test("household seats on the table body, controls hide when selecting guests", async ({page}) => {
 await page.goto("/workspace/e2e/wedding-seating-living-canvas.html");
 await page.getByRole("button",{name:"+ Add table"}).click();
 await page.getByRole("button",{name:/Round.*10 seats/}).click();
 const household=page.getByRole("button",{name:/household/});
 await household.click(); await expect(household).toHaveAttribute("aria-pressed","true");
 await page.locator("[data-table-body]").click();
 await expect(page.getByText("0 to seat",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:/Alex, Round table 1 chair/}).click();
 await expect(page.getByRole("button",{name:"Duplicate Round table 1"})).toBeHidden();
});
test("auto-seat creates required tables from an empty room",async ({page}) => {
 await page.goto("/workspace/e2e/wedding-seating-living-canvas.html");
 await page.getByRole("button",{name:"Auto-seat everyone…"}).click();
 await page.getByRole("button",{name:"Create draft",exact:true}).click();
 await expect(page.getByText("0 to seat",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Undo",exact:true}).click();
 await expect(page.getByText("0 tables",{exact:true})).toBeVisible();
});

test("phone HEIC converts locally before upload", async ({page}) => {
 test.setTimeout(60000);
 await page.goto("/workspace/e2e/wedding-photo-wall.html?empty=1");
 await page.getByLabel("Choose photo previews").setInputFiles({name:"phone.heic",mimeType:"image/heic",buffer:await (await import("node:fs/promises")).readFile("tests/fixtures/wed472-phone.heic")});
 await expect(page.getByText(/1 preview prepared/)).toBeVisible({timeout:45000});
});

test("revoked memory links show an accessible unavailable state", async ({page}) => {
 const errors: string[] = [];
 page.on("pageerror", error => errors.push(error.message));
 await page.route("**/wedding/photo-wall/shared", route => route.fulfill({status:404,contentType:"application/json",body:"{}"}));
 await page.goto("/workspace/photo-wall-share.html#invalid");
 await expect(page.getByRole("alert")).toHaveText("This link is unavailable. Ask the couple for a new one.");
 expect(errors).toEqual([]);
});
