# Stage one progress

2026-10-13: Inspected empty workspace (not a Git repository). Existing references and product instructions preserved. No application or prior changes to overwrite.

Plan: Next.js App Router/strict TypeScript, next-intl, GSAP opening state machine, shared team templates, fixed demo repository, responsive poster visual language, original layered illustration assets. Implement opening → gallery → team → upgrades first, then news/drivers/standings/forecast/rules/methodology. Verify production build, types, lint, and actual browser interaction/screenshots at 1440×900, 390×844 and 768px.

Data: fictional DEMO season only. Real mode must show an unavailable state until a verified adapter exists. No live AI or calibrated probability model claimed.

Assets: reference images are development-only. Generated car and background assets are being prepared separately. Team-specific final art and consistent multi-angle animation frames may remain explicit art gaps.

## Implemented

- Next.js 16.4.0 / React 19.3.0 / TypeScript 5.9.3, next-intl 4.14.9, GSAP 3.15.0, Recharts 3.10.1, Tailwind 4.3.3; exact resolution in pnpm lockfile.
- Original painted raceway and transparent car; eight generated 2D angle frames; 3.2-second approach/drift/settle state machine and 420ms brush entry transition. Same-tab session memory, replay, skip, reduced motion, static language switch, keyboard entry and image fallback.
- Ten configured team slices aligned into one side-profile car composition; hover/focus expansion, mobile scroll snap, quick text selector and four working action links.
- Shared team overview, upgrades, team news and driver pages. Global article and driver detail routes. Complete 20-driver / 10-constructor demo standings, independent labeled demo forecast views, rule categories and methodology.
- Ten normalized part hotspots in the same 3:1 image canvas, equivalent button list, URL-based part/race/package filters, provenance and explicit missing-record state. No fabricated measured gains.
- Source content, fictional fixtures, typed provenance/contracts, team/art configuration, zh/en message catalogs, offline local assets and named driver-card fallbacks.
- Language context and filter preservation, persistent locale cookie, site motion preference, semantic navigation and responsive 390/768/1440 layouts.

## Validation observations

- Initial production build passed. Browser QA found a cropped gallery car and a pre-hydration image-error race; both corrected.
- Initial suite: 9 passed / 1 failed (pre-hydration fallback). The corrected fallback test subsequently passed, including invalid-route 404 and browser error checks.
- Real-mode production smoke test on temporary port 3001: unavailable state present, team gallery absent, no fictional driver/result substituted. Temporary server stopped after validation.
- No Three.js/R3F/WebGL/model assets or rotateY usage found in application code or direct dependencies.
- Original art files total approximately 1.1 MB; local font about 110 KB. This is the asset budget, not a measured transfer total or Lighthouse score. No FPS/Lighthouse performance claim is made.
- Final regression/build results appended below after completion.

## Remaining scope / unpassed visual requirements

1. The neutral original car is color-varied across teams. Team-specific real-season livery artwork has NOT been completed. Every page labels the illustrative status; no official asset authorization is implied.
2. Eight generated angle frames are usable for the demo, but silhouette and baseline consistency is provisional; manual registration and transition cleanup are still needed for production art approval.
3. Current demo results, lineups, reporting and forecasts are fictional fixed data. Real winner/standings/calendar/news/upgrades ingestion, persistence, source reconciliation and scheduled jobs are stage two.
4. Numerical title simulation, calibrated uncertainty, historical forecast snapshots, backtesting, server-side AI, cost controls and deployment are stage three. Simulation count is explicitly zero.
5. No real CAD, part measurements, before/after comparison assets or driver portraits are provided. The selected-part overlay is a 2D location guide only.
6. Automated mobile swipe coverage uses pointer gestures and scroll-snap checks in Chromium, not physical iOS/Android hardware. Safari and low-end-device animation smoothness are not yet measured.
7. Only one DEMO season is available. The season control truthfully exposes that single choice; no unavailable real season is fabricated.

