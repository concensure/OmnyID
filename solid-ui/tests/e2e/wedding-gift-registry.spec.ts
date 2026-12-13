import { test, expect } from "@playwright/test";
import { createWeddingRsvpInvitationSiteDraft } from "../../src/lib/weddingRsvpInvitationSiteState";

for (const width of [390, 1280]) test(`gift draft save and handoff at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 850 });
  let saved: any, published = false;
  const site = createWeddingRsvpInvitationSiteDraft("editorial");
  await page.route("**/wedding/rsvp/sites**", async route => {
    if (route.request().url().includes("publish")) published = true;
    if (route.request().method() === "POST") saved = route.request().postDataJSON();
    await route.fulfill({ json: { site: saved?.site ?? site, draft_revision: saved ? 5 : 4, publication_status: "draft", public_id: "test" } });
  });
  await page.goto("/workspace/e2e/wedding-gift-registry.html");
  await page.getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("menuitem", { name: /Gift registry/ }).click();
  await page.getByLabel("What would you like guests to know?").selectOption("registry");
  await page.getByRole("button", { name: "Add link", exact: true }).click();
  await page.getByLabel("Button label").fill("Our registry");
  await page.getByLabel("HTTPS website").fill("https://example.com/gifts");
  await page.getByRole("button", { name: "Save gift draft" }).click();
  await expect(page.getByRole("status")).toContainText("saved to your invitation draft");
  expect(saved.expected_revision).toBe(4);
  expect(saved.site.blocks.slice(0, site.blocks.length)).toEqual(site.blocks);
  expect(published).toBe(false);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("button", { name: "Review and publish in RSVP" }).click();
  await expect(page.getByText("RSVP editor destination")).toBeVisible();
});
test("conflicting gift saves retain local edits and require explicit reload", async ({ page }) => {
  await page.route("**/wedding/rsvp/sites**", route => route.request().method() === "POST" ? route.fulfill({ status: 409, json: { error: "Invitation changed" } }) : route.fulfill({ json: { site: createWeddingRsvpInvitationSiteDraft("eucalyptus"), draft_revision: 2, publication_status: "draft", public_id: "test" } }));
  await page.goto("/workspace/e2e/wedding-gift-registry.html");
  await page.getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("menuitem", { name: /Gift registry/ }).click();
  await page.getByLabel("What would you like guests to know?").selectOption("no_gifts");
  await page.getByLabel("Your message").fill("Please just bring yourselves.");
  await page.getByRole("button", { name: "Save gift draft" }).click();
  await expect(page.getByRole("status")).toContainText("Your edits are still here");
  await expect(page.getByLabel("Your message")).toHaveValue("Please just bring yourselves.");
});
