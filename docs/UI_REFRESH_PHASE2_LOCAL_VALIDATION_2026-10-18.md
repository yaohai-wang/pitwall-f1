# 阶段二本地验收：页面与 Free 调用 · 2026-10-18

部署暂停；本报告不代表云端验收。

## 页面

P0–P10 各自已提交；P3 深色。Next.js 与 hosted 使用同一套页面组件，正式数据来自快照/审核记录。hosted 的页面入口和种子数据走静态资源，浏览器渲染，避免原 SSR 整页调用的 47–104ms 本地进程 CPU。代价是首次内容依赖 JavaScript，未验证搜索引擎抓取效果。助手仍关闭。

两边各 60 个页面/语言/尺寸组合（zh/en × 1440/768/390 × 10 路由），HTTP 200，无本地静态资源错误、浏览器异常或整页横向溢出。横向筛选/时间轴内的内容可滚动。Next.js 10 项交互通过（P3 缓存恢复后单独复测）；hosted 9 项通过，线上助手关闭，P9 仅本地 mock 测试，无真实 AI 请求。两边生产构建与 TypeScript 通过。截图与逐条 JSON 在 screenshots/ui-refresh-pages-phase2/{next,hosted} 和 validation/ui-refresh-pages-phase2/{next,hosted}。

## 模拟与 CPU

1,024 次，固定种子，TypedArray、预计算和按 8 次独立 Queue 调用；回测每批 64 次。各车手/车队概率、积分区间和回测与一次性新算法完全一致。旧 50,000 次比较见 FORECAST_FREE_COMPARISON_2026-10-18.md。0/100% 是频率，非确定结论；页面显示有限抽样误差。

本地 Node 24.19 / workerd（hosted 锁文件版本）；原生 D1/Queue 客户端，数据库和队列服务模拟器放在独立 workerd 进程，避免将远程服务的 SQL/队列 CPU 算成应用 CPU。每个任务的处理、校验、模型、序列化、D1 写入、下一任务发送、完成标记全部在计时范围内；没有只计模型循环。操作系统 user+system CPU 累积差值，主线程与整个进程分别记录，Mach 时间基数经过校准。不使用 wall time 或本地 tail 返回的零值。启动初始化单独记录，未做 D1/模拟预热。

最终 706 次完整调用：执行线程峰值 9.081ms；整个应用进程峰值 9.081ms；初始化 2.535ms。原始记录 pipeline-cpu.json。来源响应使用当前已保存快照及目录元数据重放，网络等待不算 CPU。此结果只证明本机这组回归；真实来源尺寸变化、云端 CPU 和 1102 日志仍须第 3 节验证，不能保证任何未来输入都低于 10ms。

| 阶段 | 调用数 | CPU p95 (ms) | CPU max (ms) |
|---|---:|---:|---:|
| start | 2 | 8.486 | 8.486 |
| race-fetch | 26 | 4.289 | 5.548 |
| race-assemble | 12 | 2.689 | 2.689 |
| data | 2 | 2.922 | 2.922 |
| compact | 2 | 2.143 | 2.143 |
| validate | 2 | 7.451 | 7.451 |
| data-hash | 2 | 9.081 | 9.081 |
| prepare | 1 | 7.231 | 7.231 |
| simulate | 128 | 2.223 | 6.473 |
| backtest-prepare | 13 | 6.185 | 6.185 |
| backtest-sim | 384 | 3.312 | 6.157 |
| backtest-finish | 12 | 3.758 | 3.758 |
| row | 34 | 3.065 | 3.556 |
| prediction | 1 | 2.444 | 2.444 |
| snapshot | 1 | 1.571 | 1.571 |
| snapshot-hash | 1 | 7.365 | 7.365 |
| history | 1 | 2.736 | 2.736 |
| status | 1 | 1.491 | 1.491 |
| publish | 1 | 1.995 | 1.995 |
| news-index | 1 | 4.109 | 4.109 |
| news-article | 30 | 2.631 | 3.277 |
| news-merge | 1 | 3.790 | 3.790 |
| news-publish | 1 | 1.569 | 1.569 |
| fia-index | 1 | 7.096 | 7.096 |
| fia-event | 23 | 2.702 | 4.765 |
| fia-check | 23 | 2.596 | 2.933 |

验证包括无变化赛果在模拟前结束且不写版本、重复投递幂等、来源失败保留已发布版本、公开清单不含新闻候选、更新后种子与 D1 数据完整、OpenAI 请求为零。任务状态/重试、发布 compare-and-swap 和每天 1,500 条队列消息上限均在代码中。单条投递、最多三次重试；达到上限停止并记录错误，不升级。

## FIA 与免费来源边界

完整 PDF 哈希曾实测超过 10ms。实际 FIA 地址响应 Range 请求为 HTTP 200，且没有 ETag / Last-Modified，不能可靠分段。最终云端只保存 FIA 目录中的链接与发布日期候选修订（独立 fia-candidates.json），不把元数据哈希冒充 PDF 哈希。Codex 每日任务在候选变化时下载、核验 PDF 的 SHA-256 并撰写。已有审核内容保留真实来源哈希。原站若在链接和目录信息都不变的情况下暗中替换 PDF，云端元数据检查不能保证发现；这是明确的覆盖限制。

只准备一个 Cron 表达式：`7,17,27 * * * *`，07 分赛果；UTC 23:17 新闻、23:27 FIA（日本 08:17/08:27）。其余 17/27 分调用直接结束。wrangler crons 仍为空，队列仅配置未创建。部署前必须检查账户的五个 Cron 总额、队列日用量及权限。

官方限制依据：[Workers limits](https://developers.cloudflare.com/workers/platform/limits/)、[静态资源计费](https://developers.cloudflare.com/workers/platform/pricing/)、[Queues Free](https://developers.cloudflare.com/queues/platform/pricing/)、[CPU profiling](https://developers.cloudflare.com/workers/observability/dev-tools/cpu-usage/)。

未部署、未推送、未改 DNS、未购买套餐、未使用付费 AI。维护数据独立提交 fa78b55，历史模型署名和预算保持。
