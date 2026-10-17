import {test,expect} from '@playwright/test';
import {teams,drivers,latestWinner,winnerTeam,forecast} from '../src/lib/repository';
import {getCarAsset,partCoordinates} from '../src/config/art-manifest';
import {switchLocale} from '../src/lib/i18n';

test('snapshot contracts: winner mapping, separate forecast sets and safe art fallback',()=>{
 expect(winnerTeam({...latestWinner,driverId:'alex-morgan'})?.id).toBe('ferrari');
 expect(teams.reduce((sum,t)=>sum+t.probability,0)).toBeCloseTo(100);
 expect(drivers.reduce((sum,d)=>sum+d.probability,0)).toBeCloseTo(100);
 expect(forecast.simulationCount).toBe(0);
 expect(getCarAsset('2099','unknown').status).toBe('neutral-fallback');
 expect(switchLocale('/zh/teams/ferrari/upgrades','en','?part=floor&race=demo-r12')).toBe('/en/teams/ferrari/upgrades?part=floor&race=demo-r12');
 expect(partCoordinates.length).toBe(10);
 for(const p of partCoordinates){expect(p.x).toBeGreaterThan(0);expect(p.x).toBeLessThan(100);expect(p.y).toBeLessThan(100);}
});

test('opening states, enter once, session skip and replay',async({page})=>{
 await page.goto('/zh?replay=1');
 await expect(page.locator('.intro-scene')).toHaveAttribute('data-state','ready');
 await page.locator('.arrival-car').click();
 await expect(page).toHaveURL(/\/zh\/home$/);
 await page.goto('/zh');await expect(page).toHaveURL(/\/zh\/home$/);
 await page.getByRole('link',{name:/重播开场/}).click();
 await expect(page.locator('.intro-scene')).toBeVisible();
 await page.getByRole('link',{name:'跳过开场'}).click();await expect(page).toHaveURL(/\/zh\/home$/);
});

test('intro screenshots capture genuine timeline phases',async({page})=>{
 for(const [name,stage] of [['intro-far','far'],['intro-approach','approach'],['intro-drift','drift'],['intro-ready','ready']]){
  await page.goto(`/zh?replay=1&stage=${stage}`);await page.waitForLoadState('networkidle');await expect(page.locator('.intro-scene')).toHaveAttribute('data-state',stage==='far'?'approach':stage);await page.screenshot({path:`docs/screenshots/${name}.png`});
 }
});

test('reduced motion and locale switch preserve a usable static opening',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/zh?replay=1');
 await expect(page.locator('.intro-scene')).toHaveAttribute('data-state','reducedMotion');
 await page.getByRole('link',{name:'Switch to English'}).click();
 await expect(page).toHaveURL(/\/en\?static=1/);
 await expect(page.locator('.arrival-car')).toBeEnabled();
 await page.getByRole('button',{name:'Enter the paddock',exact:true}).last().click();await expect(page).toHaveURL(/\/en\/home$/);
});

test('gallery keyboard, every team route, selected screenshot and action dock',async({page})=>{
 await page.goto('/zh/home');await page.waitForLoadState('networkidle');
 await page.screenshot({path:'docs/screenshots/home-desktop.png',fullPage:true});
 await expect(page.locator('.team-gallery>a')).toHaveCount(10);
 await page.getByTestId('team-ferrari').focus();await page.waitForTimeout(300);
 await page.screenshot({path:'docs/screenshots/gallery-selected.png'});
 await page.keyboard.press('Enter');await expect(page).toHaveURL(/teams\/ferrari$/);
 await expect(page.locator('.team-heading h1')).toHaveText('FERRARI');
 await page.screenshot({path:'docs/screenshots/team-overview.png',fullPage:true});
 for(const team of teams){await page.goto(`/zh/teams/${team.id}`);await expect(page.locator('.team-heading h1')).toHaveText(team.name.toUpperCase());await expect(page.locator('.driver-card')).toHaveCount(0);}
 await page.goto('/zh/home');
 const destinations=['type=drivers','type=constructors','championship','rules'];
 for(let i=0;i<4;i++){await page.locator('.action-dock>a').nth(i).click();await expect(page).toHaveURL(new RegExp(destinations[i]));await page.goto('/zh/home');}
});

test('upgrade hotspots, filters, empty state, deep links and history',async({page})=>{
 await page.goto('/zh/teams/ferrari/upgrades?part=floor&race=demo-r12');
 await expect(page.locator('.upgrade-reading h2')).toHaveText('底板');
 await page.screenshot({path:'docs/screenshots/upgrades-desktop.png',fullPage:true});
 await page.getByRole('button',{name:'后翼',exact:true}).first().click();
 await expect(page).toHaveURL(/part=rear-wing/);await expect(page.getByText('暂未收录该部件升级')).toBeVisible();
 await page.getByRole('button',{name:'重置筛选',exact:true}).click();
 await expect(page.locator('.upgrade-reading h2')).toHaveText('底板');
 await page.getByRole('link',{name:'Switch to English'}).click();
 await expect(page).toHaveURL(/\/en\/teams\/ferrari\/upgrades\?part=floor&race=demo-r12/);
 await expect(page.locator('.upgrade-reading h2')).toHaveText('Floor');
 await page.getByRole('combobox',{name:'Race',exact:true}).selectOption('demo-r11');
 await page.getByRole('button',{name:'Front wing',exact:true}).first().click();
 await expect(page.locator('.upgrade-reading h2')).toHaveText('Front wing');
 await page.reload();await expect(page.locator('.upgrade-reading h2')).toHaveText('Front wing');
 await page.goBack();await expect(page.locator('.upgrade-reading h2')).toHaveText('Floor');
});

