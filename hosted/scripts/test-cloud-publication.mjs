import assert from 'node:assert/strict';
import {writeFile,mkdir} from 'node:fs/promises';
import {chromium} from '../../node_modules/@playwright/test/index.mjs';
import {observeAssets,assertStyled} from './asset-check.mjs';
const base='http://127.0.0.1:8787';
const headers={Authorization:'Bearer local-test-only-token-not-for-deployment-20261016','Content-Type':'application/json'};
const get=async()=>{const r=await fetch(base+'/api/maintenance',{headers});assert.equal(r.status,200);return r.json();};
const post=(patch,expectedVersion,reviewer='LOCAL TEST — not published')=>fetch(base+'/api/maintenance',{method:'POST',headers,body:JSON.stringify({patch,expectedVersion,reviewer})});
const original=await get();const news=original.data['news.json'];const results=[];
const browser=await chromium.launch({headless:true,executablePath:'/Users/youkaiou/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/chrome-headless-shell'});
const errors=[],assetFailures=[];
try{
 assert.equal((await fetch(base+'/api/maintenance')).status,401);results.push('unauthenticated reads denied');
 assert.equal((await fetch(base+'/api/maintenance',{method:'POST',body:'{}'})).status,401);results.push('unauthenticated writes denied');
 assert.equal((await post({'snapshot.json':{}},original.version)).status,422);results.push('editor cannot overwrite race data');
 const bad=structuredClone(news);bad.articles[0].sourceHash='bad';
 assert.equal((await post({'news.json':bad},original.version)).status,422);assert.equal((await get()).version,original.version);results.push('invalid evidence rejected without changing revision');
 const bootstrap=await post({'news.json':news},original.version);assert.equal(bootstrap.status,200,await bootstrap.text());results.push('valid initial snapshot saved to database');
 const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
 observeAssets(page,assetFailures);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.clock.install();
 await page.goto(base+'/zh/news',{waitUntil:'networkidle'});
 await assertStyled(page);
 await page.getByText('卡马拉回顾哈斯选拔测试：先适应，再发挥',{exact:false}).first().waitFor();
 const old=await get();const changed=structuredClone(news);changed.articles[0].title.zh='仅本地测试：更新链路验证';
 assert.equal((await post({'news.json':changed},old.version)).status,200);
 await page.clock.runFor(61000);
 await page.getByText('仅本地测试：更新链路验证',{exact:false}).first().waitFor({timeout:15000});results.push('open page refreshed automatically after publication');
 const now=await get();
 const a=structuredClone(news),b=structuredClone(news);a.articles[0].summary.zh+=' ';b.articles[0].summary.en+=' ';
 const race=await Promise.all([post({'news.json':a},now.version),post({'news.json':b},now.version)]);
 assert.deepEqual(race.map(r=>r.status).sort(),[200,409]);results.push('concurrent writes allow one winner; stale writer rejected');
 const current=await get();assert.equal((await post({'news.json':news},current.version)).status,200);
 await mkdir('../docs/screenshots/cloud-preview-2026-10-18',{recursive:true});
 for(const [path,width,height,name] of [['/zh/home',1440,900,'home-zh'],['/en/news',1440,900,'news-en'],['/zh/teams/mercedes/upgrades?race=16&part=floor',390,844,'upgrades-zh-mobile']]){
  const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  observeAssets(p,assetFailures);
  const r=await p.goto(base+path,{waitUntil:'networkidle'});assert.equal(r.status(),200);
  assert(await p.locator('body').innerText());
  await assertStyled(p);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await p.screenshot({path:`../docs/screenshots/cloud-preview-2026-10-18/${name}.png`,fullPage:false});results.push('page validated '+path);await p.close();
 }
 assert.deepEqual(errors,[]);results.push('no browser page errors');
 assert.deepEqual(assetFailures,[]);results.push('all styles, scripts, fonts and requested images loaded');
 console.log(JSON.stringify({passed:true,checks:results,errors}));
 await writeFile('../docs/cloud-publication-check-2026-10-18.json',JSON.stringify({passed:true,checkedAt:new Date().toISOString(),base,checks:results,errors},null,2));
}finally{
 const current=await get();await post({'news.json':news},current.version);
 await browser.close();
}
