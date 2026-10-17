import {chromium} from '@playwright/test';
import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const captures=JSON.parse(await readFile('docs/validation/ui-refresh-prototypes/captures.json','utf8'));
assert.equal(captures.length,15);
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],checks=[];
page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://127.0.0.1:4173/');await page.locator('.study').last().waitFor();
const videos=await page.locator('video').evaluateAll(videos=>Promise.all(videos.map(v=>new Promise(resolve=>{v.preload='metadata';v.onloadedmetadata=()=>resolve({src:v.querySelector('source').getAttribute('src'),width:v.videoWidth,height:v.videoHeight,duration:v.duration,error:null});v.onerror=()=>resolve({src:v.currentSrc,error:v.error.message});v.load();}))));
for(const v of videos){assert.equal(v.error,null);assert(v.duration>2);assert(v.width===1440&&v.height===900||v.width===390&&v.height===844);}
checks.push('All 15 overview videos decode with correct dimensions and nonzero durations');
const paths=await page.locator('video').evaluateAll(videos=>videos.map(v=>v.poster));for(const path of paths)assert((await page.request.get(path)).ok());
checks.push('All 15 key-frame posters return HTTP 200');
for(const width of [1440,390]){
 await page.setViewportSize({width,height:width===390?844:900});
 for(const id of ['A1','A2','A3','B1','B2','B3','B4','B5-lights','B5-bar','B6']){
  await page.goto(`http://127.0.0.1:4173/demo.html?demo=${id}&lang=en`);await page.waitForFunction(()=>window.__prototype,{timeout:30000});
  assert.equal(await page.evaluate(()=>document.documentElement.lang),'en');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`${id} English overflow at ${width}`);
 }
 checks.push(`All 10 candidates render English without document overflow at ${width}px`);
}
await page.setViewportSize({width:1440,height:900});await page.goto('http://127.0.0.1:4173/demo.html?demo=A1');await page.waitForFunction(()=>window.__prototype);
await page.locator('#fluid-toggle').evaluate(b=>{b.click();b.click();});await page.locator('canvas').waitFor();assert.equal(await page.locator('canvas').count(),1);
await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>!document.querySelector('canvas'));assert(await page.locator('#fluid-toggle').isDisabled());
checks.push('Rapid fluid enable requests create only one canvas; enabling reduced motion removes it');
await page.goto('http://127.0.0.1:4173/demo.html?demo=B1');await page.waitForFunction(()=>window.__prototype);
const spot=await page.locator('.team-strip').first().evaluate(el=>{el.dispatchEvent(new PointerEvent('pointermove',{clientX:100,clientY:300,pointerType:'mouse'}));return el.style.getPropertyValue('--x');});assert.equal(spot,'');
checks.push('Reduced motion keeps the gallery spotlight static');await page.emulateMedia({reducedMotion:'no-preference'});
// A representative active key frame for the indeterminate thin loader.
await page.setViewportSize({width:1440,height:900});await page.goto('http://127.0.0.1:4173/demo.html?demo=B5-bar');await page.waitForFunction(()=>window.__prototype);
await page.locator('.thin-loader i').evaluate(el=>{for(const a of el.getAnimations()){a.pause();a.currentTime=500;}});await page.screenshot({path:'docs/screenshots/ui-refresh-prototypes/b5-bar-desktop.png'});
await page.goto('http://127.0.0.1:4173/');await page.locator('.study').last().waitFor();await page.evaluate(()=>Promise.all([...document.querySelectorAll('video')].map(v=>new Promise(resolve=>{const img=new Image();img.onload=resolve;img.onerror=resolve;img.src=v.poster;}))));await page.locator('video').evaluateAll(videos=>Promise.all(videos.map(v=>new Promise(resolve=>{v.onloadeddata=resolve;v.onerror=resolve;v.preload='auto';v.load();}))));await page.waitForTimeout(500);await page.screenshot({path:'docs/screenshots/ui-refresh-prototypes/overview.png',fullPage:true});
assert.equal(errors.length,0);await browser.close();await writeFile('docs/validation/ui-refresh-prototypes/delivery-checks.json',JSON.stringify({checks,videos,errors},null,2)+'\n');console.log(checks.join('\n'));
