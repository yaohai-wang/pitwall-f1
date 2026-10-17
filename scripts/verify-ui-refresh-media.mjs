import {chromium} from '@playwright/test';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});
const page=await browser.newPage({viewport:{width:1440,height:900}});
await page.goto('http://127.0.0.1:4174/');
await page.waitForFunction(()=>[...document.querySelectorAll('video')].every(v=>v.readyState>=1||v.error),{timeout:30000});
await page.screenshot({path:'docs/screenshots/ui-refresh-integrated/overview.png',fullPage:true});
const media=[];
for(const video of await page.locator('video').all()){
 await video.scrollIntoViewIfNeeded();
 const result=await video.evaluate(async v=>{v.muted=true;await v.play();for(let i=0;i<50&&v.currentTime<.12;i++)await new Promise(r=>setTimeout(r,60));v.pause();return {url:v.currentSrc,width:v.videoWidth,height:v.videoHeight,duration:v.duration,readyState:v.readyState,error:v.error?.message??null,currentTime:v.currentTime};});media.push(result);
}
const ui=[];
await page.goto('http://127.0.0.1:3000/zh/home');const car=JSON.parse(await readFile('src/config/official-assets.json','utf8'))['red-bull'].carUrl,portrait=JSON.parse(await readFile('src/config/driver-portraits.json','utf8')).max_verstappen.imageUrl;await page.evaluate(async urls=>{await Promise.all(urls.map(async src=>{const image=new Image();image.src=src;await image.decode();}));},[car,portrait]);
for(const [locale,width,height]of[['en',1440,900],['zh',768,1024],['en',390,844],['zh',320,700]]){
 await page.setViewportSize({width,height});await page.goto(`http://127.0.0.1:3000/${locale}?static=1`);await page.locator('.real-enter:not(:disabled)').waitFor();
 const state=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,state:document.querySelector('.real-intro').dataset.state,entry:document.querySelector('.real-enter').getBoundingClientRect().toJSON(),hasCursorCanvas:!!document.querySelector('.real-intro canvas')}));
 ui.push({locale,width,height,...state});await page.screenshot({path:`docs/screenshots/ui-refresh-integrated/a3-${locale}-${width}.png`});
}
await page.setViewportSize({width:390,height:844});await page.goto('http://127.0.0.1:3000/zh/home');await page.screenshot({path:'docs/screenshots/ui-refresh-integrated/home-mobile.png'});
await page.getByRole('button',{name:'智能助手',exact:true}).click();await page.locator('.assistant-state').filter({hasText:'尚未接通'}).waitFor();
const disconnected=await page.locator('.assistant-state').innerText();
const budget=await readFile('data/live/ai/budget.json');const budgetHash=createHash('sha256').update(budget).digest('hex');const before=(await readFile('tmp/ui-refresh-budget-before.sha','utf8')).split(' ')[0];
const unchanged=execFileSync('git',['diff','--name-only','bfb3107','--','data','src/config','src/lib','public','src/components/Intro.tsx','src/components/UpgradeExplorer.tsx','src/components/live/LiveUpgradeExplorer.tsx'],{encoding:'utf8'}).trim();
const result={media,ui,disconnected,budgetHash,budgetUnchanged:before===budgetHash,dataConfigArtAndUpgradeFilesUnchanged:unchanged==='',unexpectedChangedFiles:unchanged};
await writeFile('docs/validation/ui-refresh-integrated/media-checks.json',JSON.stringify(result,null,2)+'\n');await browser.close();
if(media.length!==8||media.some(v=>v.error||v.readyState<2||v.currentTime===0)||ui.some(v=>v.overflow)||before!==budgetHash||unchanged)throw Error('Review validation failed');
console.log('8 videos decoded; responsive intro checks, disconnected AI and budget/data preservation verified.');
