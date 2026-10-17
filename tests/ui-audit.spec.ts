import {test,expect} from '@playwright/test';

test('mobile navigation supports keyboard entry, Escape, outside dismissal and language changes',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/zh/teams/mercedes/drivers');
 const menu=page.getByRole('button',{name:'菜单',exact:true});
 await menu.focus();await page.keyboard.press('Enter');
 const nav=page.getByRole('navigation',{name:'主导航',exact:true});
 await expect(nav.getByRole('link',{name:'围场首页',exact:true})).toBeFocused();
 await page.keyboard.press('Escape');await expect(menu).toHaveAttribute('aria-expanded','false');await expect(menu).toBeFocused();await expect(nav).toBeHidden();
 await menu.click();await page.getByRole('heading',{name:'驾驶舱内。'}).click();await expect(menu).toHaveAttribute('aria-expanded','false');
 await menu.click();await page.getByRole('link',{name:'切换到英文',exact:true}).click();
 await expect(page).toHaveURL(/\/en\/teams\/mercedes\/drivers$/);await expect(page.getByRole('button',{name:'Menu',exact:true})).toHaveAttribute('aria-expanded','false');
 await page.getByRole('button',{name:'Menu',exact:true}).click();
 await page.getByRole('navigation',{name:'Primary navigation',exact:true}).getByRole('link',{name:'Teams',exact:true}).click();
 await expect(page).toHaveURL(/\/en\/teams$/);await expect(page.locator('.team-strip')).toHaveCount(11);
 await page.goBack();await expect(page.getByRole('heading',{name:'IN THE COCKPIT.'})).toBeVisible();
});

test('team tabs, contextual upgrades and locale preserve filters through history and refresh',async({page})=>{
 await page.goto('/zh/teams/mercedes/upgrades?race=17&part=frontWing');
 const tabs=page.getByRole('navigation',{name:'车队导航',exact:true});
 await expect(tabs.getByRole('link',{name:'赛车升级',exact:true})).toHaveAttribute('aria-current','page');
 await tabs.getByRole('link',{name:'车手',exact:true}).click();
 await expect(page).toHaveURL(/\/mercedes\/drivers\?race=17&part=frontWing/);
 await expect(page.getByRole('navigation',{name:'主导航',exact:true}).getByRole('link',{name:'全部车队',exact:true})).toHaveAttribute('aria-current','location');
 await page.getByRole('navigation',{name:'主导航',exact:true}).getByRole('link',{name:'赛车升级',exact:true}).click();
 await expect(page).toHaveURL(/\/mercedes\/upgrades\?race=17&part=frontWing/);
 await expect(page.getByLabel('分站',{exact:true})).toHaveValue('17');await expect(page.locator('.verified-upgrade')).toHaveCount(2);
 await page.getByRole('link',{name:'切换到英文',exact:true}).click();
 await expect(page).toHaveURL(/\/en\/teams\/mercedes\/upgrades\?race=17&part=frontWing/);
 await page.reload();await expect(page.getByLabel('Race',{exact:true})).toHaveValue('17');
 await page.goBack();await expect(page).toHaveURL(/\/zh\/teams\/mercedes\/upgrades/);
 await page.goForward();await expect(page).toHaveURL(/\/en\/teams\/mercedes\/upgrades/);await expect(page.locator('.upgrade-reading:visible')).toHaveCount(1);await expect(page.locator('.upgrade-reading:visible')).toContainText('Declared purpose');
});

test('document titles identify team section and actual driver in both languages',async({page})=>{
 for(const [locale,team,driver] of [['zh','梅赛德斯','拉塞尔'],['en','Mercedes','George Russell']]){
  await page.goto(`/${locale}/teams/mercedes/drivers`);await expect(page).toHaveTitle(new RegExp(`${team}.*${locale==='zh'?'当前车手':'Drivers'}`));
  await page.locator('.driver-art').filter({has:page.getByRole('heading',{name:locale==='zh'?'拉塞尔':'George Russell'})}).click();
  await expect(page).toHaveURL(new RegExp(`/${locale}/drivers/russell$`));await expect(page).toHaveTitle(new RegExp(driver));
  await page.locator('.back-link').click();await expect(page.locator('.driver-grid .driver-card')).toHaveCount(2);
 }
});

test('poster links have visible keyboard focus and comfortable source targets without changing statistics',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/zh/teams/mercedes/drivers');
 await page.waitForFunction(()=>localStorage.getItem('pitwall-locale')==='zh');
 const poster=page.locator('.driver-art:visible').first();await poster.focus();
 await expect(poster).toBeFocused();
 expect(await poster.evaluate(el=>getComputedStyle(el).outlineStyle)).toBe('solid');
 expect(await poster.evaluate(el=>getComputedStyle(el).outlineOffset)).toBe('-3px');
 for(const link of await page.locator('.driver-link a').all())expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
 const stats=await page.locator('.driver-stats:visible').allTextContents();
 await page.getByRole('link',{name:'切换到英文',exact:true}).click();
 await expect(page).toHaveURL(/\/en\/teams\/mercedes\/drivers/);await expect(page.locator('.driver-stats:visible')).toHaveCount(2);
 expect((await page.locator('.driver-stats:visible').allTextContents()).map(t=>t.match(/\d+/g))).toEqual(stats.map(t=>t.match(/\d+/g)));
 await page.emulateMedia({reducedMotion:'reduce'});expect(await poster.evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
});

test('representative team and driver pages fit desktop tablet and mobile with loaded portraits',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 for(const width of [1440,768,390]){
  await page.setViewportSize({width,height:width===390?844:900});
  for(const path of ['/zh/teams/mercedes/drivers','/en/teams/ferrari/drivers','/en/drivers/antonelli','/zh/drivers/tsunoda']){
   await page.goto(path);await expect(page.locator('main')).toBeVisible();
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
   for(const portrait of await page.locator('.driver-portrait').all())await expect.poll(()=>portrait.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }
 }
 expect(errors).toEqual([]);
});
