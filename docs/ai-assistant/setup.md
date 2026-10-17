# Cloudflare Workers AI 页面助手

> 2026-10-16 更新：新的统一 Luna 接入、配置及验收状态以 [openai-luna.md](openai-luna.md) 为准。下文 Cloudflare/Tavily 接入说明是此前实现记录，不再是当前新生成路径。
本地地址：<http://127.0.0.1:3000/zh/teams/mercedes/drivers>。顶部「智能助手」打开面板，不触发模型。「智能解读本页」预填总结问题，由用户发送。英文跟随 `/en/`。

## 运行

```sh
./scripts/dev-local.sh
pnpm ai:check
pnpm assistant:test
pnpm exec playwright test tests/assistant.spec.ts
```

Node 不在 PATH 时，`dev-local.sh` 会使用已有 Codex Node runtime。其他命令需将同一 runtime 的 `node/bin` 加入 PATH。

只在服务端 `.env.local` 保存：

- `CLOUDFLARE_ACCOUNT_ID`、`CLOUDFLARE_API_TOKEN`：沿用现有配置，不使用 NEXT_PUBLIC。
- `CLOUDFLARE_WORKERS_FREE_CONFIRMED=true`：仅在确认为 Workers Free 后设置。不会自动验证或修改套餐。
- `ASSISTANT_ENABLED=true`：启用入口和 API；false 不影响原页面。
- `ASSISTANT_SITE_ENABLED=true`：允许用户明确切换到本地公开资料检索。
- `ASSISTANT_ORIGIN=http://127.0.0.1:3000`：浏览器使用的精确源，备用端口须同步修改。默认相同值；不信任转发头推导任意域名。

模型固定 `@cf/qwen/qwen3-30b-a3b-fp8`。Next.js 服务端直接调用 Cloudflare 官方 REST API，无需创建或部署一个公开 Worker。没有 OpenAI 付费 API、付费回退或升级套餐动作。

## 额度

Cloudflare 官方文档：每账户每天免费 10,000 Neurons，00:00 UTC（日本时间 09:00）重置；Workers Free 超额失败。项目保留更保守的每天 **8 次尝试**，冠军解读、升级批次和页面问答共用 `data/live/ai/budget.json` 与 `generation.lock`。问答输出最多 1,000 tokens，输入问题最多 1,200 字符、证据最多 6 条/16,000 字符。打开面板和本地检索不消耗模型调用。

本地次数不是账户剩余 Neurons。其他应用可能共用账户额度；`ai:check` 不伪造账户余额，也不生成回答。调用失败仍占一次尝试；403/429 会阻止当日后续生成。不清零预算，不自动重试。进程异常留下 lock 时先确认无生成任务，再人工处理，不能盲目删除运行中的锁。

## 状态

- 服务未配置：核对服务端变量、免费计划确认；不能用假回答替代。
- 当日上限：继续使用已有缓存，等下一 UTC 日；不会自动生成新问答。
- 版本变化/过期：刷新页面再打开助手，获取新签名上下文。
- 资料不足：默认不扩大范围；可由用户选择本站资料。
- 实时/最新：没有实时订阅。已存快照过期时不把它当成当前状态。

参考：[REST API](https://developers.cloudflare.com/workers-ai/get-started/rest-api/)、[模型](https://developers.cloudflare.com/workers-ai/models/qwen3-30b-a3b-fp8/)、[免费额度](https://developers.cloudflare.com/workers-ai/platform/pricing/)（2026-10-15 检查）。

## 联网搜索

用户于 2026-10-16 要求扩大资料范围。原助手保留，新增「联网搜索」选项；免费检索 key 配置和未完成的真实联网验收见 [web-search.md](web-search.md)。Cloudflare 的模型凭据不能代替搜索服务凭据。
