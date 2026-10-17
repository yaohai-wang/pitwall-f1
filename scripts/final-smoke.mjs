import {chromium} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[];const failures=[];const statuses=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
page.on('requestfailed',r=>{if(!r.failure()?.errorText.includes('ERR_ABORTED'))failures.push({url:r.url(),error:r.failure()?.errorText});});
for(const path of ['/zh/home','/zh/teams/ferrari/upgrades?part=floor','/en/championship','/en/news']){
 const response=await page.goto('http://127.0.0.1:3000'+path);await page.waitForLoadState('networkidle');
 statuses.push({path,status:response.status(),overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)});
 if(path==='/zh/home')await page.screenshot({path:'docs/screenshots/home-first-fold.png'});
}
await page.setViewportSize({width:390,height:844});await page.goto('http://127.0.0.1:3000/zh?replay=1');await page.locator('.intro-scene[data-state="ready"]').waitFor();await page.screenshot({path:'docs/screenshots/intro-mobile.png'});
const report={browser:await browser.version(),statuses,errors,failures};await writeFile('docs/browser-smoke.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));await browser.close();
if(errors.length||failures.length||statuses.some(s=>s.status!==200||s.overflow))process.exitCode=1;