The application is a usable local stage-one prototype with explicit final-art gaps, not a production live-data launch.

## Final QA fixes

- Corrected GSAP stage-seek screenshot mode to execute state/frame callbacks, so the saved drift screenshot reflects the actual turning frame and state rather than a transform-only seek.
- Corrected React Strict Mode double-effect initialization: the first entrance is no longer mistaken for a repeated session visit.
- Persisted locale preference via cookie for root routing; added a mobile-accessible motion switch in the footer; sanitized unknown component query values.
- Added a local SVG favicon and the Next.js smooth-scroll routing attribute.
- A subsequent build/lint run exposed macOS iCloud eviction of dependency files (hidden,compressed,dataless on @tailwindcss/oxide/index.js). Reinstalled the locked dependency set into node_modules.nosync with the standard node_modules symlink; used the same pattern for .next. The native Scanner export was rechecked and is a function. Stale generated caches remain as ignored .icloud-backup.nosync directories. Source files were not relocated or replaced.
- One regression attempt during dependency eviction timed out on mobile interaction. Locale-root test also exposed the Strict Mode issue above. Final checks rerun after both causes were addressed.

## Final verified result — 2026-10-13

| Check | Result |
| --- | --- |
| pnpm install --frozen-lockfile | Passed after local cache recovery |
| pnpm typecheck | Passed, exit 0 |
| pnpm lint | Passed, exit 0, no warnings |
| Production build (Next.js 16.4.0) | Passed, compiled in 3.9 seconds; TypeScript and page generation passed |
| Playwright regression | **11 passed**, one worker, approximately 1 minute |
| Browser smoke | Chromium 153.0.8010.12; four representative routes HTTP 200; zero page/console errors; zero unexpected request failures; no document overflow |
| Real-mode isolation | Passed: unavailable UI, no demo gallery/results |
| Screenshots | 28 genuine browser PNGs in docs/screenshots; desktop 1440×900, mobile 390×844, tablet 768×844 |

Browser smoke details: docs/browser-smoke.json. Test source: tests/pitwall.spec.ts. Final screenshots include corrected four-stage opening frames, gallery default/focus, team overview, upgrade detail, news, drivers, standings, championship, rules, English views, phone/tablet pages and phone opening. Old exploratory home-mobile.png is retained; home-390.png is the final regression capture.

Local preview is running at http://127.0.0.1:3000/zh?replay=1 and http://127.0.0.1:3000/zh/home . No deployment, remote push, paid subscription or API-key use occurred.

Final visual pass: adjusted the phone opening car to fit the viewport so neither wing is cropped. Re-ran the production build and browser smoke/capture after this CSS-only adjustment; both passed. The 11-test suite above covers the unchanged interaction logic. No production FPS, full WCAG audit or Lighthouse claim is made.

## User-requested visual polish — 2026-10-13

- Centered shared native select values using equal side padding; custom chevrons occupy a separate layer. Desktop and mobile labels/controls have consistent spacing and height.
- Removed the repeated full-width demo ribbon and URL-storage helper copy. A compact, visible DEMO link remains on desktop/mobile and opens the methodology page; full disclosures remain in source details. Removed redundant AI-service commentary from ordinary article and upgrade copy, preserving uncertainty and lack of measured gains.
- Applied restrained shared car color grading, wheel-contact shadows, surface grain and lower-background transitions. The technical illustration uses subtle asphalt texture rather than a conflicting track horizon; image geometry/hotspot coordinates are unchanged.
- New visual evidence: docs/screenshots/polish/; computed alignment, balanced padding, visible demo badge, zero overflow at 1440/768/390 and page-error results in docs/visual-polish-checks.json.
- Validation: typecheck and lint passed; final production build passed. Three focused Playwright regressions passed (upgrade URL/history/locale and hotspots, mobile/tablet overflow and swipe, missing-asset fallback and route/browser errors). Visual smoke reported zero page errors and no overflow; native filters have centered text and balanced padding at all three sizes.

