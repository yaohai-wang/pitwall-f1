# Daily F1 upgrade monitoring

User authorized daily updates on 2026-10-14. Codex heartbeat `f1` is ACTIVE in this chat, every day at 09:00 Asia/Tokyo. The task runs locally in `/Users/youkaiou/Desktop/F1` and publishes validated editorial data to the authorized `https://f1.youkai-ou.com`. No plan purchase or upgrade was made. Local scheduled execution requires this project and the Codex host to be available.

## Runbook (current decision, 2026-10-18)

The existing `f1` task stays at 09:00 Asia/Tokyo. Every command uses `PAID_AI_DISABLED=1`. Daily prose is authored directly by Codex; no metered model APIs, no budget resets and no generator/check commands.

1. Run `PAID_AI_DISABLED=1 node --env-file-if-exists=.env.local scripts/daily-preflight.mjs`. It reads the authorized `/api/maintenance?summary=1` manifest and source-failure marker. Tokens remain only in ignored `.env.local`. Unchanged snapshot/news/FIA hashes mean immediate quiet exit: no PDF, prose, screenshots, daily report or notification. Missing deployment/authentication or a source failure means stop/report, never silently use local data.
2. For changes, the preflight reads one authoritative online revision, saves ignored `daily-source.json`, and replaces the local numerical snapshot with that exact online snapshot. Do not run local `data:sync` and then interpret a different result. Reconcile online news/upgrade records with local work before editing.
3. Cloud collects FIA directory links and publication labels into `fia-candidates.json`. For changed candidates only, download the original PDF, verify `%PDF`, record SHA-256 and retain a hash-versioned source copy. Read/inspect actual pages before writing entries, packages or explicit no-update statements. `gain: null`; no inferred lap-time benefits. Cloud metadata cannot detect a silently replaced PDF whose link/listing metadata never changes; report contradictions and do not claim byte-level daily coverage.
4. Codex independently writes zh/en news summaries and upgrade/race interpretations. Race text only when snapshot hash changes, and always bound to the online hash/model/count. Use `review-editorial.mjs` as documented in UPGRADE_AI.md; it validates/signs already reviewed prose without calling any model. New attribution is “Codex 撰写并核对来源”. Historical attribution remains intact.
5. Run `PAID_AI_DISABLED=1 node scripts/validate-news.mjs`, `validate-upgrades.mjs`, `test-upgrade-ai.mjs`, then `publish-reviewed.mjs`. Check changed pages. The user confirmed step two; `F1_DAILY_PUBLISH_ENABLED=1` is set in ignored .env.local. After validation run `PAID_AI_DISABLED=1 node --env-file-if-exists=.env.local scripts/publish-reviewed.mjs --publish`; the prepared version must still match online. A conflict requires fresh preflight and review, not blind retry. Authentication/validation failure preserves the old live version. Verify the uploaded version and affected online pages.
6. On meaningful new verified work, append a short DAILY_YYYY-MM-DD.md. Notify only for new verified content, important correction, source failure or required action. Routine upkeep remains data/docs-only and preserves the UI.

`sync-upgrades.mjs` remains a manual full-source audit tool, not the first step of unchanged daily runs. Retention keeps the current publication plus the newest twenty revisions and uses a seven-day grace period for obsolete blobs/jobs; AI budget tables are excluded. News runs once before 09:00 JST, not every fifteen minutes. One account Cron expression is active: race checks hourly at minute 7; news at 23:17 UTC and FIA at 23:27 UTC (08:17/08:27 JST). Minute 17/27 in other hours are no-ops. All other five Workers have zero Cron triggers. The 1,500-message/day application guard is never raised or reset; if reached, stop/report until the UTC date changes.

## Storage and failure semantics

- `data/live/upgrades.json`: official documents, reviewed bilingual entries, no-update declarations and per-race checks. All machine timestamps are UTC. publishedLabel preserves the FIA index's original date/time label; it is not replaced by collection time or claimed to be UTC.
- `data/live/upgrade-sources/`: hash-versioned original PDFs, retained for reproducibility. Revisions do not overwrite earlier files. A changed source hash hides older summaries until reverified.
- `src/lib/live/upgrades.ts`: server-side read at request time; language/filter changes do not trigger collectors or AI.
- `scripts/sync-upgrades.mjs`: atomic snapshot replacement. Per-source failures preserve previous evidence and produce an error check/nonzero exit. A directory failure does not erase content. A successful check without a matching PDF means only “no document found”.
- The unusual schedule name “Bahrain Grand Prix in Malaysia” maps to the FIA “Bahrain Grand Prix” index; the retrieved 2026 PDF's own cover confirms the event name. Monaco prefers the exact “Monaco Grand Prix” index over the old “Monaco” alias. “Barcelona Grand Prix” maps to the verified FIA “Barcelona-Catalunya Grand Prix” event page and its matching 2026 submission.
- FIA is the automated primary source. The daily agent may additionally verify original team statements and reliable technical reporting; do not auto-ingest search snippets or guesses into published entries. Extend the source contract deliberately if additional publishers are needed.

