# F1 页面审查 · 2026-10-15 · Mercedes

## 范围与环境

工作区 `/Users/youkaiou/Desktop/F1`，本地地址 `http://127.0.0.1:3000`。初始服务 PID 42012 的 cwd 指向本工作区，版本 Next.js 16.4.0。实际使用 Node 24.19.0、pnpm 11.25.0、React 19.3.0、next-intl 4.14.9、Playwright 1.64.0。独立 Chromium headless 浏览器，无用户浏览器资料。

目录没有 `.git`，`git status --short` 返回 not a git repository；不能提供 Git 工作区 diff。修改前保存 `artifacts/ui-audit/2026-10-15-mercedes/source-before.tar.gz`（src、messages、tests、package.json、pnpm-lock.yaml、Playwright 配置，不含凭据）。后续交付统一差异文件。没有提交、推送、PR、部署、数据同步或付费调用。

已阅读 AGENTS.md、README、PRODUCT_SPEC、package/锁文件、路由/样式/测试，以及当前 Next.js 本地 Linking and Navigating、Server and Client Components、generateMetadata 文档。

## 工具与技能

- `codex mcp list` 实际执行；无已连接 Playwright/Figma MCP。复用项目 Playwright API/CLI 成功打开页面并截图。默认浏览器 revision 1248 缺失，使用已安装 `chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/chrome-headless-shell`，无需新增浏览器或 MCP。
- `npx` 不在环境中；按照同一指定包及仓库，用 skills CLI 1.7.2 的 `pnpm dlx skills@latest add … --list` 查看两个仓库的技能，再只安装指定三个项目级技能。未使用 --global/--all。
- `redesign-existing-projects`：`.agents/skills/redesign-existing-projects/SKILL.md`，来源 Leonxlnx/taste-skill，核验提交 `f624f37a8c650b9cc550253104925efe4c8de246`。
- `emil-design-eng`、`review-animations`：`.agents/skills/<name>/SKILL.md`，来源 emilkowalski/skills，核验提交 `2d228630ba1446365f614a108cb8252f1feda202`。同时阅读 review-animations/STANDARDS.md。
- 先查看源文件再安装，已核对安装文件 SHA-256 与上述提交源码一致。技能是 Markdown 指导，无需新增运行时依赖；未执行附带脚本。`skills-lock.json` 保存安装来源。已实际用于局部视觉/交互/动效审查；项目级自动发现留给后续会话。
- skill-installer 仅用于了解安装约定；按用户指定流程采用项目级 skills CLI。
- 没有发现明确的 Figma 文件/Frame 链接，未访问账号、未做 Figma 对照、未上传页面或截图。“与已确认设计稿差异”类别无条目，不能据此声称像素还原。

## 已访问页面与基线

目标页 `/zh/teams/mercedes/drivers`：1440×900、390×844、768×900；英文目标页 390×844。另访问 Mercedes 概览、Russell 档案、Mercedes 升级（race=17、part=frontWing）、冠军预测及其 AI 解读。

修改前首屏/全页/菜单/AI 状态截图和浏览器日志位于 `artifacts/ui-audit/2026-10-15-mercedes/before/`。已实际查看桌面、手机、菜单、车手档案图；基线采集没有 console error、pageerror、HTTP 错误或失败请求，页面无整页横向溢出。原始快照采集时间为 2026-10-14 01:28:55 UTC，界面显示“已保存数据/超过两小时”；本轮不把它标成实时数据，也不修改数据。

## 问题与修改方案

未确认 P0/P1；以下为范围可控的 P2。

