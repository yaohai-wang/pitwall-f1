# AI 提示精简验收 — 2026-10-17

## 改动

- 助手统一为「AI 助手 / AI assistant」，页内入口为「问 AI / Ask AI」。头部移除眉标，上下文与已开放的范围按钮合成一行，空状态只保留三个短建议。
- 页内入口仅预填「总结本页」，不会发送。输入框从一行增高到最多五行，超过 1000 字才显示计数；发送 / 取消放在框内，清空只在有对话时出现在头部。保留输入法、Enter、Shift+Enter、Cmd/Ctrl+Enter、焦点回退与请求取消行为。
- 回答以正文为主，来源数量及检索时间收进折叠；提示压缩为一行，加载仅保留原有红灯和「思考中…」。中英文同步精简。
- 冠军页移除观察前的重复标签，将模型边界收进「说明」。无可用分析时隐藏区块；已有且核验通过的历史缓存仍展示，完整原模型署名在说明内，日期简写。
- 升级页保留摘要与全场分析入口，默认展示「开起来有什么不同」「可能的代价」，另三项与详细边界收进「更多」。统一为「AI 推测 · 未实测」，日期简写，精确时间仍保存在 `time` 属性中。
- 方法页的 AI 说明压缩为三句。未改整体布局、配色、字体或动效，切片画廊、车手海报卡和双栏升级面板保持原样。

## 实际验证

| 检查 | 结果 |
| --- | --- |
| `pnpm typecheck`、`pnpm lint` | 通过 |
| `pnpm build` | 通过；按停止 3000 → 构建 → 重启执行 |
| Playwright：assistant / real / ui-audit | 29 通过，1 条真实额度耗尽检查按原条件跳过；未人为耗尽或重置额度 |
| 最终多行高度修正 | 单独复测 composer：中英文、桌面 / 手机、输入法、快捷键、计数与清空通过 |
| `pnpm assistant:test` | 94 项隔离检查通过 |
| `pnpm assistant:web:test` | 18 项模拟 API 流程检查通过，记录见 [API 流程结果](ai-ui-api-flow-check-2026-10-17.json) |
| 中英文 × 1440 / 390 宽度截图 | 24 组对照，共 48 张；浏览器无页面脚本错误 |

更新了原有测试的文案和控件定位，保留安全 / 取消 / 来源 / 语言测试；新增了短预填不自动发送、未开放范围隐藏、输入法回车保护、自适应行高与清空后焦点检查。所有测试回答均为明确标注的浏览器响应样例，不是模型生成。

`src/lib/`、`src/app/api/`、`data/live/` 无改动。助手的发送函数和引用正文渲染函数与修改前逐字一致；`requestOpenAI`、签名上下文、引用校验、共享 8 次预算保持原样。预算文件前后 SHA-256 均为：

```text
66c8d22b181a2392c2d98144f39734d113d6922f355f4c00f8df18bad00e7524
```

## OpenAI 接入状态

### 首次界面验收（密钥写入前）

本地检查结果：`OPENAI_API_KEY` **没有**；`pnpm ai:check` 返回 `missing_key`，`billingConfirmed: true`、`configured: false`、`networkCalls: 0`。模型配置保持 `gpt-6-luna` / Responses API。尚不能确认账户模型访问或真实回答可用，本轮真实生成调用为 **0**，没有重置或写入每日预算。

已打开 [OpenAI 密钥管理页](https://platform.openai.com/api-keys)。聊天中披露的凭据未回显、未写入文件或提交；建议撤销后，由用户将新密钥填入 `.env.local`。填写后需重启 3000、运行 `pnpm ai:check`，再按本轮已授权范围验证本页与联网各一次，总计最多两次，不另行消耗额度。

官方接口参考：[Luna 模型](https://developers.openai.com/api/docs/models/gpt-6-luna)、[API 快速开始](https://developers.openai.com/api/docs/quickstart)。官方文档与模拟流程检查不替代本账户的真实接入验收。

### 后续真实接通 — 日本时间 22:15

用户随后明确授权代填密钥。已仅写入被 Git 忽略的 `.env.local`（权限 `0600`），重启 3000；未将密钥写入源码、文档、截图或提交。只读 `pnpm ai:check` 返回 `model_available`、`keyPresent: true`、`billingConfirmed: true`、`configured: true`。

实际通过浏览器发送两次，均为 HTTP 200 / `supported`：

- **本页模式**：回答梅赛德斯第 1、578 分、11 胜，与保存快照一致；来源折叠中显示积分原始地址和数据时间。
- **联网模式**：实际完成 OpenAI 原生搜索，返回梅赛德斯官网两处来源、两条正文引用；来源折叠包含检索时间，未提供发布日期时如实标注。此次命中了车队官网，并非问题字面指定的 Formula 1 官网，不能据此承诺检索总能严格命中特定站点。

本轮实际使用 **2 次**，当日剩余 **6/8**，`blocked: false`。之前磁盘记录为上一 UTC 日的 8 次；新日由原有请求逻辑正常换日计数，没有手动清零、改写预算或自动重试。密钥配置后的真实联调记录优先于上方“首次界面验收”状态。

浏览器脚本错误为 0；检查 16 个客户端脚本，密钥匹配数为 0。证据：[真实请求与来源](ai-assistant/openai-live-2026-10-17.json)、[本地配置检查](ai-assistant/openai-local-config-check-2026-10-17.json)、[本页截图](screenshots/ai-connected-2026-10-17/page_only-390.png)、[联网截图](screenshots/ai-connected-2026-10-17/web-390.png)。同目录保存了两种模式的 1440 和 390 宽度截图，共四张。

## 查看结果

- 正式本地预览：[围场新闻](http://127.0.0.1:3000/zh/news)。
- [改前 / 改后对比页](http://127.0.0.1:4175)，可切换中英文和桌面 / 手机；文件为 [index.html](screenshots/ai-ui-simplify-2026-10-17/index.html)。
- 原图与清单：[改前](screenshots/ai-ui-simplify-2026-10-17/before/manifest.json)、[改后](screenshots/ai-ui-simplify-2026-10-17/after/manifest.json)。包含助手空状态、回答、未接通、冠军页、全场升级分析、单项升级效果。
- 空状态 / 回答图使用浏览器测试响应；未接通来自实际配置，页面分析来自已核验缓存。媒体不是在线服务已接通的证据。
- 重开对比页：`node scripts/review-ai-ui.mjs`；重新截图：`node scripts/capture-ai-ui.mjs`（需要本地 3000 服务与 Playwright Chromium）。

仅本地修改与提交；未部署、未推送、未改 DNS、未购买服务。
