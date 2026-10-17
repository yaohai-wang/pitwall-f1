import {chromium} from '@playwright/test';
import {mkdir,writeFile,unlink,readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
import {inflateSync} from 'node:zlib';
const out='docs/screenshots/ui-refresh-prototypes',rawDir='tmp/ui-refresh-video.nosync';
await mkdir(out,{recursive:true});await mkdir(rawDir,{recursive:true});
const ffmpeg=resolve('tmp/pw-video.nosync/ffmpeg-1013/ffmpeg-mac');
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});
const only=process.env.CAPTURE_ONLY?.split(',');
const evidence=only?JSON.parse(await readFile('docs/validation/ui-refresh-prototypes/captures.json','utf8')):[];
const wait=ms=>new Promise(r=>setTimeout(r,ms));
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
for(const [width,height]of[[1440,900],[390,844]]){
 const context=await browser.newContext({viewport:{width,height},isMobile:width<700,hasTouch:width<700,recordVideo:{dir:rawDir,size:{width,height}}});
 const ids=width<700?['A1','A2','A3']:['A1','A2','A3','B1','B2','B3','B4','B5-lights','B5-bar','B6','cursor-off','cursor-on'];
 for(const id of ids){
  if(only&&!only.includes(id))continue;
  const cursor=id.startsWith('cursor'),demo=cursor?'A1':id,name=`${id.toLowerCase()}-${width<700?'mobile':'desktop'}`;
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(`http://127.0.0.1:4173/demo.html?demo=${demo}${cursor?'&fluid='+id.slice(7):''}`);
  await page.waitForFunction(()=>window.__prototype,{timeout:30000});
  if(demo.startsWith('A'))await page.locator('.intro[data-state=finished]').waitFor({timeout:30000});
  else await wait(1200);
  if(width>700)await page.evaluate(()=>{const p=document.createElement('i');p.id='capture-pointer';p.style.cssText='position:fixed;left:-50px;top:-50px;width:9px;height:9px;border:1px solid #e7f1ffb0;border-radius:50%;pointer-events:none;z-index:100;box-shadow:0 0 0 2px #0003;';document.body.append(p);document.addEventListener('pointermove',e=>{p.style.left=e.clientX-4+'px';p.style.top=e.clientY-4+'px';});});
  await page.evaluate(()=>{const mark=document.createElement('i');mark.id='capture-start-marker';mark.style.cssText='position:fixed;top:0;left:0;width:8px;height:8px;background:#ff00ff;z-index:9999;';document.body.append(mark);});await wait(350);
  const start=Date.now();
  await page.evaluate(cursor=>{document.querySelector('#capture-start-marker').remove();if(!cursor)document.querySelector('.replay').click();},cursor);
  if(demo.startsWith('A')){
   await page.locator('.intro[data-state=finished]').waitFor({timeout:30000});
   if(cursor){await page.evaluate(()=>new Promise(resolve=>{const begin=performance.now(),host=document.querySelector('.intro');function tick(now){const progress=Math.min(1,(now-begin)/3500),a=progress*Math.PI*2;host.dispatchEvent(new PointerEvent('pointermove',{clientX:720+410*Math.cos(a),clientY:320+130*Math.sin(a),pointerType:'mouse',bubbles:true}));if(progress<1)requestAnimationFrame(tick);else resolve();}requestAnimationFrame(tick);}));await wait(120);}
   else if(width>700){await page.locator('.moving-button').hover();await wait(650);}
   else await wait(500);
  }else if(id==='B1'){
   for(const index of[3,5,2,3]){await page.locator('.team-strip').nth(index).hover();await wait(650);}
  }else if(id==='B2'){
   for(const index of[0,1,0]){const r=await page.locator('.driver-card').nth(index).boundingBox();await page.mouse.move(r.x+r.width*.18,r.y+80,{steps:15});await wait(250);await page.mouse.move(r.x+r.width*.84,r.y+190,{steps:25});await wait(500);}
  }else if(id==='B3'){
   await wait(600);await page.mouse.wheel(0,400);await wait(800);await page.locator('[data-section=teams]').click();await wait(900);await page.locator('[data-section=upgrades]').click();await wait(1200);
  }else if(id==='B4'){
   for(const index of[0,1,2,3,0]){await page.locator('.dock-item').nth(index).hover();await wait(550);}await page.mouse.down();await wait(100);await page.mouse.up();await wait(250);
  }else if(id.startsWith('B5'))await wait(4600);
  else if(id==='B6')await wait(2600);
  if(id==='B5-bar')await page.locator('.thin-loader i').evaluate(el=>{for(const a of el.getAnimations()){a.pause();a.currentTime=500;}});
  await page.screenshot({path:`${out}/${name}.png`});
  const details=await page.evaluate(()=>({id:window.__prototype.id,source:window.__prototype.source,images:window.__prototype.images(),overflow:document.documentElement.scrollWidth>innerWidth,cursor:document.querySelector('#fluid-toggle')?.getAttribute('aria-checked')}));
  await wait(350);const activeSeconds=(Date.now()-start)/1000;
  const video=page.video();await page.close();const raw=await video.path();
  // Trim only the asset-loading/preparation lead-in. Motion itself is recorded live.
  const clipStart=recordingStart(raw),file=`${out}/${name}.webm`;
  const encode=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-y','-ss',String(clipStart),'-i',raw,'-t',String(activeSeconds+.12),'-c:v','libvpx-vp9','-b:v','0','-crf','30','-deadline','realtime','-cpu-used','6','-pix_fmt','yuv420p',file],{encoding:'utf8'});
  if(encode.status!==0)throw Error(encode.stderr);await unlink(raw);
  const result={name,width,height,...inspectVideo(file),trimmedLeadInSeconds:clipStart,errors,...details};const existing=evidence.findIndex(x=>x.name===name);if(existing>=0)evidence[existing]=result;else evidence.push(result);console.log('RECORDED',name,result.seconds+'s');
 }
 await context.close();
}
const overview=await browser.newPage({viewport:{width:1440,height:900}});await overview.goto('http://127.0.0.1:4173/');await overview.locator('.study').last().waitFor();await overview.screenshot({path:`${out}/overview.png`,fullPage:true});await browser.close();
await writeFile('docs/validation/ui-refresh-prototypes/captures.json',JSON.stringify(evidence,null,2)+'\n');
if(evidence.some(x=>x.errors.length||x.overflow||x.images.some(i=>!i.loaded)))throw Error('Capture validation failed; inspect captures.json');
