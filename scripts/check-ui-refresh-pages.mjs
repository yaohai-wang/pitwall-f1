import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
const root=new URL('../',import.meta.url),target=process.env.REVIEW_TARGET??'next',out=new URL(`docs/screenshots/ui-refresh-pages-phase2/${target}/`,root),validation=new URL(`docs/validation/ui-refresh-pages-phase2/${target}/`,root);await fs.mkdir(out,{recursive:true});await fs.mkdir(validation,{recursive:true});
const origin=process.env.REVIEW_ORIGIN??'http://127.0.0.1:3000';
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE??'/Users/youkaiou/Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',headless:true});
const routes=['home','teams/ferrari','teams/mercedes/upgrades?race=16','news','standings?type=drivers','standings?type=constructors','results','results?view=team&team=ferrari','championship','rules'];
const checks=[];const quick=process.argv.includes('--quick');
for(const locale of quick?['zh']:['zh','en'])for(const width of quick?[1440,390]:[1440,768,390]){
 const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});await context.addInitScript(()=>{localStorage.setItem('pitwall-motion','off');});
 const page=await context.newPage();let errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400)errors.push(`${r.status()} ${r.url()}`);});
 for(const [i,route] of routes.entries()){
  errors=[];const response=await page.goto(`${origin}/${locale}/${route}`,{waitUntil:'domcontentloaded',timeout:120000});await page.locator('main h1').first().waitFor({timeout:120000});await page.waitForLoadState('networkidle',{timeout:30000});
  await page.evaluate(async()=>{for(let y=0;y<document.body.scrollHeight;y+=700){scrollTo(0,y);await new Promise(r=>setTimeout(r,80));}scrollTo(0,0);await document.fonts.ready;});await page.waitForLoadState('networkidle',{timeout:30000});
  const layout=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,overflow:[...document.querySelectorAll('main *')].filter(el=>{const r=el.getBoundingClientRect();const s=getComputedStyle(el);return r.width>0&&(r.right>innerWidth+1||r.left< -1)&&s.position!=='absolute'&&s.position!=='fixed'&&!el.closest('.team-gallery,.calendar-timeline,.compact-results,.marquee-window,.live-table-scroll,.points-chart,.assistant-panel');}).slice(0,8).map(el=>[el.tagName,el.className,Math.round(el.getBoundingClientRect().right)]),heading:document.querySelector('h1')?.textContent}));
  await page.screenshot({path:new URL(`${locale}-${i}-${width}.png`,out).pathname,fullPage:true,caret:'initial'});checks.push({locale,width,route,status:response.status(),errors:[...errors],...layout});console.log(JSON.stringify(checks.at(-1)));
 }
 await context.close();
}
await browser.close();await fs.writeFile(new URL((quick?'quick':'layout')+'.json',validation),JSON.stringify({origin,at:new Date().toISOString(),checks},null,2));
if(checks.some(x=>x.status!==200||x.errors.length||x.scroll>x.width+1))process.exitCode=1;
