# 真实官方车开场：交付与验收 — 2026-10-17

本轮执行用户明确批准的 `INTRO_REAL_CAR_2026-10-17.md`，替代原 A1；其余步骤 0、修改 1、3、4、5 的完成记录见 [原修复报告](FIX_REPORT_2026-10-17.md)。本报告和新视频代表当前开场；原 A1 截图仅作历史记录。

## 已完成

- 官方红牛 2026 侧视原图：3392×746、RGBA、alpha 0–255，1,048,267 个全透明像素。只引用 `official-assets.json` 的原始 `carUrl`，不保存官方图片、不重绘、不重新上色、不水平翻转。核验和 SHA-256 见 [原图记录](validation/intro-real-car/official-image.json)。
- 按用户更正：车头向右，从左外侧驶入并向右停车；速度线向左，重刹时右侧车头下压 0.8°。单一 GSAP 时间线在 3.2 秒停稳，随后文字顺序出现。不存在多角度漂移或实拍动作声明。
- 水平静态模糊副本与清晰原图交叉淡化，轻微刹车光和尘，原图 alpha 遮罩内高光、接地阴影与微弱反射。动画只改 transform/opacity；车身 will-change 在完成后清除。
- 轮轴位置来自 alpha>=128 下轮廓的圆拟合（近似测量，方法和误差写入 metadata），不贴旋转轮。桌面宽 70vw、手机 92vw，停稳后鼻翼与尾翼完整。
- 删除 `68d310f` 的 11 个 SVG 车文件及旧元数据。真实模式不请求旧 AI 帧、`car-side.webp` 或 `raceway.webp`。未知队/赛季、没有正赛冠军、图片失败/超过 2.5 秒时仅显示文字入口。DEMO 素材及帧配准保持原样。
- 保留同会话免播、随时跳过、重播、点车/按钮进入、语言切换不重播、深链接、reduced-motion 和站内关闭动效。真实开场使用黑色擦除进入首页。
- 新增/修改主要文件：`RealIntro.tsx`、`real-intro.css`、`Intro.tsx`、`art-manifest.ts`、`intro-official-metadata.json`；同步 `AGENTS.md`、`PRODUCT_SPEC.md`、`README.md`、`ASSET_MANIFEST.md`。

## 实际检查

| 检查 | 实际结果 |
|---|---|
| `pnpm typecheck` | 退出 0，通过 |
| `pnpm lint` | 退出 0，通过 |
| `pnpm build` | 退出 0，通过；按流程停 3000 后构建，随后启动生产预览 |
| 开场与修复专项 | 10 项通过；包含跳过/会话/重播/点车、双语/reduced-motion/深链接、失败与持续挂起请求触发超时、原图与素材隔离 |
| 最终 `pnpm test` 全量 | **37 通过、1 超时、1 跳过**，共 39 项，退出 1 |
| 全量唯一超时项单独复核 | `real UI uses one language across names, prose and navigation while preserving filters`：1 项通过（3.6 秒），退出 0；未改页面或用例超时上限 |
| 真实 AI | 未生成；缺少 key；`ai:check` 零网络调用 |

全量超时项在多页双语流程达到既有 60 秒上限；单独复核通过不能改写全量失败，因此**不宣称全量全部通过**。跳过项为“实际每日额度已用尽”的保护性测试：保存的预算不属于当前 UTC 日期，不满足用例前置条件；未通过消耗或重置额度制造条件。

首轮开场测试一次在包含冷启动的 10 秒等待窗口内未完成；单独复现正常，等待上限改为 20 秒。首轮全量测试 36 通过 / 2 失败 / 1 跳过：原有 UI 测试在历史导航后命中隐藏旧页节点，或在语言切换完成前读取内容/焦点。只补测试的可见节点限定、导航/水合等待；不改常规页面实现。单独复核两项已通过，最终全量结果如上。

`ai:check` 实际退出 1：`missing_key`、`configured:false`、`modelAvailable:null`、`networkCalls:0`。模型为 `gpt-6-luna`，计费授权已确认；不发起真实生成。预算原文件 SHA-256 仍为 `66c8d22b181a2392c2d98144f39734d113d6922f355f4c00f8df18bad00e7524`。CLI 显示当天有效计数不等于写入/重置旧预算文件。

## 视频和阶段截图

实际浏览器录制，无图片替代界面。桌面视频 7.76 秒，手机 8.00 秒，均为 VP9/25fps 的 Playwright 录制文件；这是录制帧率，不是页面帧率测量。桌面 1440×900，手机 390×844；两段视频完整播放至文字和按钮出现。阶段截图通过私有捕获开关暂停真实时间线，不代表另一套动画。

| 内容 | 桌面 | 手机 |
|---|---|---|
| 完整视频 | [desktop.webm](screenshots/intro-real-car/desktop.webm) | [mobile.webm](screenshots/intro-real-car/mobile.webm) |
| 驶入 | [arrival](screenshots/intro-real-car/desktop-arrival.png) | [arrival](screenshots/intro-real-car/mobile-arrival.png) |
| 重刹 | [braking](screenshots/intro-real-car/desktop-braking.png) | [braking](screenshots/intro-real-car/mobile-braking.png) |
| 停稳 | [parked](screenshots/intro-real-car/desktop-parked.png) | [parked](screenshots/intro-real-car/mobile-parked.png) |
| 文字 | [text](screenshots/intro-real-car/desktop-text.png) | [text](screenshots/intro-real-car/mobile-text.png) |

录制后已以 `PITWALL_INTRO_CAPTURE=false` 重启 3000 普通生产预览；`?stage=far` 不再暂停，正常到达 ready，will-change=auto，页面错误和生成请求均为 0，见 [普通预览核验](validation/intro-real-car/normal-preview.json)。

截图、原图 URL、自然尺寸、停稳边界和页面错误记录见 [捕获记录](validation/intro-real-car/capture.json)。复现脚本：`scripts/capture-real-intro.mjs`；需要本地生产服务设置 `PITWALL_INTRO_CAPTURE=true`，以及匹配的 Chromium/FFmpeg。此工作站使用已装 Chromium 1243；旧 FFmpeg 1011 不支持当前 Playwright 所需 VP9，已将免费 1013 工具放入忽略的 `tmp/pw-video.nosync`，未修改系统缓存。录制时设置 `PLAYWRIGHT_BROWSERS_PATH=$PWD/tmp/pw-video.nosync` 和 `PLAYWRIGHT_CHROMIUM_EXECUTABLE`。

## 本地提交

- `1c7383e`：官方原图核验及用户替代决策。
- `fb41867`：官方车开场、从左向右更正及删除 A1 车帧。
- `ae551b1`：开场验证与既有导航测试时序稳定，录制脚本。
- 本报告、视频和截图作为独立交付提交；没有 remote/push。

## 边界和待确认

- 未部署、未推送、未改 DNS、未购买套餐、未重置额度。`RealPages.tsx`、常规全局样式、官方素材配置及真实数据未因本轮新开场修改；原切片画廊、海报卡和双栏升级面板保留。
- 当前只有红牛官方开场图做过透明度和轮轴核验；冠军变为未测量车队时降级为文字，不借车。
- 60fps 是实现目标，未作真机帧率承诺；Playwright 视频也不是 60fps 性能测试。未实测物理手机。
- 有效 API key 仍缺失，真实问答未验收，界面保持未接通。
- **到此停止，等待用户查看视频/截图并确认观感；确认前不修改其他页面。**
