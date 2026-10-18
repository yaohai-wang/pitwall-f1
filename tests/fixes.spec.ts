import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {getLatestWinner} from '../src/lib/live/winner';
import type {LiveData} from '../src/lib/live/types';
const load=async()=>JSON.parse(await readFile('data/live/snapshot.json','utf8')).data as LiveData;
test('latest GP winner uses event team, ignores sprint and current membership',async()=>{const data=await load();const expected=[...data.races].sort((a,b)=>+b.round-+a.round)[0];const w=getLatestWinner(data)!;expect(w.raceId).toBe(`${data.season}-${expected.round}`);expect(w.resultStatus).toBe('confirmed');expect(w.sourceUrl).toBe(expected.url);const changed=structuredClone(data);const r=changed.races.find(r=>r.round===expected.round)!.Results!.find(x=>x.position==='1')!;r.Constructor.constructorId='aston_martin';expect(getLatestWinner(changed)?.teamId).toBe('aston-martin');expect(getLatestWinner({...data,races:[],sprints:data.races})).toBeNull();expect(getLatestWinner({...data,races:data.races.map(r=>({...r,Results:[]}))})).toBeNull();expect(getLatestWinner({...data,races:[...data.races].reverse()})).toEqual(w);});
test('real intro skip, one session, replay and car entry',async({page})=>{await page.goto('/zh');await expect(page.locator('.real-intro')).toBeVisible();await expect(page.locator('.winner-card')).toContainText('新加坡');await expect(page.locator('.winner-card')).not.toContainText(/DEMO|演示/i);await page.getByRole('link',{name:/跳过开场/}).click();await expect(page).toHaveURL(/\/zh\/home/);await page.goto('/zh');await expect(page).toHaveURL(/\/zh\/home/);await page.goto('/zh?replay=1');await expect(page.locator('.arrival-car')).toBeEnabled({timeout:20000});await page.locator('.arrival-car').click();await expect(page).toHaveURL(/\/zh\/home/);});
test('reduced motion, deep links and language switch do not replay',async({page})=>{await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/zh');await expect(page.locator('.real-intro')).toHaveAttribute('data-state','reducedMotion');await page.getByRole('link',{name:'切换到英文'}).click();await expect(page).toHaveURL(/\/en\?static=1/);await expect(page.locator('.real-intro')).toHaveAttribute('data-state','reducedMotion');await page.locator('.arrival-car').click();await expect(page).toHaveURL(/\/en\/home/);await page.goto('/zh/teams/mercedes');await expect(page.locator('.real-intro')).toHaveCount(0);await page.goto('/en');await expect(page).toHaveURL(/\/en\/home/);});

test('intro art never borrows another team and frames share canvas anchors',async()=>{const {getIntroArt,demoFrameRegistration,demoFrameBounds}=await import('../src/config/art-manifest');const pack=getIntroArt(2026,'red-bull');expect(pack.pending).toBe(false);expect(pack.frames).toHaveLength(0);expect(pack.parked).toContain('/2026/redbullracing/2026redbullracingcarright.webp');expect(pack.metadata?.width).toBe(3392);expect(pack.metadata?.alphaExtrema).toEqual([0,255]);for(const [season,id] of [[2025,'red-bull'],[2026,'ferrari'],[2026,undefined]] as const){const fallback=getIntroArt(season,id);expect(fallback.pending).toBe(true);expect(fallback.parked).toBe('');expect(fallback.fallback).toBe('');expect(fallback.frames).toHaveLength(0);}for(let i=0;i<8;i++){const [x0,y0,x1,y1]=demoFrameBounds[i],r=demoFrameRegistration(i),scale=r.width/768;expect(r.top+y0*scale).toBeGreaterThanOrEqual(0);expect(r.top+y1*scale).toBeCloseTo(410);expect(r.left+(x0+x1)/2*scale).toBeCloseTo(543);}});

test('verified scoring boundaries and race then qualifying countback',async()=>{const {pointsForDistance,rules}=await import('../src/lib/live/rules');const {titleWinner,predict}=await import('../src/lib/live/model');expect(pointsForDistance(false,.2499,2)).toEqual([6,4,3,2,1]);expect(pointsForDistance(false,.25,2)[0]).toBe(13);expect(pointsForDistance(false,.5,2)[0]).toBe(19);expect(pointsForDistance(false,.75,2)).toEqual(rules.grandPrix);expect(pointsForDistance(false,1,2)).toEqual(rules.grandPrix);expect(pointsForDistance(false,1,1)).toEqual([]);expect(pointsForDistance(true,.4999,2)).toEqual([]);expect(pointsForDistance(true,.5,2)).toEqual(rules.sprint);expect(titleWinner([30,30,10],[[1,2],[1,2],[9]],[[1,0],[1,1],[2]])).toBe(1);expect(titleWinner([30,30],[[2],[1]],[[0],[9]])).toBe(0);expect(titleWinner([30,30],[[1],[1]],[[1],[1]])).toBeNull();expect(titleWinner([30,30],[[1],[1]])).toBeNull();expect(predict(await load(),10,17).ruleVersion).toBe(rules.ruleVersion);});
test('rules categories stay active and survive both language switches',async({page})=>{for(const locale of ['zh','en']){await page.goto(`/${locale}/rules`);for(const cat of ['grandPrix','sprint','shortened','tiebreak']){const link=page.locator(`.rules-nav a[href$="category=${cat}"]`);await link.click();await expect(page).toHaveURL(new RegExp(`/${locale}/rules\\?category=${cat}`));await expect(link).toHaveAttribute('aria-current','page');await expect(page.locator('.rule-panel')).toContainText('2026');await page.getByRole('link',{name:locale==='zh'?'切换到英文':'Switch to Chinese',exact:true}).click();await expect(page).toHaveURL(new RegExp(`/${locale==='zh'?'en':'zh'}/rules\\?category=${cat}`));await expect(page.locator('.rules-nav a[aria-current=page]')).toHaveAttribute('href',new RegExp(`category=${cat}$`));await page.goto(`/${locale}/rules?category=${cat}`);}}await page.setViewportSize({width:390,height:844});await page.goto('/zh/rules?category=shortened');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.goto('/zh/home');await expect(page.locator('.bento>a').nth(5)).toHaveAttribute('href','/zh/rules');});

test('model availability check gates network and never exposes a key',async()=>{const {checkModel}=await import('../scripts/openai-model-check.mjs');let calls=0;const fetcher=async()=>{calls++;return new Response(JSON.stringify({id:'gpt-6-luna'}),{status:200});};expect((await checkModel({key:'',billingConfirmed:true,model:'gpt-6-luna',fetcher})).status).toBe('missing_key');expect((await checkModel({key:'test-only',billingConfirmed:false,model:'gpt-6-luna',fetcher})).status).toBe('billing_not_confirmed');expect(calls).toBe(0);expect((await checkModel({key:'test-only',billingConfirmed:true,model:'gpt-6-luna',fetcher})).status).toBe('model_available');for(const [http,status] of [[401,'invalid_key'],[403,'access_denied'],[404,'model_unavailable'],[429,'rate_limited']] as const){const result=await checkModel({key:'test-only',billingConfirmed:true,model:'gpt-6-luna',fetcher:async()=>new Response('',{status:http})});expect(result.status).toBe(status);expect(JSON.stringify(result)).not.toContain('test-only');}});

for(const failure of ['abort','timeout'] as const)test(`real car ${failure} falls back to winner text without substitute art`,async({page})=>{
 let release=()=>{};const held=new Promise<void>(resolve=>{release=resolve;});let pending=false;
 await page.route('**/2026redbullracingcarright.webp',async route=>{pending=true;if(failure==='timeout')await held;pending=false;await route.abort();});
 await page.goto('/en?replay=1',{waitUntil:'domcontentloaded'});
 await expect(page.locator('.real-intro')).toHaveAttribute('data-car','none',{timeout:7000});
 await expect(page.locator('.real-copy')).toContainText('Singapore');
 await expect(page.locator('.real-copy')).toContainText('RACE WINNER');
 await expect(page.locator('.real-car')).toHaveCount(0);
 await expect(page.locator('.real-enter')).toBeEnabled();
 expect(await page.locator('.real-intro img').count()).toBe(0);
 if(failure==='timeout')expect(pending).toBe(true);release();
 await page.locator('.real-enter').click();await expect(page).toHaveURL(/\/en\/home/);
});
test('official intro uses original source, proportions and no demo art; site motion off is instant',async({page})=>{
 const requests:string[]=[];page.on('request',r=>requests.push(r.url()));
 await page.addInitScript(()=>localStorage.setItem('pitwall-motion','off'));
 await page.goto('/en?replay=1');
 await expect(page.locator('.real-intro')).toHaveAttribute('data-state','reducedMotion');
 const image=page.locator('.real-sharp');await expect(image).toHaveAttribute('src',/2026redbullracingcarright.webp$/);
 expect(await image.evaluate((img:HTMLImageElement)=>[img.naturalWidth,img.naturalHeight])).toEqual([3392,746]);
 expect(requests.filter(url=>/\/art\/(frames\/|car-side|raceway|cars\/)/.test(url))).toEqual([]);
 expect(await page.locator('.real-car').evaluate(el=>getComputedStyle(el).willChange)).toBe('auto');
 await page.locator('.real-enter').focus();await page.keyboard.press('Enter');await expect(page).toHaveURL(/\/en\/home/);
});

test('A3 uses official winner portrait behind the forward-facing car and no fluid runtime',async({page})=>{
 const requests:string[]=[];page.on('request',r=>requests.push(r.url()));
 await page.goto('/en?replay=1');await expect(page.locator('.real-intro')).toHaveAttribute('data-state','ready');
 await expect(page.locator('.real-kicker')).toContainText('2026 Singapore Grand Prix · RACE WINNER');
 await expect(page.locator('.real-team')).toContainText('2026.10.11');
 await expect(page.locator('.real-champion-portrait')).toHaveAttribute('src',/2026redbullracingmaxver01right.webp$/);
 expect(await page.locator('.real-champion-portrait').evaluate((el:HTMLImageElement)=>el.naturalWidth)).toBeGreaterThan(0);
 const layers=await page.evaluate(()=>({portrait:+getComputedStyle(document.querySelector('.real-portrait-window')!).zIndex,car:+getComputedStyle(document.querySelector('.real-car')!).zIndex,scale:new DOMMatrix(getComputedStyle(document.querySelector('.real-car')!).transform).a}));
 expect(layers.car).toBeGreaterThan(layers.portrait);expect(layers.scale).toBeGreaterThan(0);
 await expect(page.locator('.real-reflection, .real-intro canvas')).toHaveCount(0);expect(requests.some(url=>/fluid\.js|splash/i.test(url))).toBe(false);
 await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 const car=await page.locator('.real-car').boundingBox(),entry=await page.locator('.real-enter').boundingBox();expect(car!.width).toBeGreaterThan(380);expect(entry!.y).toBeGreaterThan(car!.y+car!.height);
});
test('A3 portrait failure preserves the official car and usable entry',async({page})=>{
 await page.route('**/2026redbullracingmaxver01right.webp',route=>route.abort());
 await page.goto('/en?static=1');await expect(page.locator('.real-enter')).toBeEnabled();await expect(page.locator('.real-champion-portrait')).toHaveCount(0);await expect(page.locator('.real-car')).toBeVisible();
 await expect(page.getByRole('heading',{level:1})).toContainText('Max Verstappen');
});
test('B1 B2 B4 preserve layout and links while pointer effects reset on exit and motion off',async({page})=>{
 await page.goto('/en/home');await expect(page.locator('.team-strip')).toHaveCount(11);
 const strip=page.locator('.team-strip').nth(3);await strip.hover();await expect(strip).toHaveAttribute('data-pointer-lit','true');
 await expect.poll(()=>page.locator('.team-strip').first().evaluate(el=>getComputedStyle(el).filter)).toContain('blur(0.6px)');
 const dock=page.locator('.bento>a');expect(await dock.count()).toBe(6);await page.keyboard.press('Tab');await dock.first().focus();await expect.poll(()=>dock.first().evaluate(el=>getComputedStyle(el,'::before').opacity)).toBe('1');
 await expect(dock.nth(5)).toHaveAttribute('href','/en/rules');
 await page.goto('/en/teams/red-bull/drivers');await expect(page.locator('.driver-card')).toHaveCount(2);
 const card=page.locator('.polished-poster').first();await card.hover({position:{x:30,y:80}});await expect(card).toHaveAttribute('data-pointer-lit','true');
 const tilt=await card.evaluate(el=>parseFloat((el as HTMLElement).style.getPropertyValue('--poster-tilt')));expect(Math.abs(tilt)).toBeGreaterThan(0);expect(Math.abs(tilt)).toBeLessThanOrEqual(2.5);
 await page.mouse.move(0,0);await expect(card).not.toHaveAttribute('data-pointer-lit','true');
 await card.hover();await page.evaluate(()=>{localStorage.setItem('pitwall-motion','off');document.documentElement.dataset.motion='off';window.dispatchEvent(new Event('pitwall-motion'));});await expect(card).not.toHaveAttribute('data-pointer-lit','true');expect(await card.evaluate(el=>getComputedStyle(el).transform)).toBe('none');
});
test('B3 navigation remains sticky and the active line follows keyboard navigation',async({page})=>{
 await page.goto('/en/home');await expect(page.locator('.team-strip').first()).toBeVisible();await page.mouse.wheel(0,450);await expect(page.locator('.site-header')).toHaveAttribute('data-scrolled','true');expect(Math.round((await page.locator('.site-header').boundingBox())!.y)).toBe(0);
 const target=page.locator('.main-nav a[href="/en/standings?type=drivers"]');await target.focus();await page.keyboard.press('Enter');await expect(page).toHaveURL(/standings\?type=drivers/);await expect(target).toHaveAttribute('aria-current','page');
 await expect.poll(async()=>{const active=await target.boundingBox(),line=await page.locator('.nav-indicator').boundingBox();return Math.abs(active!.x-line!.x)+Math.abs(active!.width-line!.width);}).toBeLessThan(2);
 expect(await page.locator('h1').innerText()).toBe('The standings.');
 expect(await page.locator('h1 .reveal-word').evaluateAll(nodes=>nodes.every(el=>getComputedStyle(el).filter==='none'))).toBe(true);
});
test('B5 displays five lamps only while intro assets are pending and stops for reduced motion',async({page})=>{
 let release=()=>{};const held=new Promise<void>(resolve=>{release=resolve;});
 await page.route('**/2026redbullracingcarright.webp',async route=>{await held;await route.abort();});
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/zh?replay=1',{waitUntil:'domcontentloaded'});
 await expect(page.locator('.real-intro-loading .race-lights i')).toHaveCount(5);await expect(page.locator('.real-intro-loading')).toContainText('正在载入开场');expect(await page.locator('.race-lights i').first().evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
 release();await expect(page.locator('.real-intro-loading')).toHaveCount(0);await expect(page.locator('.real-enter')).toBeEnabled();
});
test('selected polish respects mobile, reduced motion and the original upgrade columns',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/zh/teams/red-bull/upgrades');await expect(page.locator('.upgrade-layout')).toBeVisible();
 const columns=await page.locator('.upgrade-layout').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length);expect(columns).toBe(2);
 await expect(page.locator('h1 .reveal-word').first()).toBeVisible();expect(await page.locator('h1 .reveal-word').evaluateAll(nodes=>nodes.every(el=>getComputedStyle(el).filter==='none'&&getComputedStyle(el).opacity==='1'))).toBe(true);
 await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(await page.locator('.upgrade-layout').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(1);
 await page.goto('/zh/home');await page.getByRole('button',{name:'菜单',exact:true}).click();await expect(page.locator('.main-nav')).toBeVisible();await page.keyboard.press('Escape');await expect(page.locator('.main-nav')).not.toBeVisible();
});
test('B3 pointer navigation keeps interpolating after the route changes',async({page})=>{
 await page.goto('/en/home');await expect(page.locator('.nav-indicator')).toBeVisible();
 const target=page.locator('.main-nav a[href="/en/standings?type=drivers"]');
 await page.evaluate(()=>document.fonts.ready);
 const samples=page.evaluate(()=>new Promise<{x:number;path:string}[]>(resolve=>{document.addEventListener('click',()=>{const values:{x:number;path:string}[]=[];const start=performance.now();let changed:number|null=null;function tick(){const line=document.querySelector('.nav-indicator');if(line)values.push({x:line.getBoundingClientRect().x,path:location.pathname});if(location.pathname.endsWith('/standings'))changed??=performance.now();if(performance.now()-start<5000&&(changed===null||performance.now()-changed<700))requestAnimationFrame(tick);else resolve(values);}requestAnimationFrame(tick);},{once:true,capture:true});}));
 await target.click();const frames=await samples;const final=frames.at(-1)!.x;
 expect(frames.some(frame=>frame.path.endsWith('/standings')&&Math.abs(frame.x-final)>3)).toBe(true);
});
