import {chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE??'/Users/youkaiou/Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'});
const base='http://127.0.0.1:4186',out='docs/validation/ui-refresh-pages-prototypes';await mkdir(out,{recursive:true});
const results=[];
for(const width of [1440,390]){
 const page=await browser.newPage({viewport:{width,height:width===390?844:900}});let errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(let i=0;i<=10;i++){
  errors=[];await page.goto(`${base}/study.html?p=P${i}`,{waitUntil:'networkidle'});await page.waitForFunction(()=>window.__prototype,{timeout:15000});
  await page.screenshot({path:`${out}/smoke-p${i}-${width}.png`});
  const metrics=await page.evaluate(()=>({title:document.title,overflow:document.documentElement.scrollWidth>innerWidth,bodyWidth:document.documentElement.scrollWidth,images:window.__prototype.images(),smallText:[...document.querySelectorAll('body *')].filter(n=>n.getClientRects().length&&[...n.childNodes].some(c=>c.nodeType===3&&c.textContent.trim())&&parseFloat(getComputedStyle(n).fontSize)<12).map(n=>({tag:n.tagName,text:n.textContent.slice(0,50),size:getComputedStyle(n).fontSize}))}));
  results.push({id:`P${i}`,width,errors,...metrics});console.log(`P${i} ${width} overflow=${metrics.overflow} errors=${errors.length} images=${metrics.images.filter(x=>!x.loaded).length} tiny=${metrics.smallText.length}`);
 }
 await page.close();
}
await writeFile(`${out}/smoke.json`,JSON.stringify(results,null,2)+'\n');await browser.close();
if(results.some(x=>x.errors.length||x.overflow||x.smallText.length))process.exitCode=1;
