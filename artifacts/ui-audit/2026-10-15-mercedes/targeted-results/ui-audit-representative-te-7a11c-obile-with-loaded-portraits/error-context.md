# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: ui-audit.spec.ts >> representative team and driver pages fit desktop tablet and mobile with loaded portraits
- Location: tests/ui-audit.spec.ts:59:5

# Error details

```
Test timeout of 60000ms exceeded.
```

```
Error: page.goto: Test timeout of 60000ms exceeded.
Call log:
  - navigating to "http://127.0.0.1:3000/zh/teams/mercedes/drivers", waiting until "load"

```

# Page snapshot

```yaml
- generic [active] [ref=f8e1]:
  - link "跳至内容" [ref=f8e2] [cursor=pointer]:
    - /url: "#main-content"
  - banner [ref=f8e3]:
    - link "围场首页" [ref=f8e4] [cursor=pointer]:
      - /url: /zh/home
      - generic [ref=f8e10]:
        - text: 围场智析
        - generic [ref=f8e11]: 速度背后的故事
    - generic [ref=f8e12]:
      - link "2026 赛事数据" [ref=f8e13] [cursor=pointer]:
        - /url: /zh/methodology
        - text: "2026"
      - generic [ref=f8e15]:
        - link "切换到中文" [ref=f8e16] [cursor=pointer]:
          - /url: /zh/teams/mercedes/drivers
          - text: 中文
        - link "切换到英文" [ref=f8e17] [cursor=pointer]:
          - /url: /en/teams/mercedes/drivers
          - text: 英文
      - button "菜单" [ref=f8e18] [cursor=pointer]
  - main [ref=f8e21]:
    - generic [ref=f8e22]:
      - strong [ref=f8e24]: 已保存数据
      - generic [ref=f8e25]: 2026 · 第 17 站
      - generic [ref=f8e26]: 采集于 2026-10-14 01:28:55 世界协调时
      - link "赛事数据库" [ref=f8e27] [cursor=pointer]:
        - /url: https://api.jolpi.ca/ergast/f1/2026/driverStandings/
      - generic [ref=f8e32]: 同步暂不可用或快照已超过两小时
    - generic [ref=f8e33]:
      - generic [ref=f8e34]:
        - link "全部车队" [ref=f8e35] [cursor=pointer]:
          - /url: /zh/teams
        - generic [ref=f8e38]: /
        - text: "2026"
      - generic [ref=f8e40]:
        - generic [ref=f8e41]: 梅赛德斯
        - generic [ref=f8e42]:
          - generic [ref=f8e43]: 布拉克利
          - heading "梅赛德斯" [level=1] [ref=f8e44]
      - navigation "车队导航" [ref=f8e45]:
        - link "概览" [ref=f8e46] [cursor=pointer]:
          - /url: /zh/teams/mercedes
        - link "赛车升级" [ref=f8e47] [cursor=pointer]:
          - /url: /zh/teams/mercedes/upgrades
        - link "新闻" [ref=f8e48] [cursor=pointer]:
          - /url: /zh/teams/mercedes/news
        - link "赛果" [ref=f8e49] [cursor=pointer]:
          - /url: /zh/teams/mercedes/results
        - link "车手" [ref=f8e50] [cursor=pointer]:
          - /url: /zh/teams/mercedes/drivers
      - generic [ref=f8e52]:
        - generic [ref=f8e53]: 速度背后的车手
        - heading "驾驶舱内。" [level=1] [ref=f8e55]
        - paragraph [ref=f8e56]: 当前阵容 · 第 17 站
      - generic [ref=f8e57]:
        - generic [ref=f8e58]:
          - link "12 安东内利 · 2026 官方照片 梅赛德斯 安东内利" [ref=f8e59] [cursor=pointer]:
            - /url: /zh/drivers/antonelli
            - generic [ref=f8e60]: "12"
            - img "安东内利 · 2026 官方照片" [ref=f8e61]
            - generic [ref=f8e62]:
              - text: 梅赛德斯
              - heading [level=2] [ref=f8e63]:
                - strong [ref=f8e64]: 安东内利
          - generic [ref=f8e68]:
            - generic [ref=f8e69]:
              - generic [ref=f8e70]: 排名
              - strong [ref=f8e71]: "1"
            - generic [ref=f8e72]:
              - generic [ref=f8e73]: 积分
              - strong [ref=f8e74]: "340"
            - generic [ref=f8e75]:
              - generic [ref=f8e76]: 胜场
              - strong [ref=f8e77]: "8"
            - generic [ref=f8e78]:
              - generic [ref=f8e79]: 领奖台
              - strong [ref=f8e80]: "14"
          - generic [ref=f8e81]:
            - link "车手档案 ↗" [ref=f8e82] [cursor=pointer]:
              - /url: /zh/drivers/antonelli
            - link "一级方程式 · 2026 照片 ↗" [ref=f8e83] [cursor=pointer]:
              - /url: https://www.formula1.com/en/drivers/kimi-antonelli
        - generic [ref=f8e84]:
          - link "63 拉塞尔 · 2026 官方照片 梅赛德斯 拉塞尔" [ref=f8e85] [cursor=pointer]:
            - /url: /zh/drivers/russell
            - generic [ref=f8e86]: "63"
            - img "拉塞尔 · 2026 官方照片" [ref=f8e87]
            - generic [ref=f8e88]:
              - text: 梅赛德斯
              - heading [level=2] [ref=f8e89]:
                - strong [ref=f8e90]: 拉塞尔
          - generic [ref=f8e94]:
            - generic [ref=f8e95]:
              - generic [ref=f8e96]: 排名
              - strong [ref=f8e97]: "2"
            - generic [ref=f8e98]:
              - generic [ref=f8e99]: 积分
              - strong [ref=f8e100]: "238"
            - generic [ref=f8e101]:
              - generic [ref=f8e102]: 胜场
              - strong [ref=f8e103]: "3"
            - generic [ref=f8e104]:
              - generic [ref=f8e105]: 领奖台
              - strong [ref=f8e106]: "8"
          - generic [ref=f8e107]:
            - link "车手档案 ↗" [ref=f8e108] [cursor=pointer]:
              - /url: /zh/drivers/russell
            - link "一级方程式 · 2026 照片 ↗" [ref=f8e109] [cursor=pointer]:
              - /url: https://www.formula1.com/en/drivers/george-russell
  - contentinfo [ref=f8e110]:
    - generic [ref=f8e111]:
      - generic [ref=f8e117]:
        - text: 围场智析
        - generic [ref=f8e118]: 速度背后的故事
      - paragraph [ref=f8e119]: 以热爱为起点，以证据为边界。
    - generic [ref=f8e120]:
      - button "关闭动效" [ref=f8e121] [cursor=pointer]
      - link "方法与数据 ↗" [ref=f8e124] [cursor=pointer]:
        - /url: /zh/methodology
      - paragraph [ref=f8e125]: 真实赛果 · 本地统计预测 · 独立车迷项目
      - generic [ref=f8e126]: © 2026 围场智析 · 赛事数据版
```

