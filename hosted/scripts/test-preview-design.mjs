import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from '../../node_modules/@playwright/test/index.mjs';
import {observeAssets,assertStyled} from './asset-check.mjs';
const base='http://127.0.0.1:8787';
const dir='../docs/screenshots/preview-restored-2026-10-18';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE??'/Users/youkaiou/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/chrome-headless-shell'});
const assets=[],errors=[],checks=[];
const pageFor=async(width)=>{const p=await browser.newPage({viewport:{width,height:width===390?844:900},reducedMotion:'reduce'});observeAssets(p,assets);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});return p;};
try{
 for(const width of [1440,768,390])for(const locale of ['zh','en'])for(const [name,route] of [['home','home'],['drivers','teams/ferrari/drivers'],['upgrades','teams/mercedes/upgrades?race=16&part=floor']]){
  const p=await pageFor(width);const response=await p.goto(`${base}/${locale}/${route}`,{waitUntil:'networkidle'});assert.equal(response.status(),200);await assertStyled(p);
  if(name==='home'){assert.equal(await p.locator('.team-strip').count(),11);assert.equal(await p.locator('.team-gallery').evaluate(e=>getComputedStyle(e).display),'flex');}
  if(name==='drivers'){
   assert.equal(await p.locator('.driver-card').count(),2);
   for(const image of await p.locator('.driver-portrait').all()){await image.scrollIntoViewIfNeeded();await image.evaluate(img=>img.complete&&img.naturalWidth?undefined:new Promise((resolve,reject)=>{img.addEventListener('load',resolve,{once:true});img.addEventListener('error',()=>reject(Error('portrait failed')),{once:true});}));}
   await p.evaluate(()=>scrollTo(0,0));
  }
  if(name==='upgrades'){assert(await p.locator('.upgrade-callout.is-updated').count()>0);await p.locator('.technical-car-photo').evaluate(img=>img.complete&&img.naturalWidth?undefined:new Promise((resolve,reject)=>{img.addEventListener('load',resolve,{once:true});img.addEventListener('error',()=>reject(Error('car reference failed')),{once:true});}));}
  await p.screenshot({path:`${dir}/${name}-${locale}-${width}.png`,fullPage:name!=='home'});
  checks.push({route:`/${locale}/${route}`,width,styled:true});await p.close();
  assert.deepEqual(assets,[],'Static assets failed to load');assert.deepEqual(errors,[],'Browser runtime errors');
 }
 const p=await pageFor(1440);
 await p.goto(base+'/zh/home',{waitUntil:'networkidle'});
 await p.getByTestId('team-ferrari').focus();
 await p.waitForFunction(()=>document.querySelector('[data-testid="team-ferrari"]')?.classList.contains('selected'));
 await p.getByTestId('team-ferrari').press('Enter');await p.waitForURL('**/zh/teams/ferrari');await p.waitForLoadState('networkidle');await assertStyled(p);
 await p.locator('.team-tabs a[href*="/drivers"]').click();await p.waitForURL('**/zh/teams/ferrari/drivers');await p.locator('.driver-card').first().waitFor();assert.equal(await p.locator('.driver-card').count(),2);
 checks.push({interaction:'keyboard gallery navigation and team tabs',passed:true});
 await p.goto(base+'/zh/teams/mercedes/upgrades?race=16&part=floor',{waitUntil:'networkidle'});
 const hotspotName=await p.locator('.upgrade-callout.is-updated:not(.is-selected)').first().getAttribute('aria-label');
 assert(hotspotName);const hotspot=p.getByRole('button',{name:hotspotName,exact:true});
 // SSR buttons can become visible before their client boundary is hydrated.
 await p.waitForFunction(button=>Object.keys(button).some(key=>key.startsWith('__reactProps$')&&typeof button[key]?.onClick==='function'),await hotspot.elementHandle());
 await hotspot.click();
 await p.waitForFunction(()=>new URL(location.href).searchParams.get('part')!=='floor');
 const part=new URL(p.url()).searchParams.get('part');assert(part);
 await p.getByRole('link',{name:'切换到英文',exact:true}).click();
 await p.waitForURL('**/en/teams/mercedes/upgrades?*');
 assert.equal(new URL(p.url()).searchParams.get('race'),'16');assert.equal(new URL(p.url()).searchParams.get('part'),part);
 await p.reload({waitUntil:'networkidle'});await assertStyled(p);assert.equal(new URL(p.url()).searchParams.get('part'),part);
 checks.push({interaction:'upgrade hotspot, locale switch and reload preserve filters',passed:true});
 await p.close();
 for(const locale of ['zh','en'])for(const route of ['teams','teams/ferrari','teams/ferrari/news','teams/ferrari/results','news','results','calendar','standings?type=drivers','standings?type=constructors','championship?type=drivers','championship?type=constructors','rules','methodology','drivers/leclerc']){
  const page=await pageFor(1440);const response=await page.goto(`${base}/${locale}/${route}`,{waitUntil:'networkidle'});assert.equal(response.status(),200);await assertStyled(page);await page.close();checks.push({route:`/${locale}/${route}`,width:1440,styled:true});
 }
 assert.deepEqual(assets,[],'Static assets failed to load');assert.deepEqual(errors,[],'Browser runtime errors');
 const report={passed:true,checkedAt:new Date().toISOString(),base,checks,assetFailures:assets,pageErrors:errors};
 await writeFile('../docs/preview-restoration-check-2026-10-18.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{await browser.close();}
