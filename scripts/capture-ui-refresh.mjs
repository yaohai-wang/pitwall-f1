import {chromium} from '@playwright/test';
import {mkdir,writeFile,unlink,readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
import {inflateSync} from 'node:zlib';
const out='docs/screenshots/ui-refresh-integrated',rawDir='tmp/ui-refresh-integrated.nosync';
await mkdir(out,{recursive:true});await mkdir(rawDir,{recursive:true});
const ffmpeg=resolve('tmp/pw-video.nosync/ffmpeg-1013/ffmpeg-mac');
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});
const wait=ms=>new Promise(r=>setTimeout(r,ms)),only=process.env.CAPTURE_ONLY?.split(',');
const evidence=only?JSON.parse(await readFile('docs/validation/ui-refresh-integrated/captures.json','utf8')):[];
function inspectVideo(path){const result=spawnSync(ffmpeg,['-hide_banner','-i',path],{encoding:'utf8'});const log=result.stderr,match=log.match(/Duration: (\d+):(\d+):([\d.]+)/);if(!match)throw Error(log);return {seconds:Number(match[1])*3600+Number(match[2])*60+Number(match[3]),stream:log.split('\n').find(x=>x.includes('Video:'))?.trim()};}
function recordingStart(path){
 // Locate a capture-only magenta marker in decoded 2×2 corner frames. This avoids
 // estimating the video timeline from wall-clock time and losing the first motion.
 const decoded=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-i',path,'-vf','crop=2:2:0:0','-pix_fmt','rgb24','-c:v','png','-f','image2','-update','1','pipe:1'],{maxBuffer:32*1024*1024});
 if(decoded.status!==0)throw Error(decoded.stderr.toString());
 const bytes=decoded.stdout;let offset=0,frame=0,lastMarker=-1;
 while(offset<bytes.length){offset+=8;const idat=[];while(offset<bytes.length){const length=bytes.readUInt32BE(offset),type=bytes.toString('ascii',offset+4,offset+8);if(type==='IDAT')idat.push(bytes.subarray(offset+8,offset+8+length));offset+=length+12;if(type==='IEND')break;}const rgb=inflateSync(Buffer.concat(idat));if(rgb[1]>220&&rgb[2]<60&&rgb[3]>220)lastMarker=frame;frame++;}
 if(lastMarker<0)throw Error('Capture marker missing; refusing approximate trim');
 return (lastMarker+1)/25;
}
for(const id of ['a3-desktop','a3-mobile','b1-gallery','b2-posters','b3-navigation','b4-entrances','b5-loading-ui-fixture','b6-titles']){
 if(only&&!only.includes(id))continue;
 const mobile=id.endsWith('mobile'),width=mobile?390:1440,height=mobile?844:900;
 const context=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,recordVideo:{dir:rawDir,size:{width,height}}});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 let release=()=>{};
 if(id.startsWith('b5')){
  await page.route('**/api/assistant/context?*',async route=>{const response=await route.fetch(),json=await response.json();await route.fulfill({response,json:{...json,configured:true}});});
  const held=new Promise(resolve=>{release=resolve;});await page.route('**/api/assistant/chat',async route=>{await held;await route.abort();});
 }
 const path=id.startsWith('a3')?'/zh?static=1':id.startsWith('b2')||id.startsWith('b5')?'/zh/teams/red-bull/drivers':'/zh/home';
 if(id.startsWith('a3')){await page.goto('http://127.0.0.1:3000/zh/home');const car=JSON.parse(await readFile('src/config/official-assets.json','utf8'))['red-bull'].carUrl,portrait=JSON.parse(await readFile('src/config/driver-portraits.json','utf8')).max_verstappen.imageUrl;await page.evaluate(async urls=>{await Promise.all(urls.map(async src=>{const image=new Image();image.src=src;await image.decode();}));},[car,portrait]);}
 await page.goto('http://127.0.0.1:3000'+path);await wait(1000);
 if(id.startsWith('a3'))await page.locator('.real-intro[data-state=ready]').waitFor();
 if(id.startsWith('b2')){await page.evaluate(()=>window.scrollTo(0,document.querySelector('.driver-card').getBoundingClientRect().top+scrollY-170));await wait(400);}
 if(id.startsWith('b4')){await page.locator('.action-dock').scrollIntoViewIfNeeded();await wait(400);}
 if(id.startsWith('b5')){await page.getByRole('button',{name:'智能助手',exact:true}).click();await page.getByLabel('你的问题').fill('比较本页展示的积分。');await page.getByRole('button',{name:'发送',exact:true}).waitFor();await wait(500);}
 await page.evaluate(()=>{const mark=document.createElement('i');mark.id='capture-start-marker';mark.style.cssText='position:fixed;top:0;left:0;width:8px;height:8px;background:#ff00ff;z-index:9999;';(document.querySelector('dialog[open]')??document.body).append(mark);});await wait(350);
 const start=Date.now();
 if(id.startsWith('a3')){
  // Leave the marker until document navigation so decoded frames locate the real start.
  await page.goto('http://127.0.0.1:3000/zh?replay=1');await page.locator('.real-intro[data-state=ready]').waitFor();
  if(!mobile)await page.locator('.real-enter').hover();await wait(1200);
 }else{
  await page.evaluate(()=>document.querySelector('#capture-start-marker').remove());
  if(id.startsWith('b1')){for(const index of [3,5,2,3]){const el=page.locator('.team-strip').nth(index);await el.hover();const box=await el.boundingBox();await page.mouse.move(box.x+box.width*.75,box.y+210,{steps:14});await wait(600);}}
  if(id.startsWith('b2')){for(const index of [0,1,0]){const box=await page.locator('.driver-card').nth(index).boundingBox();await page.mouse.move(box.x+box.width*.22,box.y+90,{steps:14});await wait(350);await page.mouse.move(box.x+box.width*.8,box.y+180,{steps:18});await wait(600);}}
  if(id.startsWith('b3')){await page.mouse.wheel(0,450);await wait(900);await page.locator('.main-nav a[href="/zh/standings?type=drivers"]').click();await wait(800);await page.locator('.main-nav a[href="/zh/teams/ferrari/upgrades"]').click();await wait(1500);}
  if(id.startsWith('b4')){for(const index of [0,1,2,3,0]){await page.locator('.action-dock>a').nth(index).hover();await wait(600);}}
  if(id.startsWith('b5')){await page.getByRole('button',{name:'发送',exact:true}).click();await page.locator('.assistant-state .race-lights').waitFor();await wait(3600);}
  if(id.startsWith('b6')){await page.locator('.main-nav a[href="/zh/teams/ferrari/upgrades"]').click();await wait(1900);}
 }
 await page.screenshot({path:`${out}/${id}.png`});
 const state=await page.evaluate(()=>({url:location.href,overflow:document.documentElement.scrollWidth>innerWidth,brokenVisibleImages:[...document.images].filter(i=>{const r=i.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight&&r.width>0&&!i.naturalWidth;}).map(i=>i.src),intro:document.querySelector('.real-intro')?.getAttribute('data-state'),cursor:document.querySelector('.real-intro')?.getAttribute('data-cursor'),fiveLights:document.querySelectorAll('.assistant-state .race-lights i').length}));
 await wait(350);const activeSeconds=(Date.now()-start)/1000;release();await page.unrouteAll({behavior:'wait'});const video=page.video();await page.close();const raw=await video.path(),clipStart=recordingStart(raw),file=`${out}/${id}.webm`;
 const encode=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-y','-ss',String(clipStart),'-i',raw,'-t',String(activeSeconds+.12),'-c:v','libvpx-vp9','-b:v','0','-crf','30','-deadline','realtime','-cpu-used','6','-pix_fmt','yuv420p',file],{encoding:'utf8'});if(encode.status!==0)throw Error(encode.stderr);await unlink(raw);await context.close();
 const result={id,width,height,...inspectVideo(file),trimmedLeadInSeconds:clipStart,errors,...state,transportFixture:id.startsWith('b5')};const existing=evidence.findIndex(item=>item.id===id);if(existing>=0)evidence[existing]=result;else evidence.push(result);console.log('RECORDED',id,result.seconds+'s');await writeFile('docs/validation/ui-refresh-integrated/captures.json',JSON.stringify(evidence,null,2)+'\n');
 if(errors.length||state.overflow||state.brokenVisibleImages.length)throw Error(JSON.stringify(result));
}
await writeFile('docs/validation/ui-refresh-integrated/captures.json',JSON.stringify(evidence,null,2)+'\n');await browser.close();