## Initial coverage

The first pass checks all 23 scheduled rounds and collected all 17 completed-race submissions without source errors. The remaining six events had no matching submission in this check. The Singapore submission was reviewed in full: five submitted changes across McLaren, Mercedes and Red Bull, and eight explicit no-update declarations. The older collected PDFs are available through each race's original-source link but their component summaries remain pending until reviewed. Do not describe that backlog as completed historical coverage.

Sources: [FIA documents](https://www.fia.com/documents/formula-1), [Singapore submission](https://www.fia.com/system/files/decision-document/2026_singapore_grand_prix_-_car_presentation_submissions.pdf), [Codex scheduled tasks](https://learn.chatgpt.com/docs/automations?surface=app).

## Added reviewed coverage and spatial locations — 2026-10-14

China's original submission was read in full; nonempty tables were also rendered for visual inspection (source pages 5, 8, 11, 12 and 15). Seven changes were reconciled: Ferrari Halo winglet, Racing Bulls rear brake-winglet area, Haas rear-impact winglet, Audi front wing and nose, Cadillac diffuser cascade and mirror stay. Six explicit no-update declarations cover McLaren, Mercedes, Red Bull, Williams, Aston Martin and Alpine. Current totals: 12 verified entries, 14 explicit no-update declarations, 17 collected documents, 15 documents pending full historical review. China and Singapore are the two fully reviewed submissions.

For new entries, optional `location` refines the broad `part` for on-image labels. Choose only an existing location with a visually calibrated anchor for that team in `src/config/technical-car-photos.json`; otherwise retain the broad part's approximate locator. Do not guess exact coordinates or silently reuse a front-component point for a rear component. The validator requires a valid photo anchor for each recorded location. Daily upkeep remains data/docs-only; image or coordinate changes require a deliberate visual edit, not an automatic photo refresh. Sources with changed hashes continue to suppress stale summaries/markers until reviewed again.

## Per-race analysis and news extension — 2026-10-14

The same ACTIVE daily heartbeat now also follows `docs/UPGRADE_AI.md` and `docs/PADDOCK_NEWS.md`; its 09:00 Asia/Tokyo cadence and current-chat destination remain unchanged. Generate/review qualitative upgrade-package analysis for every team at each published event, write missing individual analyses directly in Codex without model API calls, and curate actual driver/team news separately from `/results`. Preserve the design and only edit data/docs during daily runs. The package layer covers all 17 collected rounds × 11 teams, including 54 explicit no-update declarations. It does not claim that all individual geometry descriptions have already been translated.

## Daily maintenance — 2026-10-15

Japan was fully reviewed on 2026-10-15: 16 component entries added and its four existing explicit no-update declarations rechecked. Current totals are 28 component entries, 54 no-update declarations and 14 documents still awaiting full detailed review. All 17 document hashes were unchanged in the 23-event check. See DAILY_2026-10-15.md for source pages and validation.

## 2026-10-16 maintenance and later deployment request

All 23 events checked; 17 source hashes unchanged, six not published, no source errors. Round 16 now has fourteen reviewed component records and source-specific package analysis; thirteen historical detail documents remain pending. Full audit: DAILY_2026-10-16.md. The user's later public-site request is tracked separately in CLOUD_DEPLOYMENT.md; no online publication or scheduler is active yet.

## 2026-10-18 maintenance

All 23 rounds checked; 17 source hashes unchanged and six future submissions not published, with zero collector errors. Azerbaijan was reviewed in full, adding 30 records for 38 numbered source rows; shared Audi cells remain grouped. Existing approximate component anchors are retained where finer anchors are unavailable; no new coordinates or UI edits. Totals: 72 entries, 54 explicit no-update records, 12 historical documents pending detailed review. See DAILY_2026-10-18.md.
