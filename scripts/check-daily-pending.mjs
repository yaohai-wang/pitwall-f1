import {chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE??'/Users/youkaiou/Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',headless:true});
await mkdir('docs/screenshots/daily-no-paid',{recursive:true});const checks=[];
try{for(const [target,origin] of [['next','http://127.0.0.1:3000'],['hosted','http://127.0.0.1:8787']])for(const locale of ['zh','en'])for(const width of [1440,390]){
 const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(()=>localStorage.setItem('pitwall-motion','off'));await page.goto(`${origin}/${locale}/championship`);await page.locator('.commentary-pending').waitFor();await page.screenshot({path:`docs/screenshots/daily-no-paid/${target}-${locale}-${width}.png`,fullPage:true});const state=await page.evaluate(()=>({text:document.querySelector('.commentary-pending')?.textContent,width:innerWidth,scroll:document.documentElement.scrollWidth}));assert.equal(state.width,state.scroll);assert.equal(errors.length,0);checks.push({target,locale,...state,errors});await page.close();
}
for(const method of ['GET','POST']){const r=await fetch('http://127.0.0.1:8787/api/maintenance?summary=1',{method});assert.equal(r.status,401);checks.push({route:'maintenance without token',method,status:r.status});}
await writeFile('docs/validation/daily-pending-pages-2026-10-18.json',JSON.stringify(checks,null,2));console.log(JSON.stringify({checks:checks.length,passed:true}));
}finally{await browser.close();}
