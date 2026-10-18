import {chromium} from '@playwright/test';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {observeAssets,assertStyled} from '../hosted/scripts/asset-check.mjs';
const base='https://f1.youkai-ou.com',dir='docs/screenshots/production-2026-10-18';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,headless:true});
const checks=[],failures=[],assets=[],errors=[];
try{
 const source=JSON.parse(await readFile('tmp/deploy/online-source.json','utf8'));
 const discover=await browser.newPage();await discover.goto(base+'/en/home');await discover.locator('.team-strip').first().waitFor();
 const teams=await discover.locator('.team-strip').evaluateAll(es=>es.map(e=>new URL(e.href).pathname.replace('/en/','')));await discover.close();
 const routes=['home','teams','news','standings','standings?type=constructors','results','calendar','championship','championship?type=constructors','rules','methodology',...teams.flatMap(t=>[t,...['drivers','news','results','upgrades'].map(x=>t+'/'+x)]),...source.data['snapshot.json'].data.drivers.map(d=>'drivers/'+d.Driver.driverId)];
 for(const width of [1440,390]){
  const context=await browser.newContext({viewport:{width,height:width===390?844:900},reducedMotion:'reduce'});await context.addInitScript(()=>localStorage.setItem('pitwall-motion','off'));
  const p=await context.newPage();observeAssets(p,assets);p.on('pageerror',e=>errors.push({url:p.url(),message:e.message}));p.on('console',e=>{if(e.type()==='error')errors.push({url:p.url(),message:e.text()});});
  for(const locale of ['zh','en'])for(const route of routes){
   const url=base+'/'+locale+'/'+route;
   try{const r=await p.goto(url,{waitUntil:'domcontentloaded'});if(r.status()!==200)throw Error('HTTP '+r.status());await p.locator('main.real-page').waitFor({timeout:25000});await assertStyled(p);
    await p.locator('img').evaluateAll(imgs=>imgs.forEach(img=>img.loading='eager'));
    await p.waitForFunction(()=>[...document.images].every(i=>i.complete),{},{timeout:18000});
    const broken=await p.locator('img').evaluateAll(imgs=>imgs.filter(i=>!i.naturalWidth).map(i=>i.src));if(broken.length)throw Error('Broken images: '+broken.join(', '));
    if(await p.locator('.unavailable').count())throw Error('Unavailable data');
    await p.screenshot({path:dir+'/'+locale+'-'+width+'-'+route.replace(/[^a-z0-9]+/gi,'-')+'.png',fullPage:true});
    checks.push({locale,route,width,images:await p.locator('img').count(),passed:true});
   }catch(e){failures.push({locale,route,width,error:e.message});}
   if((checks.length+failures.length)%20===0)console.log(JSON.stringify({checked:checks.length,failed:failures.length,last:url}));
  }
  await context.close();
 }
}finally{await browser.close();await writeFile('docs/validation/production-pages-2026-10-18.json',JSON.stringify({at:new Date().toISOString(),base,checks,failures,assetFailures:assets,pageErrors:errors},null,2));}
console.log(JSON.stringify({passed:checks.length,failed:failures.length,assetFailures:assets.length,pageErrors:errors.length}));
if(failures.length||assets.length||errors.length)process.exitCode=1;
