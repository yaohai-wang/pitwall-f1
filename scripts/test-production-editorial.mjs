import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {chromium} from '@playwright/test';
const base='https://f1.youkai-ou.com',checks=[],errors=[];
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,headless:true});
try{
 const prior=JSON.parse(await readFile('docs/validation/production-pages-2026-10-18.json','utf8'));
 const page=await browser.newPage();page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message));page.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
 const manifest=await (await page.request.get(base+'/api/public/manifest')).json();assert.equal(manifest.assistantEnabled,true);
 const snapshot=await (await page.request.get(base+manifest.files['snapshot.json'].url)).json();assert.equal(snapshot.prediction.simulations,256);
 const pages=[...new Set(prior.checks.map(c=>'/'+c.locale+'/'+c.route))];
 for(const pageId of pages){const r=await page.request.get(base+'/api/assistant/page?'+new URLSearchParams({pageId}));assert.equal(r.status(),200,pageId);const info=await r.json();assert.equal(info.version,manifest.version);assert.equal(info.snapshotId,snapshot.hash);assert.equal(info.pageId,pageId);}
 checks.push({name:'registered metadata for every route and language',pages:pages.length});
 for(const locale of ['zh','en'])for(const width of [1440,390]){
  await page.setViewportSize({width,height:900});await page.addInitScript(()=>localStorage.setItem('pitwall-motion','off'));
  await page.goto(base+'/'+locale+'/championship');await page.locator('#workers-ai-analysis').waitFor();
  assert.match(await page.locator('.ai-credit').innerText(),/Codex/);
  assert.match(await page.locator('#workers-ai-analysis h2').innerText(),locale==='zh'?/积分领先很清晰/:/The points lead is clear/);
  assert.equal(await page.locator('.commentary-pending').count(),0);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  await page.screenshot({path:`docs/screenshots/production-2026-10-18/commentary-${locale}-${width}.png`,fullPage:true});
  checks.push({name:'published Codex commentary',locale,width});
 }
 for(const method of ['GET','POST'])assert.equal((await page.request.fetch(base+'/api/maintenance',{method})).status(),401);
 checks.push({name:'unauthorized maintenance GET/POST rejected',status:401});
 assert.deepEqual(errors,[]);
 await writeFile('docs/validation/production-editorial-2026-10-18.json',JSON.stringify({at:new Date().toISOString(),version:manifest.version,snapshotHash:snapshot.hash,simulations:snapshot.prediction.simulations,checks,errors,realModelCalls:0},null,2));console.log({checks,errors});
}finally{await browser.close();}
