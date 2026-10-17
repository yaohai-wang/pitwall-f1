# OpenAI Luna — 2026-10-16

用户选择 OpenAI，并要求所有模型统一 Luna。网站所有新模型调用固定为 `gpt-6-luna`：页面问答、联网问答、赛事概率的文字解读、逐部件升级分析。数值概率仍由本地统计程序计算。统一定义位于 `src/lib/ai/config.mjs`，前端不能提交模型名称或外部服务地址。

## 当前真实状态

代码已接入 Responses API；本机 OPENAI_API_KEY 为空，OPENAI_BILLING_CONFIRMED=true。未向真实 OpenAI API 发送请求，未产生 API 费用，未宣称真实 Luna 回答已验证。3000 为原 Next.js 本地站点；8787 托管适配版尚未移植新助手，公网尚未部署。本次保持原有切片、海报、升级页结构与样式。

## 启用

在本机 `.env.local` 中设置（不要把 key 发到聊天或写入 NEXT_PUBLIC 变量）：

```dotenv
OPENAI_API_KEY=你的项目密钥
OPENAI_BILLING_CONFIRMED=true
ASSISTANT_ENABLED=true
ASSISTANT_SITE_ENABLED=true
ASSISTANT_WEB_ENABLED=true
ASSISTANT_ORIGIN=http://127.0.0.1:3000
```

仅在网站所有者明确接受单独计费的 API 使用后设置计费确认。用户在得知 API 按量计费和每日八次限制后，于2026-10-16明确要求启用，现已设置计费确认 true，无需再次确认费用。密钥仍为空，因此尚不能真实调用。`pnpm ai:check` 只读本地配置与额度，不请求 API 或打印密钥；配置缺失时返回非零退出状态。设置后需重启预览服务；真实验证还须有剩余每日额度。按量计费取决于实际 tokens 与搜索调用，项目的次数限制不是美元硬限额；建议在 OpenAI 项目中配置预算提醒。

## 资料与引用

联网范围由已签名 scope 开放，直接使用 Responses `web_search`，无需 Tavily key。按问题检索公开网页，不限制为本站或固定域名清单，也不承诺读取整个互联网、登录内容或付费全文。请求限定 F1 主题，语言跟随中文/英文页面，优先一手资料，归属传闻与观点，区分推测和实测。

强制搜索，最多两次工具调用；仅接受已完成的搜索与完整响应。引用来自 API 的 url_citation annotations，验证网址、索引及重叠，在回答中渲染可点击引用。不会把模型自述当作原文摘录，不会伪造网页发布日期：来源卡只标检索时间和“未提供发布日期”。结构校验不等于逐句事实已由人工复核；用户可点来源判断。无引用、截断、拒绝、异常地址或调用失败不发布为已来源支持的回答。

仅当前页面和本站范围不开放搜索，沿用已有证据 ID、数值与语言约束。所有模式保留签名上下文、同源检查、会话限流、取消、错误反馈与请求后版本复核。

## 用量、历史分析和发布边界

所有生成调用共用现有 `data/live/ai/generation.lock` 与 `budget.json`，每日最多八次尝试，UTC 零点（日本时间九点）按日期重置；迁移不清零。发送前预留额度；失败、超时或取消可能仍计入。无自动重试、跨模型回退、套餐修改；401/403/429 停止本日继续尝试。拒绝损坏预算。单机文件锁不适用于多台公网实例，部署前须改为可靠共享预算。

请求固定官方 API 地址，禁止重定向，store=false，单请求超时55秒、响应最多512KiB。输出：页面问答1000、赛事解读1200、联网问答2000、升级批次3200 tokens。新升级草稿仍必须逐条对照来源复核、保留原稿、记录真实复核人和最终输出哈希后发布。历史42条部件分析与187条每站分析不改署名或内容；证据一致时仍展示已核验历史内容，不把旧回答冒充 Luna 输出。每站包分析原有的 Codex 作者署名也保留。

## 官方依据（实际查阅）

- [GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna)：API 名称、Responses、联网工具支持。
- [Web search](https://developers.openai.com/api/docs/guides/tools-web-search)：原生检索、明确可点击的引用、公开检索范围限制。
- [API pricing](https://developers.openai.com/api/docs/pricing)：Luna 和搜索按 API 规则计费，不能沿用此前“免费模型”的声明。

## 验收

接口测试使用隔离临时目录与模拟 HTTP，不接触真实预算或付费 API；见 `assistant-openai-api-check-2026-10-16.json`。实际生成尚待密钥、计费确认和剩余额度。

本轮最终验收：94 项隔离模块检查、18 项 OpenAI API 流程检查通过；42 条已复核部件缓存与187条分站包验证通过。原浏览器助手6项通过，1项真实日额度测试因缺密钥跳过（每日额度拒绝已在隔离接口测试覆盖）；另4项实际页面回归覆盖赛事解读、移动端、旧模型双语缓存、分站/部件分析。模拟回答截图清楚标注 UI-FIXTURE，不是实际 Luna 输出。类型检查、修改文件 lint、生产构建通过；15份浏览器 JS 包未发现已有凭据。生产预算保持8/8，未重置或新增调用。

生产构建最初遇到本机 Turbopack 子进程启动错误；移开派生缓存并使用完整 Node PATH 后构建成功。旧缓存留在 `.next.nosync/cache-before-luna`，源代码与数据未因此改动。构建前停止3000预览，最终构建后以 `next start --hostname 127.0.0.1 --port 3000` 重启，再做浏览器验收；验收后没有覆盖构建。修复了升级页首次注册上下文时资料范围初始化的时序问题；引用使用原面板配色和下划线，支持键盘焦点。

每日维护自动化 f1 已更新为新生成用 Luna，仍要求密钥与计费确认；保留原时间、范围和静默通知规则，禁止重置用量或冒充模型署名。

## 启用授权 — 2026-10-16

用户明确回复“帮我启用一下”。已设置本机计费确认，不改模型或共享额度。检查仅报告密钥存在性：项目与当前进程均未配置 OPENAI_API_KEY，未请求或复制其他项目的凭据。仍需通过安全配置提供密钥。

### 2026-10-17 configuration update

`OPENAI_MODEL` now controls the server-side model, defaulting to `gpt-6-luna` when empty. `pnpm ai:check` gates a read-only GET model query on both a key and billing confirmation. Actual run: missing key, billing already confirmed, no provider requests, generation untested. The interface remains unconnected. Existing historical model attribution and the saved shared budget are preserved; no real acceptance generation was attempted. See verification.md.