## Real data + official liveries + Workers AI (2026-10-13 UTC)

- Default real mode added alongside the isolated DEMO. Connected Jolpica's 2026 complete paginated schedule, standings, races and sprints. Verified R17, 23 season entrants, 11 constructors, 17 races, 6 sprints; standings points reconciled against result totals.
- Official F1 livery URLs verified for all 11 teams. Real pages bypass all demo hue rotation. Added graceful failed-image state and fixed failure-before-hydration handling.
- Added source timestamps, stale-cache state, real standings, real roster profiles, result briefs, future calendar, and evidence-aware upgrade empty state.
- Added deterministic 50,000-simulation experimental driver/constructor forecasts, points intervals, sampling error, reproducible seed and 12-race walk-forward evaluation. Exact unresolved race countback remains explicitly tracked; qualifying fallback not yet simulated.
- Cloudflare Workers Free verified in UI. With explicit action-time approval, created PITWALL Local Workers AI token scoped to Workers AI Read/Edit on one account, saved to ignored .env.local, chmod 0600. No token recorded in chat, docs or screenshots.
- Workers AI Qwen3 REST response successfully generated bilingual commentary. Invalid/overconfident drafts were not published. Cached response validated and rendered; model constraints remain program-owned. Four provider attempts used today; subsequent generation calls and UI language switches consumed zero additional requests.
- Local hourly collector running in this development session. Not an OS service: restarting the computer requires pnpm data:watch again. No deployment, plan upgrade, or paid fallback.
- Validation: six real-mode browser/model regression tests passed; an additional cached-AI/bilingual/secret-isolation test passed. AI validator unit checks passed. Typecheck, lint, production build passed.
- Visual checks: 1440px and 390px, five key routes at each width, all 11 official images successfully loaded after lazy-load scrolling, no horizontal document overflow, no browser page errors. Screenshot evidence in docs/screenshots/live; JSON report docs/live-visual-checks.json.
- Details and limitations: docs/LIVE_INTEGRATION.md and docs/OFFICIAL_ASSETS.md.

## Original layout restoration, portraits and daily upgrades — 2026-10-14

- User explicitly chose the original strip/poster layout. Reused Gallery and the existing hero, driver-card, driver-profile, action-dock and upgrade-layout classes; real data remains isolated from DEMO. Backed up touched source/docs in `.backups/before-portraits-original-layout.tgz` because this directory has no Git repository.
- Added all 23 verified official driver portrait references, including a labeled 2025 archive photo for Tsunoda; photos appear in the original posters, profiles and result/standing rows. Failed images retain accessible name/initial fallbacks.
- Restored the original two-column component explorer with URL-preserved race/part filters, bilingual evidence, paper reading pane and development timeline. Official reference image uses component buttons without guessing technical hotspot coordinates.
- Enabled Codex heartbeat `f1`, daily at 09:00 Asia/Tokyo. It updates only data/docs, preserves the approved layout, and stays quiet without actionable changes. Collected 17 official PDFs across all 23 scheduled rounds; no source errors in the final pass. Singapore's five changes and eight explicit no-update declarations are reviewed; 16 historical document summaries remain pending.
- User identified a too-short composite car during the restoration. Removed the fixed 900px width; desktop/tablet car width now equals the measured gallery width, restoring all eleven strips. Mobile retains the original horizontal strip-scrolling composition. Default, hover and keyboard-focus screenshots saved.
- Validation: TypeScript passed, ESLint passed, production build passed, all 10 real-mode Playwright tests passed. Data validator passed (23 checks, 17 documents, 5 entries, 8 no-update declarations). Fifteen browser route/viewport combinations at 1440/768/390 passed with zero page errors, zero overflow and zero broken images; reduced-motion transition is 0s. At desktop/tablet, gallery/car widths are 1344/1344 and 724/724. Evidence: `docs/restored-layout-checks.json`, `docs/screenshots/restored/`. No public deployment, remote push or paid service.

