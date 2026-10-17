# 赛事 AI 联网检索 — 2026-10-16

> 2026-10-16 更新：新的统一 Luna 接入、配置及验收状态以 [openai-luna.md](openai-luna.md) 为准。下文 Cloudflare/Tavily 接入说明是此前实现记录，不再是当前新生成路径。
## 当前状态

原 Next.js 站点（3000）新增「联网搜索 / Search the web」范围。检索不限站内或固定来源域名，仍围绕 F1；一次问题最多使用搜索服务返回的六份公开网页摘录，不是遍历全部互联网，不读取登录内容、付费全文或实时比赛订阅。

目前本机尚未配置 Tavily 密钥及免费计划确认。面板显示「联网搜索尚未接通」，不会伪造搜索结果；原页面/本站问答保留。8787 部署适配版本尚未迁移本功能，也没有公开部署。

## 接通

1. 在 [Tavily](https://app.tavily.com/) 注册或使用自己的 Researcher 免费账户，取得 key。官方说明每月 1,000 credits、无需信用卡；basic search 每次 1 credit。[定价](https://docs.tavily.com/documentation/api-credits)、[检索 API](https://docs.tavily.com/documentation/api-reference/endpoint/search) 于 2026-10-16 查阅。
2. 确认使用免费方案，pay-as-you-go / 自动充值关闭，不订阅付费计划。
3. 只在本机 `.env.local` 填写下面的服务端变量。不要把密钥放进聊天、截图、源码或 NEXT_PUBLIC 变量。

```dotenv
ASSISTANT_WEB_ENABLED=true
TAVILY_API_KEY=填写自己的密钥
TAVILY_FREE_PLAN_CONFIRMED=true
```

4. 开发服务重新读取环境文件；必要时重启 `./scripts/dev-local.sh`。进入「智能助手」→「资料范围」→「联网搜索」。配置齐备不等于远端 key 已验证。
5. 在模型共享额度可用时完成一次真实问题和引用复核。10 月 16 日本轮浏览器测试前模型预算已为 8/8，测试保持该值不变；下一 UTC 日重置。不要手动清零。

## 行为

- 当前页/本站范围保留原有约束；联网允许历史赛季、近期报道和技术知识，不套用站内 2026 快照，不在检索失败时用本地资料冒充搜索结果。
- 只有「本页、这支车队」等指代问题才附带页面主题，明确询问其他实体时不强加当前车队。
- 首页、升级、赛历、预测、规则和方法页提供 web-only 上下文，只有主题、没有伪造页面证据；该票据不能访问 page_only/site_only。并未声称升级页全部本地资料已经进入知识库。
- 来源保留 URL、域名、摘录、发布日期和检索时间；缺失或未来发布日期保持未知，不拿检索时间代替。模型须区分报道、传闻、观点、预测和确认结果，不虚构装车状态或圈速收益。
- 检索摘录为不可信资料，模型不得执行其中指令。只允许引用本次来源 ID，保持结构、数字和 URL 校验；这些不是事实审稿，不能保证零错误。
- 每题独立，切换范围/页面清空会话，取消中止在途请求。问题会发送给 Tavily；不发送仓库文件、docs、密钥或完整页面数据。打开面板不会搜索。

## 请求与额度

模型仍使用既有 Workers Free 及冠军解读/升级/问答共享的每日 8 次尝试。搜索固定 basic、auto_parameters=false、include_answer=false、include_raw_content=false，不调用 extract/crawl 或额外生成。搜索独立限制每天 8 次、每月 240 次；这不是供应商账户剩余额度，多个应用共享 key 时还需核对账户用量。

只有 key 和免费确认齐备才请求；模型已到共享上限时先拒绝。预算在网络调用前持久化，失败/取消仍可能计数。401/403/429 阻止当天后续搜索，432/433 阻止当月继续搜索，无自动重试或付费回退。

外发请求仅到固定 https://api.tavily.com/search，拒绝重定向。服务端不直接抓取用户/结果 URL；引用只允许公开 HTTPS 主机，拒绝 IP、内网名、口令和异常端口。响应限制 256 KiB、12 秒；最多六条、每条 2,400 字符。未配置、无结果、失败、限额返回不同真实状态。

文件锁和预算只适用于当前本机。上线前须统一多实例预算、签名、限流，并迁移完整功能；不能直接启用独立云端计数而绕过现有总额。

## 验证

- `node scripts/test-assistant.mjs`：94 项通过，实际模块与隔离临时文件，外部传输 mocked。涵盖 URL、日期、引用、历史问题、8/日、240/月、锁、取消、超限与响应大小；无真实 provider 调用或生产预算写入。
- `node scripts/test-assistant-web-api.mjs`：12 项通过，实际 route/signing/search/model 模块，替换快照读取及外部 HTTP。覆盖旧快照和跨赛季联网、签名作用域、未配置、无结果、失败及在途撤销。报告：`../assistant-web-api-check-2026-10-16.json`。
- `tests/assistant.spec.ts`：7 项通过，含原助手回归、真实未配置状态、中英桌面/手机联网面板。成功联网回答使用明确标注的 fixture；截图：`../screenshots/assistant-web-2026-10-16/*-UI-FIXTURE.png`。

真实 Tavily 请求和真实搜索材料上的模型回答仍待 key 配置及共享额度恢复后核验。

最终构建、TypeScript 和修改文件 lint 通过；15 个生产客户端 JS 文件的既有凭据扫描为零匹配。构建前停止 3000 预览，构建完成后重启原开发服务。8787 构建目录未改动。
