import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});
const report={checks:[],errors:[],assets:[],performance:[]};
const check=(name,detail={})=>{report.checks.push({name,...detail});console.log('PASS',name);};
const context=await browser.newContext({viewport:{width:1440,height:900}}),page=await context.newPage();
page.on('pageerror',e=>report.errors.push(e.message));
const modules=[];page.on('request',r=>{if(r.url().includes('/fluid.js'))modules.push(r.url());});
const go=async(id,extra='')=>{await page.goto(`http://127.0.0.1:4173/demo.html?demo=${id}${extra}`);await page.waitForFunction(()=>window.__prototype,{timeout:30000});};
for(const id of ['A1','A2','A3']){
 await go(id);assert.equal(modules.length,0,'Fluid not loaded by default');
 assert.match(await page.locator('.race-kicker').innerText(),/2026 新加坡大奖赛.*分站冠军/);
 const samples=[];
 for(const time of [.1,.8,1.65,1.75,3.8])samples.push(await page.evaluate(time=>{window.__prototype.seek(time);const el=document.querySelector('.car-motion'),m=new DOMMatrix(getComputedStyle(el).transform),r=el.getBoundingClientRect();return {time,x:m.e,angle:Math.atan2(m.b,m.a)*180/Math.PI,left:r.left,right:r.right};},time));
 assert(samples[0].right<0,'Starts beyond the left edge');assert(samples[1].x>samples[0].x);assert(samples[2].x>samples[1].x);assert(samples[2].angle>0,'Right-side nose dips down');assert(Math.abs(samples.at(-1).angle)<.01);
 const layering=await page.evaluate(()=>({car:Number(getComputedStyle(document.querySelector('.car-position')).zIndex),portrait:Number(getComputedStyle(document.querySelector('.portrait-window')).zIndex),tint:getComputedStyle(document.querySelector('.portrait-tint')).display,carTransform:getComputedStyle(document.querySelector('.hero-car')).transform}));
 assert(layering.car>layering.portrait);assert.equal(layering.tint,'none');assert.equal(layering.carTransform,'none');
 assert.equal(await page.locator('.intro').evaluate(el=>el.scrollWidth>el.clientWidth),false);
 report.assets.push(...await page.evaluate(()=>window.__prototype.images()));check(`${id}: real champion, left→right, right nose dip, foreground car, no flip`,{samples,layering});
 await page.locator('.moving-button').focus();assert.equal(await page.locator('.moving-button').evaluate(el=>getComputedStyle(el).outlineStyle),'solid');
}
await page.locator('.moving-button').press('Enter');await page.waitForURL(/demo=B1/);check('Entry button keyboard activation stays in independent prototypes');
await go('A2','&lang=en');assert.match(await page.locator('.race-kicker').innerText(),/2026 SINGAPORE GRAND PRIX.*RACE WINNER/);check('English race-winner label');
await go('A1','&fluid=on');assert.equal(await page.locator('#fluid-toggle').getAttribute('aria-checked'),'true');assert.equal(await page.locator('canvas').count(),1);
await page.mouse.move(250,250);await page.mouse.move(600,380,{steps:20});
const timing=await page.evaluate(()=>new Promise(resolve=>{const times=[];let previous=performance.now();function frame(now){times.push(now-previous);previous=now;if(times.length<90)requestAnimationFrame(frame);else resolve({medianMs:times.sort((a,b)=>a-b)[45],p95Ms:times[85],sampleFrames:90});}requestAnimationFrame(frame);}));report.performance.push({scenario:'A1 fluid enabled, headless Chromium',...timing});
await page.locator('#fluid-toggle').click();assert.equal(await page.locator('canvas').count(),0);assert.equal(await page.locator('#fluid-toggle').getAttribute('aria-checked'),'false');check('Fluid shader compiles, toggles on/off and removes canvas',timing);
await go('B1');const first=page.locator('.team-strip').first();await first.focus();assert.match(await first.getAttribute('class'),/selected/);await first.press('Enter');assert.match(await page.locator('.interaction-status').first().innerText(),/578/);check('B1 keyboard focus expands strip and selection reads actual standings');
await go('B2');const card=page.locator('.driver-card').first(),box=await card.boundingBox();await page.mouse.move(box.x+box.width*.95,box.y+80);await page.waitForTimeout(300);const matrix=await card.evaluate(el=>getComputedStyle(el).transform);assert(!matrix.startsWith('matrix3d'));const angle=await card.evaluate(el=>{const m=new DOMMatrix(getComputedStyle(el).transform);return Math.atan2(m.b,m.a)*180/Math.PI;});assert(Math.abs(angle)<=4);assert.equal(await page.locator('.driver-card').count(),2);check('B2 two original poster cards, 2D rotation ≤4°',{angle});
await go('B3');await page.locator('[data-section=upgrades]').click();await page.waitForTimeout(1200);assert.match(await page.locator('.site-header').getAttribute('class'),/scrolled/);assert.equal(await page.locator('[data-section=upgrades]').getAttribute('aria-current'),'page');check('B3 glass-on-scroll and active underline follow internal navigation');
await go('B4');await page.keyboard.press('Tab');await page.locator('.dock-item').first().focus();await page.waitForTimeout(300);assert.equal(await page.locator('.dock-item').first().evaluate(el=>getComputedStyle(el,'::before').opacity),'1');await page.locator('.dock-item').first().press('Enter');assert.match(await page.locator('.dock-status').innerText(),/车手积分榜/);check('B4 keyboard feedback and selection');
for(const id of ['B5-lights','B5-bar','B6']){await go(id);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);check(`${id}: ready without desktop overflow`);}
// Every candidate also responds to a mobile viewport; full intro captures are separate.
await page.setViewportSize({width:390,height:844});
for(const id of ['A1','A2','A3','B1','B2','B3','B4','B5-lights','B5-bar','B6']){
 await go(id,'&fluid=on');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`${id} mobile overflow`);
 if(id.startsWith('A')){assert(await page.locator('#fluid-toggle').isDisabled());assert.equal(await page.locator('canvas').count(),0);const r=await page.locator('.car-position').boundingBox();assert(r.width>390*.92);}
 check(`${id}: 390px layout, no document overflow${id.startsWith('A')?', larger car and fluid disabled':''}`);
}
await page.setViewportSize({width:1440,height:900});await page.emulateMedia({reducedMotion:'reduce'});
for(const id of ['A1','A2','A3','B2','B5-lights','B5-bar','B6']){await go(id,'&fluid=on');const active=await page.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running').length);assert.equal(active,0);assert.equal(await page.locator('canvas').count(),0);check(`${id}: reduced motion has no running animation`);}
await page.goto('http://127.0.0.1:4173/');await page.locator('.study').last().waitFor();assert.equal(await page.locator('.study').count(),12);assert.equal(await page.locator('video').count(),15);check('Overview contains all 12 choices and 15 videos');
const forbidden=await page.request.get('http://127.0.0.1:4173/.env.local');assert.equal(forbidden.status(),404);check('Local server only exposes allowlisted prototype/media files');
const baseline=JSON.parse(await readFile('design/prototypes/ui-refresh-2026-10-17/production-baseline.json','utf8'));
for(const [file,expected]of Object.entries(baseline)){const actual=createHash('sha256').update(await readFile(file)).digest('hex');assert.equal(actual,expected,`Formal file changed: ${file}`);}check('All formal source, public assets and data hashes unchanged',{files:Object.keys(baseline).length});
assert.equal(report.errors.length,0);assert(report.assets.every(x=>x.loaded));
await browser.close();await writeFile('docs/validation/ui-refresh-prototypes/checks.json',JSON.stringify(report,null,2)+'\n');
console.log(`${report.checks.length} checks passed; no page errors.`);