| ID / 类别 | 页面与复现证据 | 用户影响 / 原因 | 修改文件与方案 | 验收 |
| --- | --- | --- | --- | --- |
| F01 / 功能缺陷 | 手机打开菜单，Escape 后 expanded 仍为 true；before/browser-log.json | 无键盘关闭及返回焦点，菜单可留在内容上方 | Shell.tsx：非模态 disclosure，键盘打开聚焦第一项、Escape 返回按钮、外部点击/离开 header 关闭、语言切换关闭；aria-controls | 新增菜单键盘/路由测试 |
| F02 / 功能缺陷 | 目标页 activeNav=[]；任意车队的顶部升级链接固定 Ferrari | 缺乏位置提示，离开当前车队 | Shell.tsx：按路由识别当前导航；团队上下文升级路径；aria-current。RealPages.tsx：车队子导航语义与 query 保留 | 测试 Mercedes → drivers → upgrades → en → 刷新/历史 |
| F03 / 功能缺陷 | Russell 标题是“当前车手”；车队所有子页同一标题 | 浏览器标签与历史难以区分实体/分区 | catch-all page.tsx：从原快照获取本地化车手名；标题包含车队与子页 | 中英文标题与实际档案跳转 |
| U01 / 体验改进与样式缺陷 | before/desktop.png、mobile.png；real-driver `.driver-art:after` 继承 width:33%、height:240%、rotate(27deg) | 文字遮罩变成斜条，名字区域底板不完整 | live.css：重置遮罩宽高/transform；保留官方照片、海报构图与车队色 | 同路由同视口截图复看 |
| U02 / 体验改进 | 卡片照片来源文字 9px、链接行高小；父卡 overflow:hidden 裁掉外置焦点 | 手机难点，键盘焦点不清楚 | live.css/globals.css：卡内焦点，来源/档案 44px 高度，统计标签可读性，菜单目标 44px | 焦点截图、bounding box、390px 中英文 |

视觉/交互技能审查表：

| Before | After | Why |
| --- | --- | --- |
| 局部倾斜遮罩继承旧装饰几何 | 完整的底部渐变遮罩 | 提供稳定文字底板，不替换图片/布局 |
| 焦点外框被海报容器裁切 | 内置 outline-offset:-3px + 卡片 focus-within | 键盘定位清楚 |
| 来源链接字号 9px、触区偏小 | 11px 字号、44px 高触区 | 提升来源可读性及手机操作 |
| 菜单仅鼠标切换 | 键盘进入、Escape/外部关闭 | 交互符合 disclosure 预期 |

## 动效审查

保持现有 2D 切片画廊与升级呼吸标记，不增加动画库。菜单、车手卡片不新增位移/缩放；新增 hover 反馈限定精细指针。已有系统 reduced-motion 与站内关闭动效继续保留。

| Before | After | Why |
| --- | --- | --- |
| 切片画廊 flex/left 动画及焦点触发选择 | 本轮保留，记为后续测量项 | 与既定切片展开设计相关；未取得掉帧测量，不能断言卡顿或以技能建议替换布局 |
| 菜单立即开合，缺少可退出交互 | 仍立即开合，补退出/焦点逻辑 | 高频导航无须添加入场动画 |
| 升级部件呼吸标记 | 保留并验证 reduced-motion / 站内关闭 | 表达已核验部件位置，尊重已有需求 |

结论：**Approve（本轮差异）**，没有新增不必要运动。全站动画未做性能认证；切片 flex 动画列为 P3 待测事项，而非已确认性能缺陷。

## AI 范围及数据边界

现有功能是冠军预测解释、逐站升级分析；未实现聊天助手、对话输入框、page_only 或 RAG 检索 API。本轮没有从零添加助手，也不声称完成 RAG 权限验证。

`src/lib/live/ai.ts` 仅从本地读取按快照哈希/模型版本匹配的缓存，核对 snapshotHash/sourceId；页面渲染不调用云模型。已查看 AI 解读 UI 的来源范围、生成时间、实验性限制与方法入口。AI 适配器测试覆盖未知来源、数值编造、输出格式和缓存键；实际浏览器测试检查中英切换不改变 budget.json。

## 验证与交付状态

F01、F02、F03、U01、U02 均已修复并验证。最终完整测试 22/22 通过（17 个原有真实模式测试 + 5 个新增回归），耗时 2.7 分钟。未发现未解决的本轮回归。