# Test source

```ts
  1  | import {test,expect} from '@playwright/test';
  2  | 
  3  | test('mobile navigation supports keyboard entry, Escape, outside dismissal and language changes',async({page})=>{
  4  |  await page.setViewportSize({width:390,height:844});
  5  |  await page.goto('/zh/teams/mercedes/drivers');
  6  |  const menu=page.getByRole('button',{name:'菜单',exact:true});
  7  |  await menu.focus();await page.keyboard.press('Enter');
  8  |  const nav=page.getByRole('navigation',{name:'主导航',exact:true});
  9  |  await expect(nav.getByRole('link',{name:'围场首页',exact:true})).toBeFocused();
  10 |  await page.keyboard.press('Escape');await expect(menu).toHaveAttribute('aria-expanded','false');await expect(menu).toBeFocused();await expect(nav).toBeHidden();
  11 |  await menu.click();await page.getByRole('heading',{name:'驾驶舱内。'}).click();await expect(menu).toHaveAttribute('aria-expanded','false');
  12 |  await menu.click();await page.getByRole('link',{name:'切换到英文',exact:true}).click();
  13 |  await expect(page).toHaveURL(/\/en\/teams\/mercedes\/drivers$/);await expect(page.getByRole('button',{name:'Menu',exact:true})).toHaveAttribute('aria-expanded','false');
  14 |  await page.getByRole('button',{name:'Menu',exact:true}).click();
  15 |  await page.getByRole('navigation',{name:'Primary navigation',exact:true}).getByRole('link',{name:'Teams',exact:true}).click();
  16 |  await expect(page).toHaveURL(/\/en\/teams$/);await expect(page.locator('.team-strip')).toHaveCount(11);
  17 |  await page.goBack();await expect(page.getByRole('heading',{name:'IN THE COCKPIT.'})).toBeVisible();
  18 | });
  19 | 
  20 | test('team tabs, contextual upgrades and locale preserve filters through history and refresh',async({page})=>{
  21 |  await page.goto('/zh/teams/mercedes/upgrades?race=17&part=frontWing');
  22 |  const tabs=page.getByRole('navigation',{name:'车队导航',exact:true});
  23 |  await expect(tabs.getByRole('link',{name:'赛车升级',exact:true})).toHaveAttribute('aria-current','page');
  24 |  await tabs.getByRole('link',{name:'车手',exact:true}).click();
  25 |  await expect(page).toHaveURL(/\/mercedes\/drivers\?race=17&part=frontWing/);
  26 |  await expect(page.getByRole('navigation',{name:'主导航',exact:true}).getByRole('link',{name:'全部车队',exact:true})).toHaveAttribute('aria-current','location');
  27 |  await page.getByRole('navigation',{name:'主导航',exact:true}).getByRole('link',{name:'赛车升级',exact:true}).click();
  28 |  await expect(page).toHaveURL(/\/mercedes\/upgrades\?race=17&part=frontWing/);
  29 |  await expect(page.getByLabel('分站',{exact:true})).toHaveValue('17');await expect(page.locator('.verified-upgrade')).toHaveCount(2);
  30 |  await page.getByRole('link',{name:'切换到英文',exact:true}).click();
  31 |  await expect(page).toHaveURL(/\/en\/teams\/mercedes\/upgrades\?race=17&part=frontWing/);
  32 |  await page.reload();await expect(page.getByLabel('Race',{exact:true})).toHaveValue('17');
  33 |  await page.goBack();await expect(page).toHaveURL(/\/zh\/teams\/mercedes\/upgrades/);
  34 |  await page.goForward();await expect(page.locator('.upgrade-reading')).toContainText('Declared purpose');
  35 | });
  36 | 
  37 | test('document titles identify team section and actual driver in both languages',async({page})=>{
  38 |  for(const [locale,team,driver] of [['zh','梅赛德斯','拉塞尔'],['en','Mercedes','George Russell']]){
  39 |   await page.goto(`/${locale}/teams/mercedes/drivers`);await expect(page).toHaveTitle(new RegExp(`${team}.*${locale==='zh'?'当前车手':'Drivers'}`));
  40 |   await page.locator('.driver-art').filter({has:page.getByRole('heading',{name:locale==='zh'?'拉塞尔':'George Russell'})}).click();
  41 |   await expect(page).toHaveURL(new RegExp(`/${locale}/drivers/russell$`));await expect(page).toHaveTitle(new RegExp(driver));
  42 |   await page.locator('.back-link').click();await expect(page.locator('.driver-grid .driver-card')).toHaveCount(2);
  43 |  }
  44 | });
  45 | 
  46 | test('poster links have visible keyboard focus and comfortable source targets without changing statistics',async({page})=>{
  47 |  await page.setViewportSize({width:390,height:844});await page.goto('/zh/teams/mercedes/drivers');
  48 |  const poster=page.locator('.driver-art').first();await poster.focus();
  49 |  await expect(poster).toBeFocused();
  50 |  expect(await poster.evaluate(el=>getComputedStyle(el).outlineStyle)).toBe('solid');
  51 |  expect(await poster.evaluate(el=>getComputedStyle(el).outlineOffset)).toBe('-3px');
  52 |  for(const link of await page.locator('.driver-link a').all())expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  53 |  const stats=await page.locator('.driver-stats').allTextContents();
  54 |  await page.getByRole('link',{name:'切换到英文',exact:true}).click();
  55 |  expect((await page.locator('.driver-stats').allTextContents()).map(t=>t.match(/\d+/g))).toEqual(stats.map(t=>t.match(/\d+/g)));
  56 |  await page.emulateMedia({reducedMotion:'reduce'});expect(await poster.evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
  57 | });
  58 | 
  59 | test('representative team and driver pages fit desktop tablet and mobile with loaded portraits',async({page})=>{
  60 |  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  61 |  for(const width of [1440,768,390]){
  62 |   await page.setViewportSize({width,height:width===390?844:900});
  63 |   for(const path of ['/zh/teams/mercedes/drivers','/en/teams/ferrari/drivers','/en/drivers/antonelli','/zh/drivers/tsunoda']){
> 64 |    await page.goto(path);await expect(page.locator('main')).toBeVisible();
     |               ^ Error: page.goto: Test timeout of 60000ms exceeded.
  65 |    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  66 |    for(const portrait of await page.locator('.driver-portrait').all())await expect.poll(()=>portrait.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  67 |   }
  68 |  }
  69 |  expect(errors).toEqual([]);
  70 | });
  71 | 
```