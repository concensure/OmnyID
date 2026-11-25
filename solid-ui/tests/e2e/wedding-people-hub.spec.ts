import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const viewport of [{ width: 320, height: 720 }, { width: 1280, height: 800 }]) {
  test(`People hub stays aligned and actionable at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/workspace/e2e/wedding-people-hub.html", { waitUntil: "networkidle" });

    await expect(page.getByRole("heading", { name: "Guests" }).first()).toBeVisible();
    await expect(page.getByText("Guest details, RSVPs, family boundaries and seating in one place.")).toBeVisible();
    await expect(page.getByRole("button", { name: /17 replies waiting/ })).toBeVisible();
    await expect(page.locator('[data-people-action="guests"]')).toContainText("Manage Guests & Boundaries");
    await expect(page.locator('[data-people-action="seating"]')).toContainText("Open Seating Plan");
    await expect(page.locator("[data-rsvp-guest-card]").getByText("Guests", { exact: true })).toBeVisible();

    const brand = await page.evaluate(() => {
      const card = getComputedStyle(document.querySelector('[data-people-action="guests"]')!);
      const action = getComputedStyle(document.querySelector('[data-people-cta]')!);
      const attention = getComputedStyle(document.querySelector('[data-people-status="replies"]')!);
      const positive = getComputedStyle(document.querySelector('[data-people-status="rules"]')!);
      return {
        card: [card.backgroundColor, card.borderRadius, card.borderColor],
        action: [action.backgroundColor, action.color, action.borderRadius],
        attention: [attention.backgroundColor, attention.color],
        positive: [positive.backgroundColor, positive.color],
      };
    });
    expect(brand).toEqual({
      card: ["rgb(255, 255, 255)", "12px", "rgb(232, 226, 217)"],
      action: ["rgb(15, 95, 90)", "rgb(250, 247, 242)", "8px"],
      attention: ["rgb(255, 240, 204)", "rgb(122, 74, 0)"],
      positive: ["rgb(221, 243, 230)", "rgb(20, 83, 45)"],
    });

    if (viewport.width >= 640) {
      const ctas = await page.locator("[data-people-cta]").evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().y));
      expect(Math.abs(ctas[0]! - ctas[1]!)).toBeLessThan(2);
    }

    await page.getByRole("button", { name: /12 seats unassigned/ }).click();
    await expect(page.getByRole("status")).toHaveText("Opened seating");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);

    if (viewport.width === 320) {
      await page.locator("[data-rsvp-guest-card]").getByRole("button", { name: /1 Pending/ }).click();
      await expect(page.locator("[data-rsvp-guest-card]").getByRole("button", { name: /1 Pending/ })).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator("[data-rsvp-guest-card]").getByText("Alex Rivera", { exact: true })).toBeVisible();
      await page.locator("[data-rsvp-guest-card]").getByRole("button", { name: "Show all guests" }).click();
      await page.getByRole("button", { name: "+ Add guest", exact: true }).first().click();
      await expect(page.getByLabel("Name")).toBeVisible();
      await expect(page.getByLabel("Household or group")).toBeVisible();
      await page.getByText("Add contact, meal, or access notes").click();
      await expect(page.getByText(/Allow RSVP reminders to this contact only/)).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    }

    const accessibility = await new AxeBuilder({ page }).analyze();
    expect(accessibility.violations.filter(({ impact }) => impact === "serious" || impact === "critical")).toEqual([]);
    if (viewport.width < 640) {
      await expect(page.getByRole("navigation", { name: "Wedding planner" }).getByRole("tab")).toHaveCount(5);
    }
  });
}

test("empty guest planning is neutral, useful and vertically contained on a 320px phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/workspace/e2e/wedding-people-hub.html?empty=1", { waitUntil: "networkidle" });

  await expect(page.getByText("Your guest list is empty—add your first guests or groups to track RSVPs and seating.")).toBeVisible();
  await expect(page.getByRole("button", { name: "+ Add guest", exact: true })).toHaveCount(2);

  const emptyPresentation = await page.evaluate(() => {
    const rows = Array.from(document.querySelectorAll<HTMLElement>("[data-people-status]"));
    const statButtons = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-rsvp-stat]"));
    const primary = document.querySelector<HTMLElement>('[data-rsvp-guest-card] button[aria-controls="wedding-add-guest-panel"]');
    return {
      rows: rows.map((row) => ({ text: row.innerText, background: getComputedStyle(row).backgroundColor, color: getComputedStyle(row).color })),
      statButtons: statButtons.map((button) => ({ disabled: button.disabled, whiteSpace: getComputedStyle(button.querySelector("span:last-child")!).whiteSpace })),
      primary: primary ? { whiteSpace: getComputedStyle(primary).whiteSpace, wrapped: primary.scrollHeight > primary.clientHeight + 1 } : null,
      pageFits: document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      scrollRootFits: (() => {
        const root = document.querySelector<HTMLElement>("[data-wedding-mobile-scroll-root]");
        return !!root && root.scrollWidth <= root.clientWidth;
      })(),
      horizontalScrollers: Array.from(document.querySelectorAll<HTMLElement>("[data-wedding-mobile-scroll-root] *")).filter((element) => {
        const overflow = getComputedStyle(element).overflowX;
        return element.scrollWidth > element.clientWidth + 1 && (overflow === "auto" || overflow === "scroll");
      }).map((element) => element.outerHTML.slice(0, 120)),
    };
  });

  expect(emptyPresentation.rows.every(({ text }) => !text.includes("✓"))).toBe(true);
  expect(new Set(emptyPresentation.rows.map(({ background }) => background)).size).toBe(1);
  expect(emptyPresentation.rows.every(({ background }) => background !== "rgb(221, 243, 230)")).toBe(true);
  expect(emptyPresentation.statButtons.every(({ disabled, whiteSpace }) => disabled && whiteSpace === "nowrap")).toBe(true);
  expect(emptyPresentation.primary).toEqual({ whiteSpace: "nowrap", wrapped: false });
  expect(emptyPresentation.pageFits).toBe(true);
  expect(emptyPresentation.scrollRootFits).toBe(true);
  expect(emptyPresentation.horizontalScrollers).toEqual([]);

  const quickActions = page.locator("#wedding-guest-rsvp-quick-actions");
  await expect(quickActions).toContainText("Add your first guest to start tracking replies");
  await quickActions.getByRole("button", { name: "+ Add guest", exact: true }).click();
  await expect(page.locator("#wedding-add-guest-panel")).toBeFocused();
  await expect(page.getByLabel("Name")).toBeVisible();

  const accessibility = await new AxeBuilder({ page }).analyze();
  expect(accessibility.violations.filter(({ impact }) => impact === "serious" || impact === "critical")).toEqual([]);
});
