# Paddock news and dedicated results

The user's correction separates editorial stories from race classifications:

- `/[locale]/news` and `/[locale]/teams/[teamId]/news`: verified driver/team reports, interviews, development, lineups and attributed commentary. Links lead to the original publisher. Team/category/text filters are query parameters; the team list comes from the real season constructors.
- `/[locale]/results` and `/[locale]/teams/[teamId]/results`: existing race tables with positions, points and finish statuses, with race filters. Driver-history result links also point here.
- The homepage's original story composition now uses actual news summaries. The original gallery, driver posters and overall visual style remain intact. Team tabs include a Results entry and News provides a direct results link.

## Editorial data

`data/live/news.json` holds eight initially reviewed stories from Formula 1, with independently written zh/en headlines/summaries, canonical team/driver associations, original URLs, publication times, review times, images and hashes. These include Ferrari/Hamilton strategy commentary, McLaren cooperation after its drivers' collision, Mercedes specification comparisons, Red Bull development/feedback/reliability, Audi racecraft and Racing Bulls lineup discussions. No finishing-order table is relabeled as news.

Opinions are attributed to the speaker or analyst. Lineup discussions are not presented as confirmed contracts. The two restricted articles use only their public introduction; no login or content restriction was bypassed. Their card links say “公开摘要 / Public excerpt”. The site does not reproduce full articles. Images are embedded from source metadata, with rights retained by their owners and local-preview scope unchanged.

## Collector and daily review

`pnpm news:sync` reads the official latest index and rechecks retained article URLs, allowing only the formula1.com article path and media.formula1.com image host. It collects bounded metadata into `news-candidates.json`. It never auto-publishes a source title or scraped body as an original bilingual report. Future-dated, malformed or unavailable records are not admitted.

The daily Codex task reads candidate articles, checks their public contents, excludes pure classification/rankings, votes, betting and unrelated promotions, then creates or corrects brief bilingual summaries and entity associations. Use the canonical driver/team IDs from the saved season snapshot. Preserve publisher dates, URL, source metadata and hash. Set `reviewedHash` only after reading the source. Changed metadata invalidates old summaries until re-reviewed. A source error retains saved material and marks the check state; unrelated candidate failure must not erase existing news.

All page requests read local files only. The collector currently tracks metadata changes, not every change to full article text; daily source review is still necessary. An empty team/category search shows an honest empty state, not fictitious news or a race table. Partial collection state and check time appear in the source disclosure.

## Checks

Run `pnpm news:validate`, `pnpm typecheck`, `pnpm lint`, and relevant Playwright tests after editorial/schema changes. Check source links, team filtering, category/text filtering, Chinese/English switching, mobile layout, and separation of news from results. Screenshots and runtime errors are recorded in `docs/screenshots/upgrade-ai-news/` and `docs/upgrade-ai-news-checks.json`.

## Language consistency

Follow `docs/LOCALIZATION.md`: author Chinese fields entirely in Chinese and English fields entirely in English. Use localized driver/team/race names and plain-language component terms. Keep canonical source IDs and hashes unchanged. Verify both routes after daily content updates; do not reintroduce English labels into Chinese UI.

## Daily maintenance — 2026-10-15

On 2026-10-15, two public-source reports were independently reviewed and added: Mekies’s Red Bull contract extension and the Hadjar reliability follow-up. Current published coverage is ten bilingual articles. Existing metadata hashes are unchanged, collection had zero failures, and results/ranking/promotional stories were not published as paddock news. See DAILY_2026-10-15.md.

## 2026-10-16 review

Added four source-read bilingual stories covering Camara/Haas, his testing interview, Williams' anniversary plans and Wolff's driver-management comments. Total reviewed stories: 14. Future contracts do not change the 2026 entry roster; rankings/results and duplicates were excluded. Daily audit: DAILY_2026-10-16.md. Cloud discovery/publication preparation and its not-yet-live status are recorded in CLOUD_DEPLOYMENT.md.

## 2026-10-18 maintenance

Three source-read bilingual stories added: Brown on Piastri adapting to the car, Larsen’s Ferrari-supported junior-series return, and Komatsu’s reasons for signing Camara. The published total is 17. Team-only association is used for Larsen; future contracts do not change the 2026 roster. Rankings and historical top-ten lists were excluded. A Mekies feature remains unpublished because its article body could not be read. Collector failures: zero; original publication dates and review times remain distinct. See DAILY_2026-10-18.md.
