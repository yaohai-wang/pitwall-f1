import {chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
const root='docs/screenshots/fix-2026-10-17';
const b=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});const checks=[];
for(const width of [1440,390]){
 const context=await b.newContext({viewport:{width,height:width===1440?900:844},deviceScaleFactor:1,reducedMotion:'reduce'});
 for(const [name,path,selector] of [['gallery','/zh/home','.team-gallery'],['drivers','/zh/teams/ferrari/drivers','.driver-grid'],['upgrades','/zh/teams/mercedes/upgrades?race=17&part=frontWing','.upgrade-layout']]){
  const versions=[];
  for(const [version,port] of [['baseline',3001],['current',3000]]){
   const p=await context.newPage();await p.goto(`http://127.0.0.1:${port}${path}`,{waitUntil:'networkidle'});await p.locator(selector).waitFor();
   for(const img of await p.locator(selector+' img').all()){await img.scrollIntoViewIfNeeded();await img.evaluate(i=>i.decode().catch(()=>{}));}
   await p.evaluate(async()=>{await document.fonts.ready;const g=document.querySelector('.team-gallery');if(g)g.scrollLeft=0;scrollTo({top:0,behavior:'instant'});});await p.mouse.move(0,0);await p.waitForTimeout(400);
   const metrics=await p.locator(selector).evaluate(e=>{const base=e.getBoundingClientRect();return {box:{x:base.x,y:base.y,width:base.width,height:base.height},elements:[...e.querySelectorAll('img,.driver-art,.driver-stats,.upgrade-visual,.upgrade-reading,.part-grid')].map(el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return {class:el.className,x:r.x-base.x,y:r.y-base.y,width:r.width,height:r.height,font:s.font,filter:s.filter,src:el.getAttribute('src')};})};});
   await mkdir(`${root}/${version}`,{recursive:true});if(name==='upgrades'){await p.screenshot({fullPage:true,clip:metrics.box,animations:'disabled'});await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await p.waitForTimeout(1000);}const bytes=await p.screenshot({path:`${root}/${version}/${name}-${width}.png`,fullPage:true,clip:metrics.box,animations:'disabled'});versions.push({metrics,bytes});await p.close();
  }
  checks.push({file:`${name}-${width}.png`,byteIdentical:versions[0].bytes.equals(versions[1].bytes),geometryAndStylesIdentical:JSON.stringify(versions[0].metrics)===JSON.stringify(versions[1].metrics),baseline:versions[0].metrics,current:versions[1].metrics});console.log(name,width,checks.at(-1).byteIdentical,checks.at(-1).geometryAndStylesIdentical);
 }
 await context.close();
}
await writeFile('docs/fix-2026-10-17-baseline-comparison.json',JSON.stringify({baselineCommit:'b7b80e4',transport:'Unmodified original image URLs; no response fixtures',capture:'Full-page document clip with fixed scroll and viewport',checks},null,2));await b.close();
if(checks.some(c=>!c.geometryAndStylesIdentical))process.exitCode=1;
