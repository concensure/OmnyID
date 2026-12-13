import {test,expect} from '@playwright/test';
test.beforeEach(async({page})=>{await page.route('**/wedding/partner-content/*/image',r=>r.fulfill({contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNw6SgHAAJXAUSnHDNPAAAAAElFTkSuQmCC','base64')}));});
const item={id:'creative-one',kind:'sponsor',revision:1,image_url:'/wedding/partner-content/01AAAAAAAAAAAAAAAAAAAAAAAA/image',website:'https://example.com/create',category:'venue'};
for(const width of [390,1280])test(`sponsored placement, consent and dismissal ${width}`,async({page})=>{
 await page.setViewportSize({width,height:900});let clicks=0;
 await page.route('**/wedding/partner-content?*',r=>r.fulfill({json:{items:r.request().url().includes('kind=sponsor')?[item]:[]}}));
 await page.route('**/wedding/partner-content/*/click',r=>{clicks++;return r.fulfill({json:{website:'https://example.com/create'}});});
 await page.route('https://example.com/create',r=>r.fulfill({body:'Partner website'}));
 await page.goto('/workspace/e2e/wedding-partners.html');
 const ad=page.getByRole('complementary',{name:'Sponsored listing'});await expect(ad).toBeVisible();await expect(ad.getByRole('img')).toHaveAttribute('src',/^blob:/);await expect.poll(()=>ad.getByRole('img').evaluate((el:HTMLImageElement)=>el.naturalWidth)).toBeGreaterThan(0);
 await ad.getByRole('button',{name:'Visit example.com'}).click();await expect(page.getByRole('dialog')).toBeVisible();expect(clicks).toBe(0);
 await page.getByRole('button',{name:'Cancel',exact:true}).click();expect(clicks).toBe(0);
 await ad.getByRole('button',{name:'Visit example.com'}).click();await page.getByRole('button',{name:'Continue to website'}).click();await expect(page).toHaveURL('https://example.com/create');expect(clicks).toBe(1);
 await page.goto('/workspace/e2e/wedding-partners.html');await page.getByRole('button',{name:'Dismiss sponsored listing'}).click();await expect(ad).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
test('empty configuration and favour eligibility reveal no premature banner',async({page})=>{
 let favourReads=0;
 await page.route('**/wedding/partner-content?*',r=>{const favour=r.request().url().includes('kind=favour');if(favour)favourReads++;return r.fulfill({json:{items:favour?[{...item,kind:'favour'}]:[]}});});
 await page.goto('/workspace/e2e/wedding-partners.html');await expect(page.getByRole('complementary')).toHaveCount(0);
 await page.getByLabel('Couple names').fill('Alex & Sam');await page.getByLabel('Wedding date').fill('2027-06-12');expect(favourReads).toBe(0);
 await page.getByRole('button',{name:'Research personalised favours'}).click();await expect(page.getByRole('complementary')).toBeVisible();expect(favourReads).toBe(1);
});
test('portal features exclude seating and experimental sections',async({page})=>{
 await page.route('**/wedding/partner-profile',r=>r.fulfill({json:{...item,kind:'portal',heading:'Harbour Celebrants',subheading:'Plan together',active:true,features:['people','budget','rsvp']}}));
 await page.goto('/workspace/e2e/wedding-partners.html?mode=portal');await expect(page.getByRole('heading',{name:'Harbour Celebrants'})).toBeVisible();
 const nav=page.getByRole('navigation',{name:'Available sections'});await expect(nav.getByRole('button',{name:'people'})).toBeVisible();for(const name of ['seating','rsvp','registry'])await expect(nav.getByRole('button',{name,exact:true})).toHaveCount(0);
});
test('budget slider keeps its DOM node through continuous drag and supports keyboard',async({page})=>{
 await page.goto('/workspace/e2e/wedding-partners.html?mode=slider');await page.getByRole('button',{name:'Celebrant price check'}).click();await page.getByRole('checkbox').first().check();
 const slider=page.getByRole('slider',{name:'Ideal celebrant budget'});await expect(slider).toBeVisible();await slider.evaluate(el=>(window as any).originalSlider=el);
 const b=(await slider.boundingBox())!;await page.mouse.move(b.x+b.width*.2,b.y+b.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width*.4,b.y+b.height/2,{steps:8});const mid=Number(await slider.inputValue());await page.mouse.move(b.x+b.width*.7,b.y+b.height/2,{steps:8});await page.mouse.up();expect(Number(await slider.inputValue())).toBeGreaterThan(mid);
 expect(await slider.evaluate(el=>el===(window as any).originalSlider)).toBe(true);await slider.focus();const before=Number(await slider.inputValue());await page.keyboard.press('ArrowLeft');expect(Number(await slider.inputValue())).toBe(before-50);await expect(slider).toHaveAttribute('aria-valuetext',/AUD|\$/);
});
test('admin creates a draft portal with selected functions',async({page})=>{
 let saved:any;
 await page.route('**/admin/wedding/partner-content',r=>{if(r.request().method()==='POST'){saved=r.request().postDataJSON();return r.fulfill({json:{id:'portal-one',revision:1}});}return r.fulfill({json:{items:[],daily:[],recent:[]}});});
 await page.goto('/workspace/e2e/wedding-partners.html?mode=admin');await page.getByRole('button',{name:/White-label planner portals/}).click();
 await page.getByLabel('Heading',{exact:true}).fill('Harbour Celebrants');await page.getByLabel('Subheading',{exact:true}).fill('Your wedding, together');await page.getByLabel('Website link',{exact:true}).fill('https://example.com');await page.getByLabel('Portal URL slug').fill('harbour-celebrants');await page.getByRole('checkbox',{name:'Seating',exact:true}).check();
 await page.getByRole('button',{name:'Save',exact:true}).click();await expect(page.getByRole('status')).toContainText('Saved.');expect(saved.document.features).toContain('seating');expect(saved.document.features).not.toContain('experimental');expect(saved.active).toBe(false);
});

test('unavailable advertising leaves the planner usable',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/wedding/partner-content?*',r=>r.fulfill({status:503,body:'Temporarily unavailable'}));
 await page.goto('/workspace/e2e/wedding-partners.html');await expect(page.getByRole('heading',{name:'Vendor comparison'})).toBeVisible();await expect(page.getByRole('complementary')).toHaveCount(0);await page.getByLabel('Couple names').fill('Alex & Sam');expect(errors).toEqual([]);
});
test('invalid branded link displays an unavailable state without crashing',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/wedding/partner-profile',r=>r.fulfill({json:null}));
 await page.route('**/wedding/partner-portal/*',r=>r.fulfill({status:404,body:'Unavailable'}));
 await page.goto('/workspace/e2e/wedding-partners.html?mode=portal&partner=missing');await expect(page.getByRole('status')).toContainText('This partner portal is unavailable');expect(errors).toEqual([]);
});
