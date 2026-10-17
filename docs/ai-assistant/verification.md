# 验证记录 — 2026-10-15（日本时间）

## 外部连接与额度

- 真实访问 Cloudflare `/user/tokens/verify`：HTTP 200、success=true、Token active。
- 沿用 `.env.local` 已有 Workers Free 确认，未修改套餐、未新建资源。
- `pnpm ai:check` 记录于 `artifacts/ai-assistant/2026-10-15/connection-check.json`；不输出凭据。
- 冠军 `ai:sync` 返回 cached；升级生成器返回 cached / 28；现有冠军缓存与当前快照哈希和输出 schema 匹配。
- 当日共享预算已在本轮前用完（2026-10-15 UTC，4 次）。实际 chat API 返回 daily_limit，预算未改变。没有清零或绕过预算。
- **新问答生成器没有完成真实模型生成联调**。Token 有效和历史解读可读不能代替这一步。下一 UTC 日恢复预算后需人工发送一条真实问题，复核内容、来源和时间。无自动安排的额外调用。

## 已执行验证

- `pnpm typecheck`：通过。
- `pnpm lint`：初轮发现 React effect/ref 使用问题，已修复后通过；最后的中文标签/滚动调整再验证记录见日志。
- `pnpm assistant:test`：36 个隔离检查通过，网络 transport 使用显式 mock；不改真实预算。检查已注册模块、积分差、比赛筛选、未知页面、跨会话/篡改 token、版本、来源域、伪造引用、数字/HTML/链接、体积、未配置、限额、损坏预算、429 和无付费回退。
- `node scripts/test-ai.mjs`：通过（无网络）。
- `pnpm upgrades:ai:test`：28 条已复核解读、187 组分站车队包验证通过（无网络）。
- `pnpm exec playwright test tests/assistant.spec.ts`：5 项通过，桌面 1440×900、手机 390×844，真实页面入口/上下文/API拒绝/额度阻断；正常回答、上游失败和在途取消的 UI 使用明确测试 transport。
- `pnpm build`：通过，Next.js 16.4.0，包含两个助手 API；未部署。
- 扫描当时 59 个生产/开发浏览器 JS 文件：未找到配置中的 Token 或 account ID。凭据文件权限保持 0600。

完整原站回归首次发现中文入口含英文缩写，违反项目现有纯中文 UI 测试，改为「智能助手」「智能解读本页」，未放宽断言。期间 iCloud 将源码和数据改为 compressed,dataless 占位文件，后续导航发生超时；请求本地下载后对受影响项复测，结果追加于下方。不将这些超时报告为通过。

## 截图

目录：`artifacts/ai-assistant/2026-10-15/`，已实际打开检查。

- `closed-desktop.png` / `closed-mobile.png`：真实助手关闭后的页面。
- `open-desktop.png` / `open-mobile.png`：真实页面上下文和面板。
- `daily-limit-real-api.png`：真实本地接口额度阻断。
- `insufficient-real-api.png`：真实本地接口拒绝跨赛季问题。
- `answer-UI-FIXTURE.png` / `unavailable-UI-FIXTURE.png`：真实浏览器截图、显式测试回答/失败响应，画面带 fixture 说明，**不是云端生成证据**。
- `before-desktop.png` / `before-mobile.png`：初次截图只捕获到 Suspense 加载外壳，不能作为完整页面视觉对照，不据此宣称前后像素一致。

未验证：实体手机软键盘、多实例、数据库/RLS、向量检索、实时订阅、新问答真实模型质量。纯文本校验不能保证事实绝对正确。

## 技能与工具

使用现有 Playwright/本机 Chromium，不安装新依赖。没有 Figma 文件/Frame，未访问 Figma，也未上传素材。

- `.agents/skills/emil-design-eng/SKILL.md`，SHA256 `ffbe68e6007fb42cb8149f089b400a1ca007d59ba23e8948e2be4476f3175939`。
- `.agents/skills/redesign-existing-projects/SKILL.md`，SHA256 `a75d547d04595fe97a5d377dddf145d029d51487a4f2a0a5a9d3b532ca3b84cd`。
- `.agents/skills/review-animations/SKILL.md`，SHA256 `6ff590d29e436766135aa3d137be1fac2a867165c7257fc315b189361f1873af`。新增面板无动画；无动画变更项，未改原赛车/升级动画。

## 后续复测

- 全量 27 项回归已执行到第 24 项：22 项通过，1 项中文标签检查失败后已修正文案，1 项导航因本地源码/数据 dataless 而超时；余下项目未完成。主动停止本轮挂起的测试进程，保留原开发服务器。
- `brctl download` 对 57 个相关占位文件分别请求下载，命令均返回 0，但关键 snapshot.json / layout.tsx 仍显示 dataless，不能把请求下载成功当作文件已恢复。
- Finder 工具报告 Mac 已锁屏且无法自动解锁；需要用户解锁并确保 F1 文件夹已下载，之后再执行最终 lint、typecheck、助手 5 项及全站回归。
- 最后的中文标签、焦点返回和滚动微调尚未在完整回归中重新验证。之前通过的生产构建与 59 文件密钥扫描来自这几项微调之前，不能视为最终全量验收。
- 当前本地服务对关键页的探测超时，原因仍受 iCloud 文件可用性限制。代码和文档已保存；尚未满足上线条件。


## 最终结果（文件恢复后）

