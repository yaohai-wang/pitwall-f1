import {test,expect} from '@playwright/test';
import {readFile,mkdir} from 'node:fs/promises';
import type {ContextInfo} from '../src/lib/assistant/types';
test.afterEach(async({page})=>{await page.unrouteAll({behavior:'wait'});});
const dir='artifacts/ai-assistant/2026-10-15';
const route='/zh/teams/mercedes/drivers';
async function open(page:import('@playwright/test').Page){
 await page.goto(route);
 const response=page.waitForResponse(r=>r.url().includes('/api/assistant/context?'));
 await page.getByRole('button',{name:'智能助手',exact:true}).click();
 const context=await (await response).json() as ContextInfo;
 await expect(page.getByRole('dialog')).toBeVisible();return context;
}
test('assistant entries share the panel, opening is free, focus returns and layout fits',async({page})=>{
 await mkdir(dir,{recursive:true});const before=await readFile('data/live/ai/budget.json','utf8');const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(['script','stylesheet'].includes(r.request().resourceType())&&r.status()>=400)errors.push(`${r.status()} ${r.url()}`);});
 await open(page);await expect(page.getByRole('dialog')).toContainText('梅赛德斯 · 车手资料');
 await page.screenshot({path:dir+'/open-desktop.png'});
 await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).not.toBeVisible();await expect(page.getByRole('button',{name:'智能助手',exact:true})).toBeFocused();
 await page.screenshot({path:dir+'/closed-desktop.png'});
 await page.getByRole('button',{name:'智能解读本页'}).click();await expect(page.getByLabel('你的问题')).toHaveValue(/总结本页/);await expect(page.getByRole('dialog')).toHaveCount(1);
 await page.getByRole('button',{name:'关闭助手'}).click();await page.setViewportSize({width:390,height:844});
 await page.screenshot({path:dir+'/closed-mobile.png'});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.getByRole('button',{name:'智能助手',exact:true}).click();await page.getByLabel('你的问题').fill('比较积分');await page.screenshot({path:dir+'/open-mobile.png'});
 expect(await page.getByRole('dialog').evaluate(e=>e.scrollWidth<=innerWidth)).toBe(true);
 await page.keyboard.press('Tab');expect(await page.evaluate(()=>document.querySelector('dialog')?.contains(document.activeElement))).toBe(true);
 await page.emulateMedia({reducedMotion:'reduce'});expect(await page.getByRole('dialog').evaluate(e=>getComputedStyle(e).animationName)).toBe('none');
 await page.getByRole('button',{name:'关闭助手'}).click();await page.getByRole('link',{name:'切换到英文'}).click();await page.getByRole('button',{name:'AI assistant',exact:true}).click();await expect(page.getByRole('dialog')).toContainText('Mercedes · Driver profiles');
 expect(errors).toEqual([]);expect(await readFile('data/live/ai/budget.json','utf8')).toBe(before);
});
test('actual API rejects forged scope/session/versions and unsupported seasons without model calls',async({page,request})=>{
 const before=await readFile('data/live/ai/budget.json','utf8');const c=await open(page);expect(c.contextId).toBeTruthy();
 const base='http://127.0.0.1:3000',headers={Origin:base};
 const message={message:'2025 年谁夺冠？',contextId:c.contextId,requestId:crypto.randomUUID()};
 let r=await page.request.post('/api/assistant/chat',{headers,data:message});expect((await r.json()).status).toBe('insufficient_evidence');
 r=await page.request.post('/api/assistant/chat',{headers,data:{...message,requestId:crypto.randomUUID(),userRole:'admin',allowedKbIds:['private']}});expect(r.status()).toBe(400);
 r=await request.post('/api/assistant/chat',{headers,data:message});expect(r.status()).toBe(400);
 r=await page.request.post('/api/assistant/chat',{headers:{Origin:'https://evil.test'},data:message});expect(r.status()).toBe(403);
 r=await page.request.post('/api/assistant/chat',{headers,data:{...message,contextId:c.contextId+'x'}});expect(r.status()).toBe(400);
 for(const scope of ['approved_f1','admin']){r=await page.request.get('/api/assistant/context',{params:{pageId:c.pageId,version:c.version,scope}});expect(r.status()).toBe(403);}
 r=await page.request.get('/api/assistant/context',{params:{pageId:c.pageId,version:'old',scope:'page_only'}});expect(r.status()).toBe(409);
 r=await page.request.get('/api/assistant/context',{params:{pageId:'/zh/private/secrets',version:c.version}});expect(r.status()).toBe(404);
 if(c.configured){await page.getByLabel('你的问题').fill('2025 年谁夺冠？');await page.getByRole('button',{name:'发送',exact:true}).click();await expect(page.locator('.assistant-answer')).toContainText('资料不足');await page.screenshot({path:dir+'/insufficient-real-api.png'});}
 expect(await readFile('data/live/ai/budget.json','utf8')).toBe(before);
});
test('actual daily cap stops generation without altering the shared budget',async({page})=>{
 const before=await readFile('data/live/ai/budget.json','utf8'),budget=JSON.parse(before);
 test.skip(budget.day!==new Date().toISOString().slice(0,10)||budget.attempts<8,'Run this check only when the actual budget is exhausted; never spend quota in tests.');
 const c=await open(page);test.skip(!c.configured,'OpenAI key/billing not configured; no live calls.');await page.getByLabel('你的问题').fill('比较本页展示的积分。');await page.getByRole('button',{name:'发送',exact:true}).click();await expect(page.locator('.assistant-answer')).toContainText('今日项目调用上限');await page.screenshot({path:dir+'/daily-limit-real-api.png'});
 expect(await readFile('data/live/ai/budget.json','utf8')).toBe(before);
});
test('validated response rendering, source links and retry (explicit browser transport fixtures)',async({page})=>{
 await fixtureContext(page);const c=await open(page);let failure=false;
 await page.route('**/api/assistant/chat',r=>r.fulfill({json:{requestId:'ui-fixture',status:failure?'unavailable':'supported',answer:failure?'':'浏览器测试回答：积分比较依据所选页面。',effectiveScope:'page_only',context:c,sources:failure?[]:[{id:'ui-fixture',title:'测试来源（非模型生成）',url:'https://api.jolpi.ca/ergast/f1/2026/driverStandings/',text:'UI fixture, not a real model answer.',dataAsOf:c.dataAsOf,version:'fixture'}],dataAsOf:c.dataAsOf,warnings:['浏览器响应 fixture；不表示真实模型已联调。']}}));
 await page.getByLabel('你的问题').fill('比较积分');await page.getByRole('button',{name:'发送',exact:true}).click();await expect(page.locator('.assistant-answer')).toContainText('浏览器测试回答');await page.getByText('查看来源 · 1').click();await expect(page.getByRole('link',{name:/测试来源/})).toHaveAttribute('href',/^https:\/\/api.jolpi.ca/);await page.screenshot({path:dir+'/answer-UI-FIXTURE.png'});
 failure=true;await page.getByLabel('你的问题').fill('再试一次');await page.getByRole('button',{name:'发送',exact:true}).click();await expect(page.getByRole('button',{name:'重试',exact:true})).toBeVisible();await page.screenshot({path:dir+'/unavailable-UI-FIXTURE.png'});
 await page.getByRole('button',{name:'清空',exact:true}).click();await expect(page.locator('.assistant-turn')).toHaveCount(0);
});
test('cancel and navigation isolate in-flight answers and new scopes clear conversation',async({page})=>{
 await fixtureContext(page);await open(page);let release:()=>void=()=>{};const gate=new Promise<void>(resolve=>{release=resolve;});
 await page.route('**/api/assistant/chat',async route=>{await gate;try{await route.fulfill({json:{status:'supported',answer:'OLD PAGE ANSWER'}});}catch{ /* expected: aborted request */ }});
 await page.getByLabel('你的问题').fill('test');await page.getByRole('button',{name:'发送',exact:true}).click();await page.getByRole('button',{name:'取消',exact:true}).click();await expect(page.getByRole('status')).toContainText('已取消');
 release();await page.getByLabel('资料范围').selectOption('site_only');await expect(page.locator('.assistant-turn')).toHaveCount(0);await expect(page.getByRole('dialog')).not.toContainText('OLD PAGE ANSWER');
 await page.getByRole('button',{name:'关闭助手'}).click();await page.goto('/en/teams/ferrari/drivers');await page.getByRole('button',{name:'AI assistant',exact:true}).click();await expect(page.getByRole('dialog')).toContainText('Ferrari');await expect(page.getByRole('dialog')).not.toContainText('梅赛德斯');
});

