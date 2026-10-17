import {chromium} from '@playwright/test';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const phase=process.argv.includes('--before')?'before':'after';
const root='docs/screenshots/ai-ui-simplify-2026-10-17';
const budgetBefore=await readFile('data/live/ai/budget.json');
await mkdir(`${root}/${phase}`,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});
const errors=[],captures=[];
try{
 for(const width of [1440,390])for(const locale of ['zh','en']){
  const zh=locale==='zh';
  const context=await browser.newContext({viewport:{width,height:width===390?844:900},reducedMotion:'reduce'});
  const page=await context.newPage();page.setDefaultNavigationTimeout(120000);
  page.on('pageerror',e=>errors.push(e.message));
  let mode='empty',current;
  await page.route('**/api/assistant/context?*',async route=>{
   const response=await route.fetch();current=await response.json();
   await route.fulfill({response,json:mode==='disconnected'?current:{...current,configured:true,webConfigured:true}});
  });
  // Browser-only rendering fixture: no generation request can reach the server.
  await page.route('**/api/assistant/chat',route=>route.fulfill({json:{
   requestId:'ai-ui-capture-fixture',status:'supported',effectiveScope:'page_only',context:current,
   answer:zh?'本页汇集了梅赛德斯车手资料与积分，可据此比较车手表现。更完整的赛事背景需要查看对应赛果。':'This page brings together Mercedes driver profiles and points for comparison. Refer to the race results for the wider event context.',
   sources:[{id:'capture-source',title:zh?'赛事积分来源':'Standings source',url:'https://api.jolpi.ca/ergast/f1/2026/driverStandings/',text:zh?'界面验收示例，非真实模型回答。':'UI acceptance fixture, not a live model answer.',dataAsOf:current.dataAsOf,version:'capture-fixture'}],
   dataAsOf:current.dataAsOf,warnings:[zh?'界面验收示例 · 非模型回答':'UI fixture · Not a model answer']
  }}));
  const ready=async()=>{await page.evaluate(async()=>{await document.fonts.ready;});};
  const capture=async(id,selector)=>{
   await ready();const file=`${locale}-${width}-${id}.png`;
   if(selector)await page.locator(selector).screenshot({path:`${root}/${phase}/${file}`});
   else await page.screenshot({path:`${root}/${phase}/${file}`});
   captures.push({file,locale,width,fixture:id==='empty'||id==='answer'});console.log(phase,file);
  };
  for(mode of ['empty','answer','disconnected']){
   await page.goto(`http://127.0.0.1:3000/${locale}/teams/mercedes/drivers`,{waitUntil:'load'});
   await ready();
   const response=page.waitForResponse(r=>r.url().includes('/api/assistant/context?'));
   await page.getByRole('button',{name:zh?(phase==='before'?'智能助手':'AI 助手'):'AI assistant',exact:true}).click();
   await response;await page.getByRole('dialog').waitFor();
   if(mode==='answer'){
    await page.getByLabel(zh?'你的问题':'Your question').fill(zh?'总结本页':'Summarize this page');
    await page.getByRole('button',{name:zh?'发送':'Send',exact:true}).click();
    await page.locator('.assistant-answer').waitFor();
   }
   if(mode==='disconnected')await page.getByRole('status').filter({hasText:zh?(phase==='before'?'Luna 尚未接通':'AI 暂未连接'):'not connected'}).waitFor();
   await capture(mode);
   await page.getByRole('button',{name:zh?'关闭助手':'Close assistant'}).click();
  }
  await page.goto(`http://127.0.0.1:3000/${locale}/championship`,{waitUntil:'load'});
  await capture('championship','.workers-insight');
  await page.goto(`http://127.0.0.1:3000/${locale}/teams/mclaren/upgrades?race=17&part=cooling`,{waitUntil:'load'});
  await capture('race-upgrade','.race-upgrade-analysis');
  await capture('upgrade-effect','.upgrade-effect');
  await context.close();
 }
}finally{await browser.close();}
const budgetAfter=await readFile('data/live/ai/budget.json');
const unchanged=budgetBefore.equals(budgetAfter);
await writeFile(`${root}/${phase}/manifest.json`,JSON.stringify({phase,captures,errors,budgetUnchanged:unchanged,budgetSHA256:createHash('sha256').update(budgetAfter).digest('hex'),note:'Empty/answer screenshots use browser transport fixtures. Disconnected screenshots use the actual context response. No live model calls.'},null,2)+'\n');
if(errors.length||!unchanged)throw Error(JSON.stringify({errors,budgetUnchanged:unchanged}));