- iCloud 的异步本地下载后来生效；关键源码和 snapshot.json 已恢复可读。无需继续操作 Finder。
- 最终 `pnpm lint`、`pnpm typecheck`、`pnpm build` 均通过；见 lint.log、typecheck.log、build-final.log。
- 最后 10 项复测全部通过（41.3 秒）：助手 5 项、完整双语检查、筛选/导航历史、标题、海报焦点和 1440/768/390 像素页面巡检。见 retest.log。
- 结合前轮通过结果，本次 27 个浏览器用例均已分轮通过；不是宣称第一次整轮无失败。中文标签已修正，后续的 iCloud 超时已恢复并复测。
- 最终客户端密钥扫描见 client-secret-check.json，零匹配；`.env.local` 仍为 0600。项目预算仍为 4 次，没有新增真实模型生成。
- 新问答的云端生成联调、向量数据库、实时订阅和公网多实例上线验收仍未完成；前述相应限制继续有效。

## 调用上限调整 — 2026-10-15

按用户要求，将冠军解读、升级分析、页面问答共用的项目每日上限从 4 次提高到 8 次；同步修改连接检查、方法页、配置说明和测试边界。此前 4 次上限相关结果是历史验证记录。

实际 `pnpm ai:check`：localDailyLimit=8、attempts=4、remaining=4、blocked=false、Token active。保留真实预算文件，没有清零计数或消耗新生成调用。免费计划确认、403/429 阻断、各功能 token 上限均保持原有保护。45 项隔离检查通过，包括第 5 次、第 8 次允许以及第 9 次阻断；模型传输使用 mock。

## 原站助手恢复 — 2026-10-16

用户在 8787 部署预览中发现助手入口消失。该预览的 ASSISTANT_ENABLED=false，云端与本地共享预算尚未接通；此前视觉恢复不能视为功能完整迁移。重新启动原 Next.js 项目于 3000，使用既有服务端配置及共享文件预算，默认体验地址恢复为 http://127.0.0.1:3000/zh/teams/mercedes 。未改页面设计、未复制密钥到部署项目、未启用第二套 AI 预算。

只读连接检查确认 Token active。浏览器打开「智能助手」，签名上下文接口 200、configured=true；随后完成一次真实免费模型问答，chat HTTP 200、status=supported，返回来源 team-mercedes。答复中的 578 分、第一名和 11 胜与已保存快照逐项吻合；面板保留快照时间及非实时提示。共享当日计数从 4 增至 5，blocked=false；未重置预算，没有额外模型重试。浏览器页面异常为零。

证据：`../assistant-restoration-check-2026-10-16.json` 与 `../screenshots/assistant-restored-2026-10-16/mercedes-zh.png`。这完成了原本地问答的一次真实生成联调，不能代替生产多实例、线上免费额度及域名验收。8787 的 AI 仍未启用；上线前必须迁移完整功能，不能再把该预览称为原站全部功能已恢复。

## 2026-10-17 configuration-only check

`pnpm ai:check` returned exit 1 with `status:missing_key`, `keyPresent:false`, `billingConfirmed:true`, `configured:false`, `model:gpt-6-luna`, `modelAvailable:null`, `networkCalls:0`, `generationTested:false`. This is the expected incomplete-connection state. No real answer was generated, no provider availability claimed, no AI budget file written/reset. Filling a valid server-side key remains necessary; billing is already authorized. After filling it, run the read-only model check, then the one authorized real page answer within the shared 8/day allowance.

The checker follows [OpenAI Retrieve model](https://developers.openai.com/api/reference/resources/models/methods/retrieve), retrieved 2026-10-17: GET `/v1/models/{model}`. This checks account visibility, not successful Responses/web-search generation. `OPENAI_MODEL` selects the requested server model, default `gpt-6-luna`. Mock tests exercise gates and HTTP failure states without real network requests.

填写 key 后需要重启本地生产服务，使新环境变量生效，再运行只读 `ai:check` 和已授权的一次真实页面问答验收。计费确认已经授予，不需要重新确认。


## OpenAI Luna 真实接通 — 2026-10-17 日本时间 22:15

用户明确授权代填其提供的密钥。仅修改本地 `.env.local`，保留其他配置，文件权限 0600 且被 Git 忽略。重启 3000 后，`pnpm ai:check` 返回 `model_available`，当前账户可访问 `gpt-6-luna`；计费确认保持 true。此记录取代前文未填写密钥时的接入状态。

经真实浏览器页面（无 transport mock）分别发送本页、联网问题各一次，两次本地接口均返回 HTTP 200 / `supported`。本页结果为梅赛德斯第 1、578 分、11 胜，与快照对应字段一致，附 1 个积分来源。联网实际完成搜索，附 2 个梅赛德斯官网来源和 2 条正文引用；检索日期在折叠内，缺少发布日期时未猜测或替代。浏览器页面错误为 0。仅验证这两次返回，不能推广为所有问题的事实准确性或特定站点命中保证。

实际消耗 2 次，2026-10-17 UTC 当日预算为 attempts=2、blocked=false，剩余 6 次；此前磁盘记录属于 2026-10-16，由既有逻辑正常换日，没有手动重置或重试。未更改 requestOpenAI、签名上下文、引用校验和预算规则。16 个客户端 JS 文件扫描未发现密钥。

记录：[openai-live-2026-10-17.json](openai-live-2026-10-17.json)、[openai-local-config-check-2026-10-17.json](openai-local-config-check-2026-10-17.json)。真实截图：[本页桌面](../screenshots/ai-connected-2026-10-17/page_only-1440.png)、[本页手机](../screenshots/ai-connected-2026-10-17/page_only-390.png)、[联网桌面](../screenshots/ai-connected-2026-10-17/web-1440.png)、[联网手机](../screenshots/ai-connected-2026-10-17/web-390.png)。密钥不在记录或截图中。