### 2026-10-14 — Front-wing reference and named upgrade locations

- Preserved the original slices/posters and upgrade explorer's outer layout. The eleven upgrade diagrams now embed official front/three-quarter track reference photos, revealing the front-wing planes hidden in the previous side-profile assets.
- Added simultaneous named markers for all verified changes at the selected event, subtle 3.4s region breathing, keyboard selection, static unverified component locators, and reduced-motion support. An unavailable image shows a named fallback and no floating annotations.
- Calibrated percent coordinates against each original photo canvas; disclosed occluded rear areas and reference-photo vs event-fitment limits. Markers and source briefing share the same source-hash validation and race/team filters.
- Reviewed China's FIA submission: seven changes and six explicit no-update declarations. Twelve verified changes across China/Singapore now have calibrated locations; fifteen historical documents still await review.
- Validation: production build, typecheck, lint, evidence validation and all 12 Playwright tests passed. All eleven original photo URLs loaded in the final browser pass; desktop/mobile views had no horizontal overflow. Final photo/dimension results in `docs/upgrade-marker-checks.json`; desktop/mobile captures in `docs/screenshots/upgrade-markers/`. Backup: `.backups/before-upgrade-markers.tgz`.

### 2026-10-14 — Race-by-race upgrade predictions and real paddock stories

- Added plain-language bilingual AI effect sections within the existing upgrade reading panel: possible driver feel, mechanism, suitable conditions, trade-offs and how to verify. All 17 published events × 11 teams have package-level records (187 total; 54 explicitly report no new updates). Six unreported future events stay pending. Package reasoning is attributed to Codex, with reusable mechanism explanations and source-specific classifications; it is not misattributed to Cloudflare or a numerical simulation. Detailed geometry notes beyond the 12 China/Singapore entries remain a separate backlog.
- Generated 12 item-level bilingual drafts through the existing Workers Free model in three shared-budget calls, then source-reviewed and simplified them. Original drafts are retained privately; only reviewed, hash-matched output reaches the browser. Cache-only verification made no further call. Numerical gains/probabilities remain unchanged.
- Split `/news` and team news into editorial stories, while `/results` and team results hold race classifications. Migrated driver history links, added results navigation, and replaced the homepage story section's race summaries with actual news in the existing composition. Eight source-verified bilingual stories now cover driver/team developments; no-match team pages show an honest empty state. Filters draw all eleven teams from the real season snapshot.
- Added a bounded metadata collector and review workflow for news. Initial malformed voting-page metadata was excluded as non-news; the final collector pass succeeded with zero errors, preserving all eight reviewed stories. Publication dates, partial-public-text limitations, attribution and original links are retained.
- Extended heartbeat `f1` in-place to upgrade packages, reviewed detail analysis and paddock news, preserving the 09:00 Asia/Tokyo daily cadence, thread destination, quiet-when-unchanged behavior and data/docs-only design restriction.
- Production build, typecheck, lint, evidence validator, AI content/cache checks and news validator passed. The full 15-test real-mode Playwright suite passed; a subsequent dedicated seven-marker mobile check found and fixed label overlap, with focused regression verification. Final QA covered 1440/768/390 widths, no page errors or horizontal overflow, and all eleven team filters. Evidence: `docs/upgrade-ai-news-checks.json` and `docs/screenshots/upgrade-ai-news/`. Backup: `.backups/before-upgrade-ai.tgz`.

## 2026-10-14 — Complete language consistency

