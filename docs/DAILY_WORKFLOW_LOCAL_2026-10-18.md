# 每日更新第一步：本地交付 · 2026-10-18

阶段二第 1、2 节已提交 a49f9cf，之后才实施本次每日流程改造。维护任务的数据和证据单独在 fa78b55 中。本次没有部署、推送、DNS 修改、--publish、套餐购买或付费 AI 请求；线上助手未开启。

## 实施内容

- `PAID_AI_DISABLED=1` 在请求模型前、取得文件锁前、预算读取/写入前直接拒绝；data:sync 与同步解释入口跳过文字生成。采集和数值模拟仍可单独运行。网页助手不继承每日命令进程的这个开关。
- 现有 heartbeat `f1` 已通过应用工具更新，保持 ACTIVE、原任务和日本时间 09:00。先 GET 授权的轻量维护清单；比较快照、新闻候选和 FIA 候选指纹。无变化立即安静退出，不读 PDF/写作/截图/通知。来源错误单独记录，仅新故障报告。
- 有变化才读取完整线上版本；保存 ignored daily-source.json 并使本地数值快照与线上一致。赛事解读绑定线上 hash、modelVersion、simulations，不用另算的本地结果替代。
- Codex 自己撰写、核对来源；`review-editorial.mjs` 只校验已经写好的 JSON 并记录作者、审核时间和输出哈希。新记录使用 codex-reviewed，历史 Cloudflare/Luna 的原始署名/草稿不改；数字、收益、错误来源、被改写的审核输出继续拒绝。
- 当前快照没有对应解读时，中英页面显示“解读待更新 / Commentary pending”。FIA 目录显示修订但 PDF 尚未核验时，上一版资料不当成当前申报展示；原始已核验数据保留在存储中。
- 发布脚本默认仅校验；上传另外要求 F1_DAILY_PUBLISH_ENABLED=1 和正确令牌，且预检保存的线上版本仍须一致。这个开关尚未启用；第二步经确认后才配置。已核验未上传的记录保留 pending 状态，不会在以后启用上传时被无变化分支遗漏。
- 相同内容不新增版本；D1 清理分六次独立调用，保留 live 与最近二十个发布版本，旧作业/无引用 blob 有七天宽限。AI budget 表不在清理范围。新闻每天在日本 09:00 前采集一次；Cron 仍未启用，账户总数核验留到部署。
- AGENTS.md、README、UPGRADE_MONITOR、UPGRADE_AI、CLOUD_DEPLOYMENT 和 hosted 镜像说明已更新。正式输入文档也保留在仓库。

## 实际验证

- `PAID_AI_DISABLED=1 node scripts/test-daily-no-paid.mjs`：OpenAI 请求 **0**；预算文件逐字不变。离线“无新内容”分支 **1 次摘要请求、22.9ms、0 PDF、0 写入**。有变化的线上快照分支用明确的 mock 校验，未上传。
- 发布校验：23 站 / 17 来源 PDF / 72 部件条目 / 54 明确无更新 / 187 车队分站包 / 17 新闻均通过；76 个待发布文件只完成校验。
- workerd + D1 + Queue 完整离线回归 **718 次调用**，请求执行线程最高 **7.633ms**，整个应用进程最高 **8.067ms**。含旧版清理测试，live 版本未变、过期孤立 blob 被清理。OpenAI 请求 0；D1 的非零预算夹具仍为 7，未增加或重置。计时范围/局限沿用阶段二验收说明，不是云端日志。
- Next.js 与 hosted 构建、TypeScript 通过；正式源码 lint 均无错误（排除构建、临时文件和原型归档），hosted 有十二条远程图片/默认导出提示。Next.js 11 项 UI 检查通过（其中 P10 因两个测试进程争用 trace 文件，输出目录分离后单独通过）；hosted 10 项通过，P9 在线助手仍关闭。
- 解读待更新中英、1440/390、两套页面共 8 张截图，无浏览器错误或整页横向溢出；维护接口未带令牌的 GET/POST 都返回 401。

证据：validation/daily-no-paid-2026-10-18.json、validation/daily-pipeline-2026-10-18.json、validation/daily-pending-pages-2026-10-18.json、screenshots/daily-no-paid/。阶段二完整 120 个布局组合及新旧概率/区间对比见 UI_REFRESH_PHASE2_LOCAL_VALIDATION_2026-10-18.md、FORECAST_FREE_COMPARISON_2026-10-18.md。

## 保留的边界

尚未做线上新内容上传、真实 Cron、域名、云端 CPU 日志、统一 D1 助手预算或真实联网问答。这些都属于用户暂停的部署/第二步。FIA 云端只能检查目录元数据；目录不变的 PDF 暗改无法保证发现，不能将候选指纹说成 PDF 内容哈希。Mac 未运行时文字更新顺延。

自动化行为参考 [OpenAI 官方 scheduled tasks 文档](https://learn.chatgpt.com/docs/automations?surface=app)。此次仅更新已有任务，没有给其他任务发送消息。
