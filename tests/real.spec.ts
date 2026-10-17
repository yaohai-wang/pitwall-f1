import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {predict,titleWinner} from '../src/lib/live/model';
import type {LiveSnapshot} from '../src/lib/live/types';
import portraits from '../src/config/driver-portraits.json';
async function snapshot(){return JSON.parse(await readFile('data/live/snapshot.json','utf8')) as LiveSnapshot;}
test('every recorded driver has a verified portrait and the original poster layout',async({page})=>{const {data}=await snapshot();expect(Object.keys(portraits).sort()).toEqual(data.drivers.map(d=>d.Driver.driverId).sort());await page.goto('/zh/teams/ferrari/drivers');await expect(page.locator('.driver-grid .driver-card')).toHaveCount(2);for(const img of await page.locator('.driver-portrait').all()){await img.scrollIntoViewIfNeeded();await expect.poll(()=>img.evaluate(e=>(e as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);}await page.goto('/zh/drivers/tsunoda');await expect(page.locator('.driver-portrait')).toHaveAttribute('alt',/2025/);await expect(page.locator('.driver-profile-grid')).toBeVisible();});
test('upgrade evidence, no-update declarations and language filters remain distinct',async({page})=>{await page.goto('/zh/teams/mercedes/upgrades?race=17&part=frontWing');await expect(page.locator('.upgrade-layout')).toBeVisible();await expect(page.locator('.verified-upgrade')).toHaveCount(2);await page.getByRole('link',{name:'切换到英文'}).click();await expect(page).toHaveURL(/\/en\/teams\/mercedes\/upgrades\?race=17&part=frontWing/);await expect(page.locator('.verified-upgrade')).toHaveCount(2);await expect(page.locator('.upgrade-reading')).toContainText('Declared purpose');await page.goto('/zh/teams/ferrari/upgrades?race=17');await expect(page.locator('.upgrade-reading')).toContainText('该站未申报升级');await page.getByLabel('分站',{exact:true}).selectOption('23');await expect(page.locator('.upgrade-reading')).toContainText('资料待核验');await expect(page.locator('.upgrade-reading')).not.toContainText('该站未申报升级');});
test('portrait failure retains a named fallback inside the same poster',async({page})=>{await page.route('**/media.formula1.com/**',r=>r.abort());await page.goto('/zh/teams/ferrari/drivers');await expect(page.getByRole('img',{name:'汉密尔顿 · 照片暂不可用'})).toBeVisible();await expect(page.locator('.driver-grid .driver-card')).toHaveCount(2);});
test('live pages show complete source standings and official team images',async({page,request})=>{const r=await request.get('/api/live');expect(r.status()).toBe(200);const {snapshot:s}=await r.json();expect(s.data.drivers.length).toBe(23);expect(s.data.constructors.length).toBe(11);await page.goto('/zh/home');await expect(page.locator('.team-strip')).toHaveCount(s.data.constructors.length);await expect(page.locator('.demo-label')).toHaveText('2026');await page.goto('/zh/standings');await expect(page.locator('tbody tr')).toHaveCount(s.data.drivers.length);await expect(page.getByRole('link',{name:'汉密尔顿',exact:true})).toBeVisible();await expect(page.locator('main')).not.toContainText('Luca Moretti');await page.goto('/zh/teams/ferrari');await expect(page.locator('.official-car')).toHaveAttribute('src',/2026ferraricarright/);await expect.poll(()=>page.locator('.official-car').evaluate((el)=>{const i=el as HTMLImageElement;return i.complete&&i.naturalWidth>0;})).toBe(true);expect(await page.locator('.official-car').evaluate(el=>getComputedStyle(el).filter)).not.toContain('hue-rotate');await page.goto('/zh/teams/ferrari/drivers');await expect(page.locator('.real-driver-card')).toHaveCount(2);});
test('race filters and language switches preserve the real source scope',async({page})=>{await page.goto('/zh/teams/ferrari/results');await page.getByLabel('分站',{exact:true}).selectOption('1');await expect(page).toHaveURL(/round=1/);await expect(page.locator('.real-race-card')).toHaveCount(1);await expect(page.locator('tbody tr')).toHaveCount(2);await page.getByRole('link',{name:'切换到英文'}).click();await expect(page).toHaveURL(/\/en\/teams\/ferrari\/results\?round=1/);await expect(page.locator('.real-race-card')).toHaveCount(1);await expect(page.locator('select')).toHaveValue('1');expect(await page.locator('select').evaluate(e=>getComputedStyle(e).textAlignLast)).toBe('center');});
test('prediction has full fields, reproducibility, probability mass and safe tie handling',async()=>{const {data,prediction}=await snapshot();expect(prediction.simulations).toBe(50000);const a=predict(data,100,17),b=predict(data,100,17);expect(a.drivers).toEqual(b.drivers);expect(a.constructors).toEqual(b.constructors);expect(a.drivers.length).toBe(data.drivers.length);for(const [rows,unknown] of [[a.drivers,a.unresolvedDrivers],[a.constructors,a.unresolvedConstructors]] as const){expect(rows.reduce((s,r)=>s+r.probability,0)+unknown).toBeCloseTo(100,8);for(const r of rows){expect(r.interval[0]).toBeGreaterThanOrEqual(r.points);expect(r.interval[1]).toBeGreaterThanOrEqual(r.interval[0]);expect(Number.isFinite(r.mean)).toBe(true);}}expect(titleWinner([10,10],[[1,0],[0,5]])).toBe(0);expect(titleWinner([10,10],[[1,2],[1,3]])).toBe(1);expect(titleWinner([10,10],[[1,2],[1,2]])).toBeNull();expect(()=>predict(data,0)).toThrow();});
test('championship is experimental and source-linked, no fabricated historical chart',async({page})=>{await page.goto('/zh/championship?type=constructors');await expect(page.locator('.probability-table tbody tr')).toHaveCount(11);await expect(page.locator('main')).toContainText('实验性');await expect(page.locator('main')).toContainText('历史回测');await expect(page.locator('.workers-insight')).toBeVisible();await expect(page.locator('main')).not.toContainText('illustrative-v1');await page.getByRole('link',{name:'方法、假设与数据来源'}).click();await expect(page.locator('main')).toContainText('赛事数据库');});
test('mobile real pages fit viewport and unknown teams are unavailable',async({page,request})=>{await page.setViewportSize({width:390,height:844});for(const route of ['/zh/home','/zh/teams/ferrari','/zh/teams/ferrari/results?round=1','/zh/championship','/en/standings']){await page.goto(route);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}const invalid=await request.get('/zh/teams/unknown-team');expect(await invalid.text()).toContain('404');});
test('official image outage produces explicit unavailable state, never demo car',async({page})=>{await page.route('**/media.formula1.com/**',route=>route.abort());await page.goto('/zh/teams/ferrari');await expect(page.locator('.official-car-missing')).toBeVisible();await expect(page.locator('img[src="/art/car-side.webp"]')).toHaveCount(0);});
test('cached Workers AI commentary renders bilingual without additional calls or exposed tokens',async({page})=>{const before=await readFile('data/live/ai/budget.json','utf8');await page.goto('/zh/championship');await expect(page.locator('.ai-credit')).toContainText('历史模型解读');await expect(page.locator('.ai-observation small')).toHaveCount(0);await expect(page.locator('.ai-explanation')).not.toHaveAttribute('open','');await page.locator('.ai-explanation summary').click();await expect(page.locator('.ai-explanation')).toContainText('历史预测快照');await expect(page.locator('.ai-explanation code')).toHaveText('@cf/qwen/qwen3-30b-a3b-fp8');await expect(page.locator('.ai-observation')).toHaveCount(1);await page.getByRole('link',{name:'切换到英文'}).click();await expect(page).toHaveURL(/\/en\/championship/);await expect(page.locator('.ai-observation')).toHaveCount(1);await expect(page.locator('.ai-observation')).toContainText('Leading driver');const env=await readFile('.env.local','utf8');const secret=env.match(/^CLOUDFLARE_API_TOKEN=(.+)$/m)?.[1];const html=await page.content();expect(!!secret&&html.includes(secret)).toBe(false);expect(await readFile('data/live/ai/budget.json','utf8')).toBe(before);});
test('all verified locations pulse together and labels preserve filters with reduced motion',async({page})=>{
 await page.goto('/zh/teams/audi/upgrades?race=2&part=frontWing',{waitUntil:'domcontentloaded'});
 await expect.poll(()=>page.locator('.technical-car-photo').evaluate(e=>(e as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
 await expect(page.locator('.upgrade-callout.is-updated')).toHaveCount(2);
 await expect(page.locator('.verified-region')).toHaveCount(2);
 expect(await page.locator('.verified-region .upgrade-region-glow').first().evaluate(e=>getComputedStyle(e).animationName)).toBe('upgrade-breathe');
 await page.getByRole('button',{name:'鼻锥 · 本场已核验升级',exact:true}).click();
 await expect(page).toHaveURL(/race=2&part=frontWing/);
 await expect(page.locator('.verified-upgrade')).toHaveCount(2);
 await page.locator('.part-grid').getByRole('button',{name:/侧箱/}).click();
 await expect(page).toHaveURL(/race=2&part=sidepod/);
 await expect(page.locator('.upgrade-callout.is-updated')).toHaveCount(2);
 await expect(page.locator('.upgrade-callout.is-locator')).toHaveCount(1);
 await page.emulateMedia({reducedMotion:'reduce'});
 expect(await page.locator('.verified-region .upgrade-region-glow').first().evaluate(e=>getComputedStyle(e).animationName)).toBe('none');
 await page.setViewportSize({width:390,height:844});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 for(const b of await page.locator('.upgrade-callout').all()){const box=await b.boundingBox();expect(box!.x).toBeGreaterThanOrEqual(0);expect(box!.x+box!.width).toBeLessThanOrEqual(390);expect(box!.height).toBeGreaterThanOrEqual(44);}
 await page.goto('/zh/teams/mclaren/upgrades?race=2&part=sidepod',{waitUntil:'domcontentloaded'});
 await expect(page.locator('.upgrade-reading')).toContainText('该站未申报升级');
 await expect(page.locator('.verified-region')).toHaveCount(0);
 await expect(page.locator('.upgrade-callout.is-locator')).toHaveCount(1);
});
test('unavailable technical photo removes spatial markers but keeps verified briefing',async({page})=>{
 await page.route('**/media.formula1.com/**',r=>r.abort());
 await page.goto('/en/teams/audi/upgrades?race=2&part=frontWing');
 await expect(page.locator('.technical-photo-unavailable')).toBeVisible();
 await expect(page.locator('.upgrade-callout')).toHaveCount(0);
 await expect(page.locator('.verified-upgrade')).toHaveCount(2);
});
test('race package AI and reviewed detail analyses follow event and language without provider calls',async({page})=>{
 const budget=await readFile('data/live/ai/budget.json','utf8');
 await page.goto('/zh/teams/mclaren/upgrades?race=17&part=cooling');
 await expect(page.locator('.race-upgrade-analysis')).toHaveAttribute('data-round','17');
 await expect(page.locator('.upgrade-effect .effect-summary')).toContainText('给刹车加强散热');
 await expect(page.locator('.upgrade-effect>dl dt')).toHaveText(['开起来有什么不同','可能的代价']);
 await expect(page.locator('.effect-more')).not.toHaveAttribute('open','');
 await page.locator('.effect-more summary').click();
 await expect(page.locator('.effect-more dl dt')).toHaveText(['为什么可能有效','什么情况下更有用','之后看什么来验证']);
 await expect(page.locator('.upgrade-effect .ai-credit time')).toHaveAttribute('datetime',/^2026-/);
 await expect(page.locator('.upgrade-effect')).not.toContainText('世界协调时');
 await page.locator('.race-package-details>summary').click();
 await expect(page.locator('.package-prediction')).toContainText('不等于');
 await page.getByLabel('分站',{exact:true}).selectOption('6');
 await expect(page.locator('.race-upgrade-analysis')).toHaveAttribute('data-round','6');
 await expect(page.locator('.race-upgrade-analysis')).toContainText('大转向角');
 await page.getByRole('link',{name:'切换到英文'}).click();
 await expect(page).toHaveURL(/race=6&part=cooling/);
 await expect(page.locator('.race-upgrade-analysis')).toContainText('steering clearance');
 await page.getByLabel('Race',{exact:true}).selectOption('23');
 await expect(page.locator('.race-upgrade-analysis')).toContainText('review is pending');
 await expect(page.locator('.upgrade-effect')).toHaveCount(0);
 expect(await readFile('data/live/ai/budget.json','utf8')).toBe(budget);
});
test('paddock stories are independent of race classifications and team-filtered',async({page})=>{
 await page.goto('/zh/teams/ferrari/news');
 await expect(page.locator('.paddock-news')).toBeVisible();
 await expect(page.locator('.real-race-card')).toHaveCount(0);
 const news=JSON.parse(await readFile('data/live/news.json','utf8')).articles as {teamIds:string[];title:{zh:string};sourceHash:string;reviewedHash:string;source:{publishedAt:string}}[];const latest=news.filter(a=>a.teamIds.includes('ferrari')&&a.sourceHash===a.reviewedHash&&Date.parse(a.source.publishedAt)<=Date.now()).sort((a,b)=>b.source.publishedAt.localeCompare(a.source.publishedAt))[0];await expect(page.locator('.paddock-news-card h3')).toHaveText(latest.title.zh);
 await expect(page.locator('.paddock-news-card')).toHaveAttribute('href',/www.formula1.com\/en\/latest\/article\//);
 await page.getByRole('link',{name:'查看比赛赛果'}).click();
 await expect(page).toHaveURL('/zh/teams/ferrari/results');
 await expect(page.locator('.real-race-card').first()).toBeVisible();
 await page.goto('/en/news?team=mclaren');
 await expect(page.locator('.paddock-news-card h3')).toContainText('McLaren');
 await expect(page.locator('.paddock-news-card')).toHaveCount(1);
 await expect(page.locator('.real-race-card')).toHaveCount(0);
 await page.goto('/zh/news?team=aston-martin');
 await expect(page.locator('.empty-state')).toContainText('暂未收录匹配的新闻');
});
test('new news, results and upgrade analysis fit narrow screens',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 for(const route of ['/zh/news','/zh/results?round=17','/en/teams/mclaren/upgrades?race=6','/zh/teams/ferrari/news']){await page.goto(route);await expect(page.locator('main')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}
});
test('seven component labels remain separate and reachable on mobile',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/en/teams/aston-martin/upgrades?race=11&part=floor',{waitUntil:'domcontentloaded'});
 await expect(page.locator('.upgrade-callout')).toHaveCount(7);
 await expect.poll(()=>page.locator('.technical-car-photo').evaluate(e=>(e as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
 await expect(page.locator('.upgrade-callout').first()).toBeVisible();
 const boxes=await page.locator('.upgrade-callout').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};}));
 for(let i=0;i<boxes.length;i++){const a=boxes[i];expect(a.x).toBeGreaterThanOrEqual(0);expect(a.x+a.w).toBeLessThanOrEqual(390);expect(a.h).toBeGreaterThanOrEqual(44);for(let j=i+1;j<boxes.length;j++){const b=boxes[j];expect(a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y).toBe(false);}}
});

test('real UI uses one language across names, prose and navigation while preserving filters',async({page})=>{
 for(const locale of ['zh','en'])for(const route of ['teams/ferrari/news','standings?type=drivers','teams/mercedes/upgrades?race=17&part=frontWing','results?round=1']){
  await page.goto(`/${locale}/${route}`);
  await page.locator('main details').evaluateAll(es=>es.forEach(e=>(e as HTMLDetailsElement).open=true));
  let text=(await page.locator('header,main,footer').allInnerTexts()).join('\n');
  // Requested AI labels and exact model/reviewer identifiers are intentionally bilingual.
  for(const identifier of await page.locator('.effect-method code').allInnerTexts())text=text.replaceAll(identifier,'');
  if(locale==='zh')text=text.replace(/(?<![A-Za-z])(?:AI|Luna)(?![A-Za-z])/g,'');
  expect(text).not.toMatch(locale==='zh'?/[A-Za-z]/:/[\u3400-\u9fff]/);
  expect(await page.title()).not.toMatch(locale==='zh'?/[A-Za-z]/:/[\u3400-\u9fff]/);
 }
 await page.goto('/zh/news?team=mclaren&category=team');
 await page.getByRole('link',{name:'切换到英文',exact:true}).click();
 await expect(page).toHaveURL(/\/en\/news\?team=mclaren&category=team/);
 await expect(page.locator('select[name=team]')).toHaveValue('mclaren');
 await expect(page.locator('select[name=category]')).toHaveValue('team');
 await page.getByRole('link',{name:'Switch to Chinese',exact:true}).click();
 await expect(page).toHaveURL(/\/zh\/news\?team=mclaren&category=team/);
});
