import {chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});
await mkdir('tmp/ui-refresh-preview',{recursive:true});
const evidence=[];
for(const [width,height] of [[1440,900],[390,844]]){
 const context=await browser.newContext({viewport:{width,height},isMobile:width<700,hasTouch:width<700});
 const page=await context.newPage();page.on('pageerror',e=>console.error('PAGE ERROR',e.message));
 for(const id of width<700?['A1','A2','A3']:['A1','A2','A3','B1','B2','B6']){
  await page.goto(`http://127.0.0.1:4173/demo.html?demo=${id}`);
  await page.waitForFunction(()=>window.__prototype,{timeout:30000});if(id.startsWith('A'))await page.locator('.intro[data-state=finished]').waitFor({timeout:20000});else await page.waitForTimeout(1000);
  await page.screenshot({path:`tmp/ui-refresh-preview/${id}-${width}.png`});
  evidence.push({id,width,overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),images:await page.evaluate(()=>window.__prototype.images())});
  console.log(id,width,'captured');
 }
 await context.close();
}
await browser.close();await writeFile('tmp/ui-refresh-preview/evidence.json',JSON.stringify(evidence,null,2));