- Localized all real-page UI headings, shell branding/navigation, news summaries/tags, results, all current driver/team/race/circuit display names, technical labels, AI interpretation, disclosures, metadata and missing-page copy. The source records, numerical model, cache keys, IDs and hashes remain unchanged; localization triggers no remote AI calls.
- Preserved the original slice gallery, poster cards and technical panel composition. Adjusted Chinese badge/strip type sizes and made the existing menu available at tablet widths for longer English labels; menu links wrap and retain keyboard controls.
- Daily news/upgrade runbooks now reference LOCALIZATION.md, requiring complete Chinese/English editorial fields.
- Verification: 32 desktop route/language checks with source disclosures expanded; 28 phone/tablet route/language checks without mixed-language text or overflow; news language-switch round trip retained both filters. Four responsive menu/keyboard checks and both localized missing-page checks passed. Existing test run passed 15 cases, with the last request interrupted by iCloud offloading; after local file downloads that case plus the new language regression passed (17 cases covered across runs). TypeScript and ESLint passed. Final production build outcome recorded below. Evidence: localization-checks.json, localization-mobile-checks.json and screenshots/localization/.
- Final `pnpm build` passed after the responsive menu adjustment (production compilation, TypeScript and static-page generation).

## Daily maintenance — 2026-10-15

Daily data-only maintenance checked all 23 events (17 unchanged source hashes; six not published), added sixteen source-reviewed Japan component descriptions and reviewed AI interpretations, refined seven Japan packages, and added two verified bilingual team/driver news reports. Evidence/AI/news validators, typecheck, lint and fourteen local bilingual desktop/mobile checks passed. Four free-provider attempts were used; cache and browsing checks used none. Original source, design, figures and probability model remain unchanged. Fourteen historical submissions still need full individual-detail review. Detailed audit: docs/DAILY_2026-10-15.md.

## 2026-10-16 — Daily evidence and online deployment preparation

Completed source review of 14 round-16 component changes, updated seven team package analyses, rechecked four no-update teams, and added four bilingual paddock stories. Totals are 42 reviewed component analyses, 187 packages and 14 news articles; 13 historical detail reviews remain. Daily evidence: docs/DAILY_2026-10-16.md.

User subsequently authorized public deployment with online updates and confirmed f1.youkai-ou.com. Prepared an isolated Cloudflare version in hosted/, with persistent revision storage, protected editorial publication, source collectors, and automatic page refresh. Original presentation is retained. Production build, typecheck and local publication/browser/restart checks passed. No public deployment, DNS change, paid plan or production cron has occurred. The existing forecast's measured CPU requirement exceeds Workers Free; hosting cost choice and additional Cloudflare authorization are pending. See docs/CLOUD_DEPLOYMENT.md.

## 2026-10-16 — Restore the preview and verify actual navigation

After the earlier validation, rebuilding dist while Wrangler remained active left its asset index stale: three CSS files and roughly 32 scripts returned 404. Restarting restored the original design. This was a preview regression after the earlier screenshots, not loss of the source design.

The new interaction checks also exposed two Vinext/Vite runtime issues: incorrect namespaces from merged dynamic-import chunks, and empty route trees on consecutive prefetched catch-all navigations. Added a build-only compatibility transform for the two imports and disabled default Link prefetch; clicks still use client navigation. No UI components, CSS, image assets or bilingual content were changed. Gallery, real-page, upgrade-explorer/stage and both main style files were verified byte-identical to the original Next project.

Final production build, TypeScript and changed-file lint passed. The final browser run passed 46 route/viewport checks plus two interaction scenarios: zh/en home, driver posters and upgrade panels at 1440/768/390; other main route types in both languages; keyboard gallery navigation, team tabs, named upgrade hotspots, language switching and reload with race/part preserved. Zero asset failures, console errors, page errors or horizontal overflows. Hotspot interaction waits for its client boundary to hydrate before clicking. Evidence: `preview-restoration-check-2026-10-16.json`, `screenshots/preview-restored-2026-10-16/`.

