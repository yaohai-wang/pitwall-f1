import {chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
const dir='docs/screenshots/intro-real-car';await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});
const evidence=[];
for(const [name,width,height] of [['desktop',1440,900],['mobile',390,844]]){
 const context=await browser.newContext({viewport:{width,height},recordVideo:{dir,size:{width,height}}});
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:3000/en?replay=1');
 await page.locator('.real-intro[data-state=ready]').waitFor({timeout:20000});
 await page.waitForTimeout(900);
 const bounds=await page.locator('.real-car').boundingBox();
 const details=await page.locator('.real-intro').evaluate(root=>({state:root.dataset.state,car:root.dataset.car,images:[...root.querySelectorAll('img')].map(img=>({src:img.getAttribute('src'),natural:[img.naturalWidth,img.naturalHeight]})),overflow:document.documentElement.scrollWidth>innerWidth}));
 await page.screenshot({path:`${dir}/${name}-complete.png`});
 const video=page.video();await context.close();await video.saveAs(`${dir}/${name}.webm`);await video.delete();
 const still=await browser.newContext({viewport:{width,height}});const shot=await still.newPage();
 for(const stage of ['arrival','braking','parked','text']){
  await shot.goto(`http://127.0.0.1:3000/en?replay=1&stage=${stage}`);
  await shot.locator('.real-sharp').waitFor();await shot.waitForFunction(()=>document.querySelector('.real-sharp')?.naturalWidth>0);
  await shot.waitForTimeout(450);
  await shot.screenshot({path:`${dir}/${name}-${stage}.png`});
 }
 await still.close();evidence.push({name,width,height,bounds,details,errors});
}
await browser.close();await writeFile('docs/validation/intro-real-car/capture.json',JSON.stringify(evidence,null,2)+'\n');
console.log(JSON.stringify(evidence,null,2));
