import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createWeddingRsvpInvitationSiteDraft, projectWeddingRsvpInvitationSite } from "../../src/lib/weddingRsvpInvitationSiteState";

for (const width of [390, 1280]) test(`all three designs preview without saving at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 850 });
  const mutations: string[] = [];
  page.on("request", request => { if (request.method() !== "GET") mutations.push(request.url()); });
  await page.goto("/workspace/e2e/wedding-rsvp-previews.html");
  for (const [label, id] of [["The Letter", "eucalyptus"], ["The Issue", "editorial"], ["The Ticket", "intimate"]]) {
    await page.getByRole("button", { name: new RegExp(`${label}.*Preview design`) }).click();
    const region = page.getByRole("region", { name: `${label} template preview` });
    await expect(region.getByRole("heading", { name: "Alex & Sam" })).toBeVisible();
    await expect(region.getByTestId("invitation-preview")).toHaveAttribute("data-invitation-template", id);
    await expect(region.getByText("The Garden House", { exact: true }).first()).toBeVisible();
    await expect(page.getByTestId("chosen")).toHaveText("Chosen: none");
    await region.getByRole("button", { name: "Desktop", exact: true }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await region.getByRole("button", { name: "Phone", exact: true }).click();
  }
  expect(mutations).toEqual([]);
  await page.getByRole("button", { name: "Use The Ticket starter" }).click();
  await expect(page.getByTestId("chosen")).toHaveText("Chosen: intimate");
  await page.getByText("Current draft", { exact: true }).click();
  const draft = page.getByRole("region", { name: "Current draft preview", exact: true });
  await expect(draft.getByRole("heading", { name: "Taylor & Morgan" })).toBeVisible();
  await expect(draft.getByText("Your company is our favourite gift.")).toBeVisible();
  await expect(draft.getByText("Our registry", { exact: true })).toHaveAttribute("aria-disabled", "true");
});

test("public invitation uses the same renderer under its production CSP", async ({ page }) => {
  const root = resolve(process.cwd(), "../wedding");
  await page.route("**/wedding/assets/**", async route => {
    const path = new URL(route.request().url()).pathname.replace("/wedding/", "");
    const type = path.endsWith(".js") ? "text/javascript" : path.endsWith(".css") ? "text/css" : path.endsWith(".woff2") ? "font/woff2" : "image/png";
    await route.fulfill({ contentType: type, body: readFileSync(resolve(root, path)) });
  });
  const projection = projectWeddingRsvpInvitationSite(createWeddingRsvpInvitationSiteDraft("editorial", undefined, { coupleNames: "Alex & Sam", introduction: "Welcome to our wedding", eventDate: "2027-03-20", venueName: "The Garden House" }), "preview").projection;
  await page.route("**/wedding/rsvp/sites/public/*", route => route.fulfill({ json: projection }));
  await page.route("**/wedding/invite/abcdefghijklmnopqrstuvwx", route => route.fulfill({ contentType: "text/html", headers: { "Content-Security-Policy": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; font-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'" }, body: readFileSync(resolve(root, "invite/index.html")) }));
  await page.goto("/wedding/invite/abcdefghijklmnopqrstuvwx#fixture-household-token");
  await expect(page.getByRole("heading", { name: "Alex & Sam" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-invitation-template", "editorial");
  await expect(page.getByRole("link", { name: "Reply to this invitation" })).toHaveAttribute("href", "/workspace/rsvp.html?site=abcdefghijklmnopqrstuvwx#fixture-household-token");
  await expect(page.locator(".hero")).toHaveCSS("text-align", "left");
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
