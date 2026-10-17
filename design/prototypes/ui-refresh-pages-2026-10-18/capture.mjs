import {chromium} from '@playwright/test';
import {mkdir,writeFile,readFile,unlink} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
import {inflateSync} from 'node:zlib';
const out='docs/screenshots/ui-refresh-pages-prototypes',rawDir='tmp/ui-refresh-pages-video.nosync';
await mkdir(out,{recursive:true});await mkdir(rawDir,{recursive:true});
const ffmpeg=resolve('tmp/pw-video.nosync/ffmpeg-1013/ffmpeg-mac');
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE??'/Users/youkaiou/Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'});
const only=process.env.CAPTURE_ONLY?.split(','),records=only?JSON.parse(await readFile('docs/validation/ui-refresh-pages-prototypes/captures.json','utf8').catch(()=>'[]')):[];
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function markerStart(path){const result=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-i',path,'-vf','crop=2:2:0:0','-pix_fmt','rgb24','-c:v','png','-f','image2','-update','1','pipe:1'],{maxBuffer:32*1024*1024});if(result.status)throw Error(result.stderr.toString());const bytes=result.stdout;let offset=0,frame=0,last=-1;while(offset<bytes.length){offset+=8;const idat=[];while(offset<bytes.length){const size=bytes.readUInt32BE(offset),type=bytes.toString('ascii',offset+4,offset+8);if(type==='IDAT')idat.push(bytes.subarray(offset+8,offset+8+size));offset+=size+12;if(type==='IEND')break;}const rgb=inflateSync(Buffer.concat(idat));if(rgb[1]>220&&rgb[2]<60&&rgb[3]>220)last=frame;frame++;}if(last<0)throw Error('Capture marker missing');return (last+1)/25;}
function inspect(path){const info=spawnSync(ffmpeg,['-hide_banner','-i',path],{encoding:'utf8'}).stderr,m=info.match(/Duration: (\d+):(\d+):([\d.]+)/);if(!m)throw Error(info);return {seconds:+m[1]*3600+ +m[2]*60+ +m[3],stream:info.split('\n').find(x=>x.includes('Video:'))?.trim()};}
const jobs=[...Array.from({length:11},(_,i)=>({id:'P'+i,name:`p${i}-desktop`,width:1440,height:900})),{id:'P3',name:'p3-paper-desktop',width:1440,height:900,query:'&surface=paper'},...['P1','P5'].map(id=>({id,name:id.toLowerCase()+'-mobile',width:390,height:844}))];
for(const job of jobs){if(only&&!only.includes(job.name))continue;
 const context=await browser.newContext({viewport:{width:job.width,height:job.height},isMobile:job.width<700,hasTouch:job.width<700,recordVideo:{dir:rawDir,size:{width:job.width,height:job.height}}}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(`http://127.0.0.1:4186/study.html?p=${job.id}${job.query??''}`,{waitUntil:'networkidle'});await page.waitForFunction(()=>window.__prototype);
 await page.evaluate(async()=>{for(const i of document.images)i.loading='eager';await Promise.allSettled([...document.images].map(i=>i.decode()));});
 if(job.id==='P10'){for(const frame of page.frames().slice(1))await frame.waitForFunction(()=>window.__prototype);}
 await page.waitForTimeout(700);
 await page.screenshot({path:`${out}/${job.name}-top.png`});
 await page.evaluate(()=>{const m=document.createElement('i');m.id='capture-marker';m.style.cssText='position:fixed;left:0;top:0;width:8px;height:8px;background:#ff00ff;z-index:9999';document.body.append(m);});await wait(400);await page.evaluate(()=>document.querySelector('#capture-marker').remove());const started=Date.now();
 const scroll=async(y,duration=650)=>{await page.evaluate(async({y,duration})=>{const start=scrollY,delta=y-start;await new Promise(resolve=>{const begin=performance.now();function tick(now){const t=Math.min(1,(now-begin)/duration),ease=1-(1-t)**3;scrollTo(0,start+delta*ease);if(t<1)requestAnimationFrame(tick);else resolve();}requestAnimationFrame(tick);});},{y,duration});await wait(500);};
 const click=async(selector)=>{await page.locator(selector).first().click();await wait(650);};
 const shot=async(suffix='')=>{await page.screenshot({path:`${out}/${job.name}${suffix}.png`});};
 await wait(800);
 if(job.width===390){
  if(job.id==='P1'){await shot();await scroll(500);await page.locator('.gallery').evaluate(el=>el.scrollTo({left:el.clientWidth*.85,behavior:'smooth'}));await wait(1100);await scroll(1000);await shot('-bento');await wait(1200);await scroll(2000);await wait(1000);await scroll(3100);await wait(1000);await scroll(0,1000);}
  else{await shot();await scroll(430);await wait(1200);await shot('-rows');await scroll(0);await click('[data-key=kind][data-value=constructors]');await wait(1000);await shot('-constructors');await scroll(480);await wait(1100);await scroll(0);await click('[data-key=kind][data-value=drivers]');}
 }else if(job.id==='P0'){
  await page.locator('[data-status]').hover();await wait(1200);await shot('-source');await page.mouse.move(500,400);await click('[data-key=kind][data-value=constructors]');await click('.chip[data-value=ferrari]');await page.locator('.p0-components .glow').hover();await wait(900);await shot();await scroll(600);await wait(1100);await scroll(0);
 }else if(job.id==='P1'){
  await shot();await click('[data-marquee]');await wait(900);await click('[data-marquee]');for(const i of [1,3,5]){await page.locator('.strip').nth(i).hover();await wait(500);}await scroll(820);await shot('-bento');await wait(1400);await scroll(1470);await shot('-news');await wait(1500);await scroll(0,900);
 }else if(job.id==='P2'){
  const box=await page.locator('.team-hero').boundingBox();for(const x of [.2,.7,.4,.85]){await page.mouse.move(box.x+box.width*x,box.y+100+70*x,{steps:25});await wait(300);}await scroll(290);await shot();await wait(900);await scroll(880);await shot('-drivers');await wait(1400);await scroll(1480);await wait(1400);await scroll(0,900);
 }else if(job.id==='P3'){
  await scroll(265);await shot();await click('.summary-card summary');await wait(900);await shot('-expanded');await click('.summary-card summary');await click('.part-button[data-value=suspension]');await shot('-suspension');await click('.part-button[data-value=cooling]');await click('.part-button[data-value=floor]');await scroll(650);await wait(1200);await scroll(0,800);
 }else if(job.id==='P4'){
  await shot();await scroll(420);await page.locator('#news-search').fill('法拉利');await wait(1200);await shot('-search');await page.locator('#news-search').fill('');await click('.chip[data-value=mercedes]');await wait(900);await click('.chip[data-value=all]');await click('[data-key=category][data-value=lineup]');await shot('-filter');await click('[data-key=category][data-value=all]');await scroll(950);await wait(1300);await scroll(0,850);
 }else if(job.id==='P5'){
  await shot();await click('[data-key=kind][data-value=constructors]');await shot('-constructors');await wait(900);await click('[data-key=kind][data-value=drivers]');await scroll(500);await page.locator('.rank-row').nth(5).hover();await shot('-rows');await wait(1300);await scroll(1000);await wait(1000);await scroll(0,900);
 }else if(job.id==='P6'){
  await click('[data-key=round][data-value="16"]');await click('[data-key=round][data-value="17"]');await scroll(300);await shot();await wait(1100);await scroll(700);await shot('-rows');await wait(1000);await scroll(260);await click('[data-key=view][data-value=team]');await shot('-team');await wait(1100);await click('[data-key=view][data-value=race]');await scroll(0,800);
 }else if(job.id==='P7'){
  await scroll(500);await shot();await wait(1200);await page.locator('select[data-key=limit]').selectOption('all');await wait(800);await scroll(1350);await wait(1000);await page.locator('select[data-key=limit]').selectOption('10');await scroll(1120);await shot('-backtest');await wait(1100);await scroll(0);await click('[data-key=kind][data-value=constructors]');await shot('-constructors');await wait(1000);await click('[data-key=kind][data-value=drivers]');
 }else if(job.id==='P8'){
  await shot();await click('[data-key=category][data-value=sprint]');await wait(1000);await click('[data-key=category][data-value=shortened]');await shot('-matrix');await wait(1200);await click('[data-key=category][data-value=tiebreak]');await shot('-tiebreak');await wait(1200);await click('[data-key=category][data-value=grandPrix]');
 }else if(job.id==='P9'){
  await click('.answer summary');await shot();await wait(900);await click('[data-key=scope][data-value=site]');await click('[data-key=scope][data-value=web]');await shot('-web');await wait(1400);await click('[data-key=scope][data-value=page]');await page.locator('#assistant-input').fill('为什么 100% 还没锁定冠军？');await wait(700);await page.locator('.composer button').click();await wait(1000);await click('.cite');await shot('-answer');await wait(1500);
 }else if(job.id==='P10'){
  await scroll(280);await shot();await wait(1200);const frames=page.frames().slice(1);await frames[0].evaluate(()=>scrollTo({top:520,behavior:'smooth'}));await frames[1].evaluate(()=>scrollTo({top:430,behavior:'smooth'}));await wait(1700);await shot('-scrolled');await frames[0].locator('.gallery').evaluate(el=>el.scrollTo({left:320,behavior:'smooth'}));await wait(1200);await frames[0].evaluate(()=>scrollTo({top:1000,behavior:'smooth'}));await wait(1400);await frames[1].evaluate(()=>scrollTo({top:0,behavior:'smooth'}));await frames[1].locator('[data-key=kind][data-value=constructors]').click();await wait(1400);
 }
 await wait(500);const activeSeconds=(Date.now()-started)/1000;
 const details=await page.evaluate(()=>({sourceId:window.__prototype.sourceId,overflow:document.documentElement.scrollWidth>innerWidth,images:window.__prototype.images()}));
 // Full-page evidence is captured in the final default variant, apart from P9's open panel.
 if(job.id!=='P9'){await page.evaluate(()=>scrollTo(0,0));await wait(200);}
 await page.screenshot({path:`${out}/${job.name}-full.png`,fullPage:true});
 const video=page.video();await page.close();const raw=await video.path();await context.close();const start=markerStart(raw),file=`${out}/${job.name}.webm`;
 const encode=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-y','-ss',String(start),'-i',raw,'-t',String(activeSeconds),'-c:v','libvpx-vp9','-b:v','0','-crf','30','-deadline','realtime','-cpu-used','6','-pix_fmt','yuv420p',file],{encoding:'utf8'});if(encode.status)throw Error(encode.stderr);await unlink(raw);
 const record={...job,...inspect(file),trimmedLeadInSeconds:start,errors,...details};const old=records.findIndex(x=>x.name===job.name);if(old>=0)records[old]=record;else records.push(record);await writeFile('docs/validation/ui-refresh-pages-prototypes/captures.json',JSON.stringify(records,null,2)+'\n');console.log('RECORDED',job.name,record.seconds+'s',record.stream);
}
const overview=await browser.newPage({viewport:{width:1440,height:900}});await overview.goto('http://127.0.0.1:4186/index.html',{waitUntil:'networkidle'});await overview.screenshot({path:`out/overview.png`.replace('out/',out+'/'),fullPage:true});await browser.close();
if(records.some(r=>r.errors.length||r.overflow||r.images.some(i=>i.failed)))throw Error('Capture verification failed');
