import { test, expect } from "@playwright/test";
for (const width of [390,1280]) test(`venue estimates reprice and reveal assumptions at ${width}`, async ({page})=>{
 await page.setViewportSize({width,height:900});
 await page.goto("/workspace/e2e/wedding-venue-pricing.html");
 await expect(page.getByText("Experimental",{exact:true})).toBeVisible();
 const card=page.locator('[data-wedding-surface="vendor-choice"]');
 const before=await card.innerText();
 await expect(page.getByText(/Planning estimate for/)).not.toBeVisible();
 await page.getByLabel("Wedding date").fill("2027-10-02");
 await expect(card).not.toHaveText(before);
 await page.getByText("Price assumptions",{exact:true}).click();
 await expect(page.getByText(/Planning estimate for 2027-10-02/)).toBeVisible();
 await expect(page.locator('a[href*="wedlockers"]')).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:`C:/temp/wed467-pricing-${width}.png`,fullPage:true});
});