Build entry now refuses to overwrite dist while port 8787 is listening. Verified both active/stopped port behavior and an injected CSS 404 detection. Existing local publication checks now also fail on static resource and console errors. Required workflow is stop → build → restart → verify; do not overwrite the verified running build. See CLOUD_DEPLOYMENT.md. This restores the local preview only; no production deployment or domain change occurred.

## 2026-10-16 — Public web search scope for the local F1 assistant

Added an explicitly selected, signed web scope in the original assistant panel. Server-side Tavily basic search can supply up to six public web excerpts across domains, with publication/retrieval dates, original links and provider attribution. Historical/latest questions no longer inherit the local 2026-only/stale-data restriction in this scope. Unregistered local-evidence pages such as the upgrade explorer get a web-only topic context, not invented page evidence. Original layout and existing page/site Q&A are retained.

Search requests are fixed to the provider endpoint, with no arbitrary server URL fetch, bounded responses/timeouts, no automatic retry or paid fallback, and a persisted 8/day plus 240/month search limit. The existing shared model cap is unchanged. Search failures never substitute local snapshots. Context validation, source IDs, prompt-injection handling, cancellation and post-generation revocation checks remain in place.

Validation: 94 isolated module checks, 12 isolated API-flow checks and 7 browser cases passed; actual search/model transports in success cases are explicitly mocked. Typecheck, changed-file lint and production build passed; 15 production JS files had no existing credential matches. Browser test budget assertions preserved the existing 8/8 real counter. Stopped the original preview before building, then restarted it at 3000.

Live Tavily verification is NOT complete: no search key or free-plan confirmation is configured. The UI displays the disconnected state. User must provide their own free-plan key locally, then real retrieval/answer verification can run when the shared model allowance is available. No public deployment, account creation, paid plan, or changes to the hosted/8787 copy. See docs/ai-assistant/web-search.md.

## 2026-10-16 — OpenAI Luna for new AI generation

User selected OpenAI and then specified Luna for all website models. Pinned all new page/web Q&A, race commentary and upgrade-detail generation to gpt-6-luna through a shared Responses client. Native web search replaces the active Tavily path and displays provider URL annotations as clickable inline citations. Preserved the existing panel, strip gallery, poster cards and upgrade explorer. Fixed a web-only page context initialization race found by production-browser testing.

Existing shared eight-attempt daily lock/budget is retained without reset. Missing API key or billing confirmation stops requests before quota reservation. No retries or fallback model. Cached historical analyses retain original attribution: verified both the championship commentary and all42 reviewed upgrade records remain readable, plus187 race packages unchanged. Daily automation prompt now follows Luna configuration while retaining schedule and scope.

Validation:94 isolated module checks,18 mocked API-flow cases,42 reviewed upgrade records/187 packages, six assistant browser cases (one real-cap case skipped because the key is absent; isolated cap tests pass), four targeted real-page regressions. Typecheck, changed-file lint and production build passed;15 browser bundles checked without existing credential matches. Initial build environment/cache failures were resolved before final preview restart. Real budget remains8/8. All external success answers in this turn are mocks; no OpenAI charges or actual generations, no public deployment or pushes. Server3000 runs the final production build;8787 remains the separate earlier adapter. Setup and pending live acceptance:docs/ai-assistant/openai-luna.md.

## 2026-10-16 — Luna activation approved; API key pending

User explicitly requested activation after the billing/8-per-day disclosure. Set OPENAI_BILLING_CONFIRMED=true in local configuration; retained gpt-6-luna, all assistant flags, the shared usage counter and original UI. Recorded authorization so it is not requested again. Project and current process lack an OPENAI_API_KEY; no provider call was made. Discovered and suggested OpenAI Developers for secure account/key setup; it was available but not installed/connected at the time of this check. Restarted the existing3000 production preview without rebuilding. Same-day budget remains8/8; next permitted date rollover is2026-10-17 at09:00 Asia/Tokyo.

## 2026-10-17 — fix plan execution (A1 / B2)

