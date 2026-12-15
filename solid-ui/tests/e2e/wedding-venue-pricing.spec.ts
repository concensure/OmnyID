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
 await page.getByText("Price assumptions & source",{exact:true}).click();
 await expect(page.getByText(/Planning estimate for 2027-10-02/)).toBeVisible();
 await expect(page.getByRole("link",{name:"Published pricing reference"})).toHaveAttribute("href","https://www.wedlockers.com.au/wedding-venues/sydney/");
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:`C:/temp/wed467-pricing-${width}.png`,fullPage:true});
});
