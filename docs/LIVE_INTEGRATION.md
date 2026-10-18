# Real data and Workers AI integration

Updated 2026-10-13 UTC. Local-only implementation; no site deployment and no plan upgrade.

## Data pipeline

- Provider: [Jolpica-F1](https://github.com/jolpica/jolpica-f1/blob/main/docs/README.md), Ergast-compatible JSON endpoints.
- Fetch 2026 driver standings, constructor standings, schedule, complete race results and sprint results. Follow pagination with limit 100, merge races split across pages, and identify the application with a custom User-Agent.
- A local collector (`pnpm data:sync` / `pnpm data:watch`) writes an atomic `data/live/snapshot.json`. The watcher checks hourly while running. Frontend requests never fetch upstream or run simulations.
- First successful collection: round 17, 23 season drivers, 11 constructors, 17 completed races, 6 sprints. Driver and constructor totals matched collected race plus sprint points at verification time.
- Pages show acquisition time and round. A failed collector update or snapshot older than two hours is visibly marked as saved data. Last valid real snapshot is retained; demo fixtures cannot replace it.
- Currently 2026 only. Unexpected season, mismatched standings cutoffs, future results, invalid results and duplicate drivers reject the update. A mid-weekend inconsistent snapshot also keeps the previous successful version.
- News routes show factual result briefs and official team-news links, not invented technical articles. Verified FIA/constructor upgrade submissions remain a separate content-ingestion gap.

## Numerical forecast

`src/lib/live/model.ts` computes 1,024 simulations in bounded batches with a recorded seed and model version. It uses recent finishing ranks with exponential decay 0.86 and a shrunk non-finish rate. Each event produces a complete field ordering. Both car results contribute independently to constructor totals; constructor title probabilities are not sums of driver probabilities.

The latest completed race supplies the future lineup. All season entrants keep their accumulated points, including replacement drivers outside that lineup. Current constructor standings are authoritative starting totals, preserving constructor-specific adjustments. Remaining scheduled race/sprint events are simulated with full-distance points and no fastest-lap bonus. Forecast points intervals are 5th–95th percentiles. Sampling error is one standard error in percentage points; it is not model uncertainty. A zero observed title count does not establish impossibility, and all observed title wins do not establish certainty.

Race countback resolves tied points using each finishing position in order. Any exact race-countback tie is recorded as unresolved rather than randomly assigning a champion; the 2026 qualifying-countback fallback is not yet modelled. In the initial run, both unresolved shares were zero. Rule source: [FIA 2026 Section A, Issue 03, A2.1.4 and A2.2](https://www.fia.com/system/files/documents/fia_2026_f1_regulations_-_section_a_general_provisions_-_iss_03_-_2026-06-25.pdf).

Experimental assumptions: full-distance races, no new penalties, no points for simulated non-finishers, fixed future lineup, no weather, track-specific pace, shared failures, or development adjustments. This is an explainable baseline, not a calibrated professional forecast.

Walk-forward validation starts after five races and uses previous results to predict the next race winner. Initial 12-race check: Brier 0.8482 and log loss 2.1494, versus uniform 0.9545 and 3.0910. This checks race-winner discrimination on a small sample, not championship-probability calibration. Saved forecast history starts at collection time; no retrospective invented chart.

## Official cars

See [OFFICIAL_ASSETS.md](OFFICIAL_ASSETS.md). All 11 teams use separately verified official source imagery. No recolouring, generated substitute branded as official, or downloaded third-party media. Remote loading failure shows an unavailable state. Copyright stays with the source owners; no commercial licence or affiliation is claimed.

## Cloudflare Workers AI

- User selected Cloudflare's free allocation after initially choosing local-only commentary.
- Verified in the account dashboard: Workers **Free** is the current plan. Created the user-approved `PITWALL Local Workers AI` token with only Workers AI Read/Edit on one account. Credentials are stored only in ignored `.env.local` with mode 0600; no secrets are sent to the browser or written in this document.
- Model: `@cf/qwen/qwen3-30b-a3b-fp8`, using [Cloudflare REST inference](https://developers.cloudflare.com/workers-ai/get-started/rest-api/). No OpenAI key or paid fallback.
- AI interprets statistical output and source-backed upgrade mechanisms. Authoritative scores and probabilities remain program-rendered. The AI receives selected public facts/qualitative model context, never credentials in the prompt.
- A strict JSON schema plus runtime checks separate interpretations, require valid source IDs, and reject numerical claims in prose (the sport name F1 is allowed). Output is rendered as escaped React text. Universal claims about all simulated outcomes are removed; model limitations come from program-owned assumptions. Invalid output is saved only to ignored local diagnostics and never published.
- One bilingual generation per data-hash/model/prompt-version key, reused across language changes and page refreshes.
- `pnpm ai:sync` generates once; successful data synchronization also attempts commentary. No publicly callable write/charge endpoint.
- Persistent UTC-day budget: at most 8 attempts/day, shared across features: 1,200 output tokens per championship request or 3,200 per upgrade batch, with a single-process filesystem lock. HTTP 429/403 stops further attempts that day. Refreshes use disk cache and cost no requests. Cache files are under ignored `data/live/ai/`.
- Cloudflare's current allowance is 10,000 Neurons/day/account, resetting at 00:00 UTC. Other apps share that allocation. Workers Free stops over-limit usage; Paid accounts may bill beyond it. The local confirmation flag records the verified Free plan; do not switch the account to Paid expecting this flag to enforce Cloudflare billing. [Pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/).

## Operations

```sh
pnpm dev                 # website
pnpm data:sync           # one upstream collection + model + cached AI analysis
pnpm data:watch          # hourly while this local process is running
pnpm ai:sync             # generate or return cached analysis
pnpm test                # real-mode browser/data regression
node scripts/test-ai.mjs # validation tests, no API use
```

Demo remains isolated behind `DATA_MODE=demo`; the preserved original suite runs with the same variable against a demo-mode dev server. The site defaults to real data. Local atomic files are used in this desktop prototype; multi-host deployment needs durable shared storage, a managed queue and authentication, and is not included here.

## Actual AI validation

Workers AI REST authentication and inference succeeded. Initial Llama output failed Chinese/JSON quality checks and was not published. Qwen produced bilingual JSON. After allowing the legitimate sport name F1 in the numeric-claim validator and removing a universal claim, one grounded interpretation was accepted. The final UI displays program-owned model limitations. Four remote attempts were used; a subsequent `pnpm ai:sync` returned `cached` with zero additional calls. No token appears in output or screenshots.
