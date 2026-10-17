# PITWALL INTELLIGENCE / 围场智析

本地运行的中英双语 F1 网站：2026 真实赛历与赛果、11 支车队正式涂装、50,000 次统计模拟和 Cloudflare Workers AI 解读。默认真实模式；原固定 DEMO 独立保留。

## 启动

Node.js 22+，pnpm 11+（验证环境 Node 24.19.0 / pnpm 11.25.0）。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

本机没有全局 Node 时使用 `./scripts/dev-local.sh`，脚本会检测已安装的 Codex runtime。

- 首页：http://127.0.0.1:3000/zh/home
- 法拉利：http://127.0.0.1:3000/zh/teams/ferrari
- 预测：http://127.0.0.1:3000/zh/championship
- 英文：将 `/zh/` 替换为 `/en/`

## 数据与 AI

```sh
pnpm data:sync     # 完整采集、50,000 次模拟、缓存 AI 解读
pnpm data:watch    # 进程存活时每小时检查更新
pnpm ai:sync       # 按当前快照生成或读取 AI 缓存
```

配置模板见 `.env.example`。Cloudflare 凭据只保存在被忽略的 `.env.local`；不得使用 `NEXT_PUBLIC_*`。本机已配置当前账户的专用 Workers AI Token，文件权限为 0600。

Cloudflare **Workers Free** 计划已确认。使用 `@cf/qwen/qwen3-30b-a3b-fp8`，冠军、升级分析与页面问答共用每天最多 8 次调用；冠军解读每次最多输出 1,200 tokens，升级批次最多 3,200 tokens；同一数据与提示词的双语解读复用缓存。额度由整个 Cloudflare 账户共享。达到限额时停止，不升级套餐、不转付费服务。

常规页面请求只读取本地快照；新助手仅在用户明确发送问题时调用 Workers AI。源站同步失败保留最后成功数据并显示采集时间；真实模式从不混入演示资料。数据和模型运行方式、来源、回测及限制见 [LIVE_INTEGRATION.md](docs/LIVE_INTEGRATION.md)。

## 检查

```sh
pnpm typecheck
pnpm lint
pnpm test
node scripts/test-ai.mjs
pnpm build
```

Playwright 使用本机 Chromium；也可通过 `PLAYWRIGHT_CHROMIUM_EXECUTABLE` 指定已有可执行文件。真实浏览器截图在 `docs/screenshots/live/`。旧演示版及测试通过 `DATA_MODE=demo` 运行，需要先启动同为 demo 模式的服务器。

## 范围与限制

- Next.js App Router / React / TypeScript / next-intl，2D 图片与界面，不使用 3D。
- 比赛与积分：Jolpica-F1。正式赛车图片：F1 官网，保留原始车队涂装；远程图片不可用时显示明确空状态。
- 围场新闻展示核验过的车手/车队报道；逐站名次移至独立 results 页面。升级页提供逐站升级包的通俗 AI 预测和已核验的具体部件解读，不发布虚构收益。
- 冠军概率由实验性数值模型生成；AI 只解释，不修改积分或概率。回测为小样本单场胜者检验，不等于赛季概率已经校准。
- 真实数据快照和预测历史为本地文件；尚未部署 PostgreSQL/队列或公开后台。未部署公网、未推送远程仓库。
- 车队官方素材权利归原权利人；来源与范围见 [OFFICIAL_ASSETS.md](docs/OFFICIAL_ASSETS.md)。原演示素材记录见 [ASSET_MANIFEST.md](docs/ASSET_MANIFEST.md)。

## 本机 iCloud 目录

Desktop 的依赖曾被 iCloud 转换为 dataless 占位文件。`node_modules` 与 `.next` 分别链接到 `node_modules.nosync` 与 `.next.nosync`；这些可重建缓存已排除在源码扫描之外。其他普通目录中的新检出不需要此处理。

## 每日升级与车手照片

保留原版切片画廊、车手海报和双栏部件面板。真实模式包含全部 23 位参赛车手的官方照片（角田照片标注 2025 档案年份）。

- `pnpm portraits:sync`：从 F1 官方页面重新核验照片引用。
- `pnpm upgrades:sync`：检查赛历全部分站的 FIA 申报与修订，保留历史来源。
- `pnpm upgrades:validate`：校验升级数据、来源哈希和车队映射。
- Codex 每日任务 `f1`：日本时间 09:00 检查并核验摘要，只改数据；Codex 本机需可运行。

已收录 17 个已赛分站原始申报、187 个逐队逐站升级包分析记录（含 54 个明确无升级声明），以及中国/新加坡的 12 项具体改动与已复核 AI 解读。其余逐部件几何说明继续整理；尚无来源的未来站保持等待。操作规范与边界见 [UPGRADE_MONITOR.md](docs/UPGRADE_MONITOR.md)。

- `pnpm upgrades:ai`：在共享免费额度内生成具体改动的双语 AI 草稿，复核后展示。
- `pnpm upgrades:ai:test`：校验来源、输出复核、缓存失效和逐站覆盖。
- `pnpm news:sync` / `pnpm news:validate`：收集新闻候选并校验已核验报道。
- 分析方法：[UPGRADE_AI.md](docs/UPGRADE_AI.md)；新闻维护：[PADDOCK_NEWS.md](docs/PADDOCK_NEWS.md)。


## 页面 智能助手（本地）

已复用现有 Cloudflare Workers AI 凭据接入页面问答。访问 `/zh/teams/mercedes/drivers`，顶部「智能助手」或「智能解读本页」打开同一面板。支持已注册的车队/车手/积分/赛果/新闻模块；默认仅当前页面，可明确切换到本站已审核积分和新闻的本地关键词检索。未注册页面、外部全文、实时订阅和向量数据库不自动启用。

- `pnpm ai:check`：只读检查 Token、本地预算和已有缓存，不生成文本。
- `pnpm assistant:test`：隔离单元检查，无真实模型调用。
- `pnpm exec playwright test tests/assistant.spec.ts`：页面与 API 回归。

配置与边界：[setup](docs/ai-assistant/setup.md)、[architecture](docs/ai-assistant/architecture.md)、[verification](docs/ai-assistant/verification.md)。新增问答的真实生成验证仍受当日共享上限限制；Token 验证成功不等同于新问答已完成真实模型联调。

### 2026-10-17 local fixes

Real `/zh` and `/en` now show the latest confirmed Grand Prix winner intro; `/home` remains the gallery. Intro replays from the existing footer link. Following the user’s 2026-10-17 replacement decision, the current Red Bull winner uses its unchanged official 2026 transparent side image, with arrival → braking → stop. Unmeasured teams/seasons and failed images use text only; DEMO artwork stays separate. Session, skip, deep-link and reduced-motion behavior are retained.

`/[locale]/rules?category=grandPrix|sprint|shortened|tiebreak` is a standalone rules page using the same `data/rules/2026.json` as the local forecast. Exact race countback ties use qualifying evidence next; missing evidence stays unresolved. Source/version and known qualifying gaps: `docs/RULES_2026_VERIFICATION.md`.

`OPENAI_MODEL=` defaults to `gpt-6-luna`. `pnpm ai:check` checks the key, billing confirmation and then read-only model visibility. It never generates an answer or resets the shared 8/day budget. With no `OPENAI_API_KEY`, exit 1 / `missing_key` is expected and the assistant remains unconnected.

Local execution and actual verification evidence: [2026-10-17 fix report](docs/FIX_REPORT_2026-10-17.md), including the remaining desktop photo screenshot difference.