环境事件：原服务在初批回归时 HTTP 10 秒无响应；保存 initial-server-timeout.log/initial-capture-timeout.log 后重启本项目服务。进一步发现 iCloud 将源码/测试转换成 dataless 占位文件，Next 日志报告 slow filesystem，运行 next.config.ts 耗时 66 秒。使用 brctl download 请求恢复本项目文件，不修改 iCloud 设置。中断/超时属于环境诊断记录，不当作测试通过。


### 实际验证结果

| 命令 / 操作 | 结果 / 证据 |
| --- | --- |
| `pnpm typecheck` | 通过；after/final-typecheck.log |
| `pnpm lint` | 通过，无警告；after/final-lint.log。基线执行时本轮截图脚本有一个 unused variable 警告，已修正；不是原项目错误 |
| `pnpm test --output artifacts/ui-audit/2026-10-15-mercedes/full-results` | 22 passed (2.7m)；after/full-test.log、full-report/index.html。设置了专用 PLAYWRIGHT_HTML_OUTPUT_DIR，最终完整测试报告独立保存 |
| `node scripts/test-ai.mjs` | 通过；after/ai-test.log；无网络调用 |
| `pnpm upgrades:ai:test` | 通过；校验 28 条复核分析、187 个车队/分站升级包；after/upgrade-ai-test.log；无网络调用。保留已有 Node module-type 提示，未为清除提示改变全仓模块类型 |
| `pnpm build` | 通过，编译、TypeScript、页面生成与优化完成；after/build.log |
| `node scripts/ui-audit-capture.mjs before` / `… after` | before/browser-log.json、after/browser-log.json；最新两次完整采集均无控制台错误、pageerror、失败请求、HTTP 错误；所有采集页无整体横向溢出 |
| 中英文、刷新、前进后退 | 新测试直接验证 URL、选中参数、渲染内容与标题，非只检查可点击 |
| 菜单与键盘 | Enter 打开后聚焦首项；Escape 关闭回到按钮；点击外部关闭；语言切换与导航关闭；手机触屏连续 4 次点击后正常关闭 |
| 焦点与原生选择器 | 焦点外框在卡片内可见；照片/档案链接高度 ≥44px；筛选仍为 native select、保留居中和参数 |
| 动效 | 原测试验证系统 reduced-motion；附加真实交互验证站内关闭后动画为 none，刷新保留 off，再恢复 on；after/additional-interactions.json |
| 失败、空态 | 原测试覆盖官方照片/赛车图失败、未发布分站、未知车队、空新闻；没有用演示资料填空 |
| 数据一致性 | 前后 8 个采集页面的 main 文本逐页完全相同；赛季、排名、积分、照片/来源年份未改。AI 页面访问前后 budget.json 未变 |

没有独立 unit/component 脚本；模型测试包含在 Playwright suite 中，另执行上述两个纯校验脚本。未伪称运行不存在的脚本。

初期 targeted-test.log 包含旧服务超时、中断，以及两次诊断运行短暂共用输出目录造成的 trace 文件冲突，不能作为最终验收结果。最终独立 full-results/full-report 完整 22 项通过。开发服务重启过程中旧浏览器 Fast Refresh 曾记录缺失新 messages key；新的完整页面加载与最终采集没有该错误。未删除这些诊断记录。

### 修改文件

- `src/components/Shell.tsx`：菜单焦点/退出、导航状态、当前车队升级入口。
- `src/components/live/RealPages.tsx`：车队子导航 aria-current、命名与参数保留。
- `src/app/[locale]/[[...path]]/page.tsx`：实体/分区浏览器标题。
- `src/components/live/live.css`、`src/app/globals.css`：遮罩、焦点、触区、统计标签；保持现有字体、主题、照片、2D 海报与布局。
- `messages/zh.json`、`messages/en.json`：集中添加主导航/菜单/车队导航标签。
- `tests/ui-audit.spec.ts`：新增 5 个可维护回归；`playwright.config.ts`：真实模式包含新测试。
- `scripts/ui-audit-capture.mjs`：复现截图和浏览器日志采集；默认 after，已存在的 before 基线禁止覆盖。
- `.agents/skills/`、`skills-lock.json`：仅三个指定项目技能。