Established local Git baseline and separate commits for fixes 1–5. Restored the real latest-GP winner intro and session/replay/reduced-motion paths, authored a 10-frame original Red Bull SVG pack with neutral per-season/team fallback, registered DEMO frames, added the standalone bilingual rulebook and shared verified 2026 scoring/countback configuration. Collected real qualifying evidence with explicit gaps, retained official standings/results and historical AI attribution. Added OPENAI_MODEL and read-only model availability diagnostics; missing key keeps AI disconnected. Recorded B2 official-image decision in documentation only.

Production build, typecheck and lint passed. Full real-mode test run: 35 passed / 1 real-cap case skipped by the budget safety condition (the saved budget belongs to the previous UTC day; key also absent). Final seven fix-specific tests passed after caption correction. Actual stage/rule/mobile screenshots saved under screenshots/fix-2026-10-17/. Independent baseline comparison: all six geometry/style checks match and five PNGs match exactly; desktop upgrade-photo pixels still differ despite unchanged source/geometry/styles, so no claim of complete pixel identity. Full evidence and limitations: FIX_REPORT_2026-10-17.md. No deployment, remote/push, paid AI calls, subscription changes or budget reset. The saved Oct 16 8-attempt budget remains byte-identical.


## 2026-10-17 — official real-car intro replaces A1

User explicitly replaced A1 with INTRO_REAL_CAR_2026-10-17.md and corrected travel direction: the unchanged official nose-right car enters from left and moves right. Verified 3392×746 RGBA with transparency before implementation. Removed the A1 SVG pack; real-only GSAP arrival/braking/settle, text-only failure/timeout/unknown-team fallback, alpha-masked sweep and restrained reflection. DEMO and routine page designs remain unchanged.

Typecheck/lint/build passed; ten fix/intro tests passed. Final full suite: 37 passed, 1 timed out (existing bilingual multi-page flow at 60s), 1 skipped (actual-budget safety prerequisite). The timed-out test separately passed in 3.6s; do not label the full run all green. Navigation/focus test timing was stabilized without editing page implementations. Desktop/mobile full videos and four-stage screenshots: screenshots/intro-real-car/. Verification: INTRO_REAL_CAR_VERIFICATION_2026-10-17.md. No AI calls, budget reset, push or deployment. Stop here for user visual confirmation.

## 2026-10-17 — selected UI studies integrated locally

After phase-one review, the user selected A3, refined entrance, fluid OFF and B5 five lights, then added B1/B2/B3/B4/B6. Integrated the official portrait behind the official left-to-right car, moving-border entrance, strip focus, poster light/planar tilt, frosted sticky navigation, feature borders, five-light pending states and heading word reveals. Preserved original strip/poster/upgrade structures, shared live data, filters, source years and DEMO intro. Each selected item has a separate local commit. No fluid runtime or new dependency enters the formal site.

Typecheck/lint/production build passed. Full real-mode browser suite: 44 passed, 1 safety-skipped. Final seven focused checks after border/navigation refinements: six passed, one hit the official car CDN timeout and therefore the expected text-only fallback; the isolated portrait-failure case then passed in 1.4s. Keep both logs, without claiming that focused run was all green. Eight final 25fps videos decode and play; desktop/tablet/mobile intro checks pass, with no viewport overflow or fluid canvas. Capture pages report no browser errors or broken visible images. Actual AI remains disconnected; saved budget SHA-256 remains 66c8d22b181a2392c2d98144f39734d113d6922f355f4c00f8df18bad00e7524. B5 assistant waiting footage uses browser transport interception, never a model call.

Review: http://127.0.0.1:4174/; formal local build: http://127.0.0.1:3000/zh?replay=1. Media: docs/screenshots/ui-refresh-integrated/. Report: docs/UI_REFRESH_PHASE2_2026-10-17.md. No deployment, remote push, DNS/config changes, paid calls or budget reset. Stop for visual review.
