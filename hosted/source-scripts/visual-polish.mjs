import {chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
await mkdir('docs/screenshots/polish',{recursive:true});
const checks=[];
for(const width of [1440,768,390]){
 await page.setViewportSize({width,height:width===1440?900:844});
 await page.goto('http://127.0.0.1:3000/zh/teams/mclaren/upgrades?part=floor');await page.waitForLoadState('networkidle');
 await page.screenshot({path:`docs/screenshots/polish/upgrades-${width}.png`,fullPage:true});
 await page.locator('.upgrade-filters').screenshot({path:`docs/screenshots/polish/filters-${width}.png`});
 checks.push(await page.evaluate(()=>({width:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth,filters:[...document.querySelectorAll('.select-control select')].map(el=>({label:el.getAttribute('aria-label'),align:getComputedStyle(el).textAlignLast,paddingLeft:getComputedStyle(el).paddingLeft,paddingRight:getComputedStyle(el).paddingRight})),badgeVisible:!!document.querySelector('.demo-label')?.getBoundingClientRect().width})));
}
await page.setViewportSize({width:1440,height:900});
for(const [path,name] of [['/zh/teams/mclaren','team'],['/zh/home','home'],['/zh?replay=1','intro'],['/en/teams/mclaren/upgrades?part=floor','upgrades-en']]){
 await page.goto('http://127.0.0.1:3000'+path);await page.waitForLoadState('networkidle');
 if(name==='intro')await page.locator('.intro-scene[data-state="ready"]').waitFor();
 await page.screenshot({path:`docs/screenshots/polish/${name}.png`,fullPage:name==='upgrades-en'});
}
await page.setViewportSize({width:390,height:844});await page.goto('http://127.0.0.1:3000/zh?replay=1');await page.locator('.intro-scene[data-state="ready"]').waitFor();
await page.screenshot({path:'docs/screenshots/polish/intro-mobile.png'});
checks.push(await page.evaluate(()=>({width:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth})));
await writeFile('docs/visual-polish-checks.json',JSON.stringify({checks,errors},null,2));console.log(JSON.stringify({checks,errors}));await browser.close();
if(errors.length||checks.some(c=>c.overflow))process.exitCode=1;