`artifacts/ui-audit/2026-10-15-mercedes/changes.patch` 保存相对备份的文本差异（包括两个新增测试/采集文件），`changed-files.json` 保存已有文件前后 SHA-256。操作系统产生的 `.DS_Store` 变化未纳入代码差异，也未恢复/覆盖它。应用 package.json 和 pnpm-lock.yaml 未改。

### 截图与复看

本地可直接打开 `artifacts/ui-audit/2026-10-15-mercedes/index.html` 切换前后对照；图片引用均为本地文件，无外部上传。

| 状态 | 修改前 | 修改后 |
| --- | --- | --- |
| 桌面首屏 1440×900 | before/desktop.png | after/desktop.png |
| 桌面全页 | before/desktop-full.png | after/desktop-full.png |
| 手机首屏 390×844 | before/mobile.png | after/mobile.png |
| 手机全页 | before/mobile-full.png | after/mobile-full.png |
| 768×900 | before/tablet.png | after/tablet.png |
| 英文手机 | before/en-mobile.png | after/en-mobile.png |
| 手机菜单 | before/mobile-menu.png | after/mobile-menu.png |
| 车手档案 | before/driver-profile.png | after/driver-profile.png |
| 车队概览 | before/team-overview.png | after/team-overview.png |
| 升级页 | before/upgrades.png | after/upgrades.png |
| AI 解读 | before/ai-commentary.png | after/ai-commentary.png |

截图相对于 artifacts/ui-audit/2026-10-15-mercedes。修改后另有 keyboard-focus.png、source-disclosure.png。已实际查看主要前后截图，非只读 DOM。未自动接受任何视觉快照基线。

代表性回归包含 Ferrari、Mercedes、Aston Martin、Audi、McLaren 的相关页，以及 Russell、Antonelli、Tsunoda 档案；视口矩阵中的 Mercedes/Ferrari/Antonelli/Tsunoda 覆盖 1440、768、390。未知车队和外部图片故障属于有意注入的负面测试，不与正常采集网络错误混记。

### 本地复现

```sh
export PATH="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH"
export PLAYWRIGHT_CHROMIUM_EXECUTABLE="$HOME/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/chrome-headless-shell"
# 服务当前已启动；需要手动重启时使用 ./scripts/dev-local.sh
pnpm test
# 截图采集脚本仅重跑 after；before 为不可覆盖的审查基线
node scripts/ui-audit-capture.mjs after
```

本轮服务仍在 127.0.0.1:3000，仅监听本机；打开 `/zh/teams/mercedes/drivers` 查看实际效果。

### 剩余事项和限制

- P3 / 主观建议：字体、车队色、画廊与海报布局均保留。无需用全站改版解决本轮问题。
- 待验证：未进行 Safari/Firefox/物理手机测试、读屏完整巡检、全站 WCAG 认证、Lighthouse 或帧率评测。Chromium 的视口/触摸模拟不能替代真机。
- DEMO 完整独立测试套件未运行；本轮针对默认 real 模式。共享 Header 的编译和类型通过不等于所有 DEMO 浏览器流程已验证。
- Figma 无明确设计稿链接，因此没有设计稿差异结论。
- 没有聊天助手/RAG，所以 page_only、对话历史权限与弹窗焦点陷阱不适用；现有菜单按非模态 disclosure 验证。升级页 ScanLine 是装饰图标，并非全屏按钮，没有凭空添加弹窗功能。
- 当前数据快照已陈旧，页面保留原时间与状态；用户未授权本轮真实数据写入，因此没有同步或改写快照。
- iCloud 占位问题可能再次发生。已请求恢复当前文件，未移动整个项目、改变全局配置或关闭同步；若反复出现，应单独决定本地常驻工作目录方案。
