# PITWALL INTELLIGENCE / 围场智析

> 本项目的自有源代码采用 [MIT 许可证](./LICENSE)，允许修改、分发和商用，请保留版权声明和许可文本。赛事数据、新闻、FIA 文件、PDF、照片、车队标志、设计图和视频不在本许可范围内。保留 [字体](public/fonts/OFL.txt)、[hash-wasm](hosted/vendor/hash-wasm/LICENSE) 和 [shadcn](hosted/vendor/shadcn-tailwind-4.13.0.LICENSE.md) 的原许可。第三方代码和素材沿用各自的许可，另有声明的内容以原声明为准。

已部署到 [f1.youkai-ou.com](https://f1.youkai-ou.com) 的中英双语 F1 网站：2026 真实赛历与赛果、11 支车队正式涂装、256 次统计模拟和由 Codex 撰写的每日解读（网页主动问答使用 Luna）。默认真实模式；原固定 DEMO 独立保留。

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
PAID_AI_DISABLED=1 pnpm data:sync  # 手动采集、256 次模拟，不生成付费文字
PAID_AI_DISABLED=1 pnpm data:watch # 手动本地监听；每日任务以线上快照为准
PAID_AI_DISABLED=1 node scripts/daily-preflight.mjs  # 每日先核对线上版本
```

配置模板见 `config/environment.example`。秘密只保存在被忽略的 `.env.local` 或后续 Cloudflare secret，不使用 `NEXT_PUBLIC_*`。网页问答固定使用 `gpt-6-luna`，仅访客主动请求时调用，保留既有每日八次限制与来源校验。每日新闻、赛事解读、升级解读由 Codex 自行撰写，不调用模型 API；历史 Cloudflare/Luna 内容保留原署名。

已按 Workers Free 约束部署，未购买或升级套餐。页面走静态资源，256 次模拟分为独立 Queue 调用；实际云端 CPU、验收和未完成项见 [线上验收](docs/DEPLOY_VALIDATION_2026-10-18.md)。源站失败保留最后成功资料；真实模式与 DEMO 隔离。数值模型与来源见 [LIVE_INTEGRATION.md](docs/LIVE_INTEGRATION.md)。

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
- 真实数据快照和预测历史保留在项目内；线上使用 Cloudflare Worker、D1 与 Queues，实际状态见部署报告。私有 GitHub 导入的范围与检查见 [导入记录](docs/GITHUB_IMPORT_2026-10-18.md)。
- 车队官方素材权利归原权利人；来源与范围见 [OFFICIAL_ASSETS.md](docs/OFFICIAL_ASSETS.md)。原演示素材记录见 [ASSET_MANIFEST.md](docs/ASSET_MANIFEST.md)。

## 本机 iCloud 目录

Desktop 的依赖曾被 iCloud 转换为 dataless 占位文件。`node_modules` 与 `.next` 分别链接到 `node_modules.nosync` 与 `.next.nosync`；这些可重建缓存已排除在源码扫描之外。其他普通目录中的新检出不需要此处理。

## 每日升级与车手照片

保留原版切片画廊、车手海报和双栏部件面板。真实模式包含全部 23 位参赛车手的官方照片（角田照片标注 2025 档案年份）。

- `pnpm portraits:sync`：从 F1 官方页面重新核验照片引用。
- `pnpm upgrades:sync`：检查赛历全部分站的 FIA 申报与修订，保留历史来源。
- `pnpm upgrades:validate`：校验升级数据、来源哈希和车队映射。
- Codex 每日任务 `f1`：日本时间 09:00，先轻量核对线上版本；无变化直接安静结束。有新内容时由 Codex 自己撰写并核对来源，所有命令设置 `PAID_AI_DISABLED=1`，不调用付费 API。校验通过后上传到线上，并核验版本和受影响页面；冲突重新预检。见 docs/DAILY_UPDATE_NO_PAID_API_2026-10-18.md。

已收录 17 个已赛分站原始申报、187 个逐队逐站升级包分析记录（含 54 个明确无升级声明），以及五个已审分站的 72 项具体改动与已复核解读。其余逐部件几何说明继续整理；尚无来源的未来站保持等待。操作规范与边界见 [UPGRADE_MONITOR.md](docs/UPGRADE_MONITOR.md)。

- 每日部件解读由 Codex 自行撰写并核对来源，用 `PAID_AI_DISABLED=1 node scripts/review-editorial.mjs upgrade <input.json>` 校验签名；每日流程禁止 `upgrades:ai`。
- `pnpm upgrades:ai:test`：校验来源、输出复核、缓存失效和逐站覆盖。
- `pnpm news:sync` / `pnpm news:validate`：收集新闻候选并校验已核验报道。
- 分析方法：[UPGRADE_AI.md](docs/UPGRADE_AI.md)；新闻维护：[PADDOCK_NEWS.md](docs/PADDOCK_NEWS.md)。


## 页面智能助手

线上网页问答已配置并启用 OpenAI gpt-6-luna，本地设置 ASSISTANT_CLOUD_ONLY=true 阻断独立付费调用。生产 D1 是唯一预算权威。访问 `/zh/teams/mercedes/drivers`，顶部「智能助手」或「智能解读本页」打开同一面板。支持已注册的车队/车手/积分/赛果/新闻模块；默认仅当前页面，可明确切换到本站已审核积分和新闻的本地关键词检索。未注册页面、外部全文、实时订阅和向量数据库不自动启用。

- `pnpm ai:check` 仅供单独排查网页助手配置，不属于每日流程；每日任务禁止运行。
- `pnpm assistant:test`：隔离单元检查，无真实模型调用。
- `pnpm exec playwright test tests/assistant.spec.ts`：页面与 API 回归。

配置与边界：[setup](docs/ai-assistant/setup.md)、[architecture](docs/ai-assistant/architecture.md)、[verification](docs/ai-assistant/verification.md)。新增问答的真实生成验证仍受当日共享上限限制；Token 验证成功不等同于新问答已完成真实模型联调。

### 2026-10-17 local fixes

Real `/zh` and `/en` now show the latest confirmed Grand Prix winner intro; `/home` remains the gallery. Intro replays from the existing footer link. Following the user’s 2026-10-17 replacement decision, the current Red Bull winner uses its unchanged official 2026 transparent side image, with arrival → braking → stop. Unmeasured teams/seasons and failed images use text only; DEMO artwork stays separate. Session, skip, deep-link and reduced-motion behavior are retained.

`/[locale]/rules?category=grandPrix|sprint|shortened|tiebreak` is a standalone rules page using the same `data/rules/2026.json` as the local forecast. Exact race countback ties use qualifying evidence next; missing evidence stays unresolved. Source/version and known qualifying gaps: `docs/RULES_2026_VERIFICATION.md`.

`OPENAI_MODEL=` defaults to `gpt-6-luna`. `pnpm ai:check` checks the key, billing confirmation and then read-only model visibility. It never generates an answer or resets the shared 8/day budget. With no `OPENAI_API_KEY`, exit 1 / `missing_key` is expected and the assistant remains unconnected.

Local execution and actual verification evidence: [2026-10-17 fix report](docs/FIX_REPORT_2026-10-17.md), including the remaining desktop photo screenshot difference.

每日流程本地验收：`PAID_AI_DISABLED=1 node scripts/test-daily-no-paid.mjs`。网页助手仍是访客主动调用 Luna；第二步已部署，原 8 次使用量已导入生产 D1；本地已设 ASSISTANT_CLOUD_ONLY=true。额度耗尽拒绝与来源限制已通过，真实成功问答须等自然恢复后验证。完整验收与 CPU 限制见 [部署报告](docs/DEPLOY_VALIDATION_2026-10-18.md)。