test('news filters and real detail routes, driver profiles',async({page})=>{
 await page.goto('/zh/news');await page.selectOption('select[name=team]','ferrari');await page.getByRole('button',{name:'搜索新闻',exact:true}).click();
 await expect(page.locator('.news-layout .news-card')).toHaveCount(1);
 await expect(page.locator('.news-feed>a')).toHaveCount(1);
 await page.screenshot({path:'docs/screenshots/news.png',fullPage:true});
 await page.locator('.news-card').first().click();await expect(page).toHaveURL(/\/news\/ferrari-floor-package/);
 await expect(page.getByRole('heading',{name:'来源陈述的事实'})).toBeVisible();
 await page.goto('/zh/teams/ferrari/drivers');await expect(page.locator('.driver-card')).toHaveCount(2);
 await page.screenshot({path:'docs/screenshots/drivers.png',fullPage:true});
 await page.locator('.driver-card').first().click();await expect(page).toHaveURL(/\/drivers\/luca-moretti/);
 await expect(page.getByRole('heading',{name:'逐站成绩'})).toBeVisible();
});

test('standings, independent forecast tabs, rules and bilingual screenshots',async({page})=>{
 for(const [url,file] of [['/zh/standings?type=drivers','standings'],['/zh/championship','championship'],['/zh/rules','rules'],['/en/home','home-english'],['/en/teams/ferrari/upgrades?part=floor','upgrades-english']]){
 await page.goto(url);await page.waitForLoadState('networkidle');await page.screenshot({path:`docs/screenshots/${file}.png`,fullPage:true});
 }
 await page.goto('/zh/standings?type=drivers');await expect(page.locator('tbody tr')).toHaveCount(20);
 await page.getByRole('link',{name:'车队积分榜',exact:true}).click();await expect(page.locator('tbody tr')).toHaveCount(10);
 await page.goto('/zh/championship?type=constructors');await expect(page.locator('.probability-list>div')).toHaveCount(10);
 await page.goto('/zh/rules?category=shortened');await expect(page.getByText('暂无已验证数据')).toBeVisible();
});

test('mobile/tablet no document overflow, swipe does not navigate, hotspots stay normalized',async({page})=>{
 for(const width of [390,768]){
 await page.setViewportSize({width,height:844});
 for(const [url,name] of [['/zh/home','home'],['/zh/teams/ferrari/upgrades?part=floor','upgrades'],['/zh/standings','standings'],['/en/rules','rules'],['/en/teams/ferrari/drivers','drivers']]){
  await page.goto(url);await page.waitForLoadState('networkidle');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:`docs/screenshots/${name}-${width}.png`,fullPage:true});
 }
 await page.goto('/zh/teams/ferrari/upgrades?part=floor');
 const canvas=await page.locator('.car-blueprint').boundingBox();const hot=await page.getByRole('button',{name:'底板',exact:true}).first().boundingBox();
 expect(canvas&&hot).toBeTruthy();expect(Math.abs((hot!.x+hot!.width/2-canvas!.x)/canvas!.width-.48)).toBeLessThan(.015);
 }
 await page.setViewportSize({width:390,height:844});await page.goto('/zh/home');
 const tile=page.getByTestId('team-mclaren');const rect=await tile.boundingBox();
 await page.mouse.move(rect!.x+200,rect!.y+170);await page.mouse.down();await page.mouse.move(rect!.x+60,rect!.y+170,{steps:8});await page.mouse.up();await expect(page).toHaveURL(/\/zh\/home$/);
});

test('missing artwork falls back, invalid entities 404, and no browser errors on main routes',async({page})=>{
 const errors:string[]=[];page.on('pageerror',err=>errors.push(err.message));
 await page.route('**/art/car-side.webp',route=>route.abort());await page.goto('/en/teams/ferrari');
 await expect(page.locator('.team-hero .car-art')).toHaveAttribute('src','/art/car-fallback.svg');
 for(const path of ['/en/home','/en/teams/mclaren/upgrades','/en/news','/en/championship','/en/methodology']){await page.goto(path);await page.waitForLoadState('networkidle');}
 expect(errors).toEqual([]);
 const response=await page.goto('/en/teams/not-a-team');expect(response?.status()).toBe(404);
});

test('language preference survives root navigation, mobile motion control and invalid component fallback',async({page})=>{
 await page.goto('/en/home');await expect(page.locator('html')).toHaveAttribute('lang','en');
 await page.goto('/');await expect(page).toHaveURL(/\/en(?:\?.*)?$/);
 await page.goto('/zh/home');await page.setViewportSize({width:390,height:844});
 await page.locator('.footer-motion').click();await expect(page.locator('.footer-motion')).toHaveAttribute('aria-pressed','true');
 await page.goto('/zh?replay=1');await expect(page.locator('.intro-scene')).toHaveAttribute('data-state','reducedMotion');
 await page.goto('/en/teams/ferrari/upgrades?part=bad-input');await expect(page.locator('.upgrade-reading h2')).toHaveText('Floor');
});