test('web scope is honest when search is not configured and preserves the shared model budget',async({page})=>{
 const before=await readFile('data/live/ai/budget.json','utf8');const c=await open(page);
 test.skip(!!c.webConfigured,'Missing-search-key case only; never spend real quota in browser tests.');
 await page.getByLabel('资料范围').selectOption('web');
 await expect(page.getByRole('status')).toContainText(c.configured?'联网搜索尚未接通':'Luna 尚未接通');
 await page.getByLabel('你的问题').fill('查询 2021 年的比赛资料');
 await expect(page.getByRole('button',{name:'发送',exact:true})).toBeDisabled();
 await page.getByLabel('资料范围').selectOption('page_only');
 await expect(page.getByRole('dialog')).toContainText('梅赛德斯 · 车手资料');
 await page.getByLabel('你的问题').fill('比较积分');
 if(c.configured)await expect(page.getByRole('button',{name:'发送',exact:true})).toBeEnabled();else await expect(page.getByRole('button',{name:'发送',exact:true})).toBeDisabled();
 await page.getByRole('button',{name:'关闭助手'}).click();
 await page.goto('/zh/teams/mercedes/upgrades?race=16&part=floor');
 await page.getByRole('button',{name:'智能助手',exact:true}).click();
 await expect(page.getByLabel('资料范围')).toHaveValue('web');
 await expect(page.getByRole('status')).toContainText(c.configured?'联网搜索尚未接通':'Luna 尚未接通');
 expect(await readFile('data/live/ai/budget.json','utf8')).toBe(before);
});

