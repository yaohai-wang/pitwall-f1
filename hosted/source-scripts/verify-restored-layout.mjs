import {chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});
const page=await browser.newPage();const errors=[],checks=[];
page.on('pageerror',e=>errors.push(e.message));
await mkdir('docs/screenshots/restored',{recursive:true});
for(const width of [1440,768,390]){
 await page.setViewportSize({width,height:width===1440?900:844});
 for(const route of ['zh/home','zh/teams/ferrari/drivers','zh/teams/mercedes/upgrades?race=17&part=frontWing','en/teams/mercedes/upgrades?race=17&part=frontWing','zh/standings']){
  await page.goto('http://127.0.0.1:3000/'+route);await page.waitForLoadState('networkidle');
  for(const image of await page.locator('.official-car,.driver-portrait,.portrait-avatar').all()){
   await image.scrollIntoViewIfNeeded();await image.evaluate(i=>i.decode?.().catch(()=>{}));
  }
  await page.evaluate(()=>scrollTo(0,0));
  const metrics=await page.evaluate(()=>({path:location.pathname+location.search,width:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth,images:[...document.querySelectorAll('img.official-car,img.driver-portrait,img.portrait-avatar')].map(i=>({loaded:i.complete&&i.naturalWidth>0,src:i.getAttribute('src')})),galleryWidth:document.querySelector('.official-gallery')?.clientWidth,carWidth:document.querySelector('.official-gallery img')?.width}));
  checks.push(metrics);
  await page.screenshot({path:`docs/screenshots/restored/${route.replaceAll('/','-').replaceAll('?','-').replaceAll('&','-').replaceAll('=','-')}-${width}.png`,fullPage:true});
 }
}
await page.setViewportSize({width:1440,height:900});await page.goto('http://127.0.0.1:3000/zh/home');await page.getByTestId('team-cadillac').focus();await page.screenshot({path:'docs/screenshots/restored/gallery-keyboard.png'});
await page.emulateMedia({reducedMotion:'reduce'});checks.push({reducedMotion:await page.locator('.official-gallery img').first().evaluate(i=>getComputedStyle(i).transitionDuration)});
await writeFile('docs/restored-layout-checks.json',JSON.stringify({checks,errors},null,2));
console.log(JSON.stringify({pages:checks.length-1,errors,overflow:checks.filter(c=>c.overflow).length,brokenImages:checks.flatMap(c=>c.images??[]).filter(i=>!i.loaded).length,galleryWidths:checks.filter(c=>c.galleryWidth).map(c=>({viewport:c.width,gallery:c.galleryWidth,car:c.carWidth}))}));
await browser.close();if(errors.length||checks.some(c=>c.overflow||c.images?.some(i=>!i.loaded)))process.exitCode=1;
