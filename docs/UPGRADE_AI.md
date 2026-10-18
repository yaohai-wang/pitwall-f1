# Upgrade effect analysis

The user requested plain-language predictions for each team's declared changes at every race. The existing technical explorer is retained. No performance percentage, lap-time gain or championship-probability adjustment is inferred from declarations.

## Coverage and provenance

- `data/live/upgrade-packages.json`: 187 team/event records across the 17 collected events, covering all 11 teams at each. 54 records are explicit no-update declarations, and 133 cover submitted packages (including season-opening designs). Six future events have no collected declaration and show a pending state.
- Package analyses are source-grounded qualitative interpretations authored by Codex in this task, not Cloudflare responses or aerodynamic simulations. They use seven reusable mechanism explanations with event/team-specific classifications: airflow, load, cooling, drag, balance, structure/reliability and steering clearance. Source component lists, source hash, source pages, analyst and timestamps are retained. Shared table cells are interpreted at package level; individual gains are never added together.
- Round 1 is explicitly described as season-opening designs/changes, not uniformly an improvement relative to a prior race. Ferrari Japan's cooling trade-off and Ferrari Hungary's optional high-load wing efficiency cost have specific source-supported explanations.
- As of 2026-10-18, `data/live/upgrades.json` contains 72 fully paraphrased individual/assembly records across China, Japan, Azerbaijan, round 16 and Singapore. The other documents' detailed geometry translations are not claimed complete by the package coverage. Their original source pages and package interpretations are available. Existing `reviewedHash` fields retain their stricter whole-document detail-review meaning.
- Source review used text/table extraction across all 17 original PDFs, with visual checks of merged or irregular tables (including Williams R1 p10, Ferrari R7 p8 and R12 p8, Red Bull R8 p6, Audi R15 p15–16). Rotated Williams R1 was transcribed from the rendered page; blank numbered table cells were ignored and shared-cell packages retained. Temporary review material is under `tmp/pdfs/upgrades/`.

## Current daily authorship (2026-10-18)

Daily prose is written directly by Codex, with `PAID_AI_DISABLED=1` on every command. Do not run `upgrades:ai`, `ai:sync` or `ai:check` in this workflow. Visitor-triggered Q&A remains gpt-6-luna; its historical billing authorization and eight-request limit are unchanged. The historical generation and review records below remain accurate historical evidence.

Codex independently writes bilingual output after reading the actual source. Use `PAID_AI_DISABLED=1 node scripts/review-editorial.mjs upgrade <reviewed-input.json>` with `{entryId, sourceHash, output}`. All six original fields and conditional-language restrictions still apply; `gain` remains null. The record uses `model: codex-reviewed`, real review time and outputHash. A remote `draftOutput` is not invented for locally authored prose. Historical model records retain their drafts and attribution.

For race commentary use the `race` command with `{snapshotHash, output}`. It reads the saved authoritative online snapshot from `daily-source.json` and binds its hash, model version and actual simulation count. It applies the existing no-invented-numbers/evidence validator. Altered prose, mismatched counts or a newer snapshot invalidate the signature; the page shows commentary pending.

Run `PAID_AI_DISABLED=1 node scripts/test-upgrade-ai.mjs`, `validate-upgrades.mjs`, `validate-news.mjs`, then the validation-only `publish-reviewed.mjs`. Step two has been explicitly confirmed and deployed: after successful validation use `PAID_AI_DISABLED=1 node --env-file-if-exists=.env.local scripts/publish-reviewed.mjs --publish`, then verify the live version and page. See UPGRADE_MONITOR.md.

## Language consistency

Follow `docs/LOCALIZATION.md`: author Chinese fields entirely in Chinese and English fields entirely in English. Use localized driver/team/race names and plain-language component terms. Keep canonical source IDs and hashes unchanged. Verify both routes after daily content updates; do not reintroduce English labels into Chinese UI.

## Daily maintenance — 2026-10-15

On 2026-10-15, sixteen Japanese GP item drafts were generated in four shared-budget calls and source-reviewed by Codex. Raw drafts are retained; unsupported benefits and generic trade-offs were corrected. Twenty-eight item analyses are now reviewed and cached. Japan package explanations were also made more specific. Fourteen historical documents remain in the detail backlog. See DAILY_2026-10-15.md.

## 2026-10-16 review

Four shared free-model attempts produced fourteen round-16 drafts. Codex reviewed each against its FIA page, retained draftOutput, removed unsupported benefits and verified the final output hash. Cache-only verification used no further calls. Total reviewed item analyses: 42; package records: 187. Daily audit: DAILY_2026-10-16.md. Prepared cloud storage does not authorize enabling a second AI generator with an independent budget; see CLOUD_DEPLOYMENT.md.

## 2026-10-18 review

Azerbaijan source rows were reviewed against the rendered tables: 38 numbered rows are represented by 30 records, preserving Audi shared-cell assemblies. Six submitted-team package analyses were rewritten with source-specific mechanisms and five explicit no-update records rechecked. Eight shared-budget OpenAI gpt-6-luna calls produced 30 drafts. Codex read both languages, corrected five drafts, retained every original and recorded output hashes before publication. Total reviewed detail analyses: 72 (30 Luna and 42 historical model records); total packages remain 187. Twelve documents still await full detailed review. See DAILY_2026-10-18.md and maintenance/2026-10-18/luna-review.json.