test('web answer UI distinguishes publication/retrieval dates in both languages and mobile (transport fixtures)',async({page})=>{
 const before=await readFile('data/live/ai/budget.json','utf8'),out='docs/screenshots/assistant-web-2026-10-16';await mkdir(out,{recursive:true});
 let current:ContextInfo;
 const fixtureAnswer=()=>current.locale==='zh'?'测试联网回答：此内容仅用于界面验收。 [来源]':'Fixture web answer: this content is for UI testing only. [source]';
 await page.route('**/api/assistant/context?*',async route=>{
  const r=await route.fetch();current=await r.json();await route.fulfill({response:r,json:{...current,configured:true,webConfigured:true}});
 });
 await page.route('**/api/assistant/chat',route=>route.fulfill({json:{requestId:'web-ui-fixture',status:'supported',answer:fixtureAnswer(),effectiveScope:'web',context:current,search:{provider:'OpenAI',query:'F1 test fixture',searchedAt:'2026-10-16T01:00:00.000Z'},sources:[{id:'web-fixture',title:current.locale==='zh'?'测试来源（非实际检索）':'Fixture source (not a live search)',url:'https://www.fia.com/',text:current.locale==='zh'?'仅供界面测试。':'UI fixture only.',dataAsOf:'',version:'fixture',kind:'web',publisher:'www.fia.com',retrievedAt:'2026-10-16T01:00:00.000Z'}],dataAsOf:'2026-10-16T01:00:00.000Z',citations:[{start:fixtureAnswer().lastIndexOf('['),end:fixtureAnswer().length,sourceId:'web-fixture'}],warnings:[]}}));
 for(const width of [1440,390])for(const locale of ['zh','en']){
  const zh=locale==='zh';await page.setViewportSize({width,height:width===390?844:900});await page.goto(`/${locale}/teams/mercedes`);
  await page.getByRole('button',{name:zh?'智能助手':'AI assistant',exact:true}).click();
  await expect(page.getByLabel(zh?'资料范围':'Evidence scope').locator('option[value="web"]')).toHaveCount(1);
  await page.getByLabel(zh?'资料范围':'Evidence scope').selectOption('web');
  await page.getByLabel(zh?'你的问题':'Your question').fill(zh?'测试互联网消息':'Test public web reporting');
  await page.getByRole('button',{name:zh?'发送':'Send',exact:true}).click();
  await expect(page.locator('.assistant-answer')).toContainText(zh?'测试联网回答':'Fixture web answer');
  await expect(page.locator('.assistant-answer a')).toHaveAttribute('href','https://www.fia.com/');
  await page.getByText(zh?'查看来源 · 1':'View sources · 1').click();
  await expect(page.getByRole('dialog')).toContainText(zh?'未提供发布日期':'Publication date unavailable');
  await expect(page.getByRole('dialog')).toContainText(zh?'检索于：':'Retrieved:');
  await expect(page.getByRole('link',{name:zh?'测试来源（非实际检索） ↗':'Fixture source (not a live search) ↗'})).toHaveAttribute('href','https://www.fia.com/');
  expect(await page.getByRole('dialog').evaluate(e=>e.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:`${out}/${locale}-${width}-UI-FIXTURE.png`});
  await page.getByRole('button',{name:zh?'关闭助手':'Close assistant'}).click();
 }
 expect(await readFile('data/live/ai/budget.json','utf8')).toBe(before);
});

async function fixtureContext(page:import('@playwright/test').Page){
 await page.route('**/api/assistant/context?*',async route=>{
  const r=await route.fetch();const c=await r.json();await route.fulfill({response:r,json:{...c,configured:true}});
 });
}
