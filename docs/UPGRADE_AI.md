# Upgrade effect analysis

The user requested plain-language predictions for each team's declared changes at every race. The existing technical explorer is retained. No performance percentage, lap-time gain or championship-probability adjustment is inferred from declarations.

## Coverage and provenance

- `data/live/upgrade-packages.json`: 187 team/event records across the 17 collected events, covering all 11 teams at each. 54 records are explicit no-update declarations, and 133 cover submitted packages (including season-opening designs). Six future events have no collected declaration and show a pending state.
- Package analyses are source-grounded qualitative interpretations authored by Codex in this task, not Cloudflare responses or aerodynamic simulations. They use seven reusable mechanism explanations with event/team-specific classifications: airflow, load, cooling, drag, balance, structure/reliability and steering clearance. Source component lists, source hash, source pages, analyst and timestamps are retained. Shared table cells are interpreted at package level; individual gains are never added together.
- Round 1 is explicitly described as season-opening designs/changes, not uniformly an improvement relative to a prior race. Ferrari Japan's cooling trade-off and Ferrari Hungary's optional high-load wing efficiency cost have specific source-supported explanations.
- As of 2026-10-18, `data/live/upgrades.json` contains 72 fully paraphrased individual/assembly records across China, Japan, Azerbaijan, round 16 and Singapore. The other documents' detailed geometry translations are not claimed complete by the package coverage. Their original source pages and package interpretations are available. Existing `reviewedHash` fields retain their stricter whole-document detail-review meaning.
- Source review used text/table extraction across all 17 original PDFs, with visual checks of merged or irregular tables (including Williams R1 p10, Ferrari R7 p8 and R12 p8, Red Bull R8 p6, Audi R15 p15–16). Rotated Williams R1 was transcribed from the rendered page; blank numbered table cells were ignored and shared-cell packages retained. Temporary review material is under `tmp/pdfs/upgrades/`.

## Luna detail analysis (new generation from 2026-10-16)

`pnpm upgrades:ai` generates bilingual drafts for verified individual entries only, in batches of up to four. It sends the entry's public change, purpose and identifiers to the shared pinned OpenAI `gpt-6-luna` model after server key and billing confirmation. It never sends credentials inside prompts or calls an API from a browser request. Six fields cover the takeaway, mechanism, possible driving effect, conditions, trade-off and evidence needed for validation.

The generator shares `data/live/ai/budget.json` and `generation.lock` with championship commentary and page Q&A: at most eight attempted requests per UTC day across all three features. Championship calls retain their 1,200-token cap; upgrade batches allow up to 3,200 output tokens and 24,000 JSON input characters. No retry loop, model fallback or plan change is used. API calls are separately billed; missing key/billing confirmation blocks generation. HTTP 401/403/429 blocks further daily attempts. Historical Cloudflare records remain readable with their original attribution until reviewed Luna records replace them for the same evidence. The first upgrade generation used three calls and produced twelve drafts. A later cache-only run must not consume another attempt.

The key includes the evidence hash, entry identity, team/race/component, source page, bilingual facts, model and prompt version. Source or editorial corrections therefore invalidate earlier analyses. JSON validation checks exact evidence IDs, bilingual content, conditional effects, bounded lengths, and rejects numeric gain/percentage claims, HTML, URLs and unsupported certainty. Schema validation is not a factual review.

Before publication, compare each draft with the actual source. Preserve `draftOutput`, edit `output` to remove unsupported claims and jargon, and set `review: {reviewer, reviewedAt, outputHash, note}`; compute outputHash with `analysisOutputHash(output)` from `src/lib/live/upgrade-analysis.ts`. The server only sends reviewed output with a matching hash to the client, never the raw draft. The first pass corrected spurious claims about driver visibility, structural integrity, weight, manufacturing costs and cooling. The displayed provenance names both the generating model and Codex review.

## Daily workflow

1. Read the updated FIA source, reconcile official entries/no-update statements and refresh each affected team's race package. Do not copy an earlier event's interpretation into an unverified later event.
2. Keep every package's `sourceHash` and page references tied to the actual document. An altered source hash hides stale packages until reviewed again.
3. Run `pnpm upgrades:ai` for missing individual drafts using the local environment. If quota is unavailable, retain reviewed content and leave missing detail analysis pending. Do not reset the budget or misattribute locally authored commentary to the remote model.
4. Review drafts as described above. Codex can independently author source-grounded package interpretations in the scheduled chat, retaining honest analyst attribution and avoiding numerical claims.
5. Run `pnpm upgrades:validate` and `pnpm upgrades:ai:test`; check affected team/race pages in both languages. Source verification and content review remain required even when those checks pass.

Official provider references verified during implementation: [Workers AI model](https://developers.cloudflare.com/workers-ai/models/qwen3-30b-a3b-fp8/) and [allocation/pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/). The free allocation is account-wide; local request caps are not a measurement of remaining account balance.

## Language consistency

Follow `docs/LOCALIZATION.md`: author Chinese fields entirely in Chinese and English fields entirely in English. Use localized driver/team/race names and plain-language component terms. Keep canonical source IDs and hashes unchanged. Verify both routes after daily content updates; do not reintroduce English labels into Chinese UI.

## Daily maintenance — 2026-10-15

On 2026-10-15, sixteen Japanese GP item drafts were generated in four shared-budget calls and source-reviewed by Codex. Raw drafts are retained; unsupported benefits and generic trade-offs were corrected. Twenty-eight item analyses are now reviewed and cached. Japan package explanations were also made more specific. Fourteen historical documents remain in the detail backlog. See DAILY_2026-10-15.md.

## 2026-10-16 review

Four shared free-model attempts produced fourteen round-16 drafts. Codex reviewed each against its FIA page, retained draftOutput, removed unsupported benefits and verified the final output hash. Cache-only verification used no further calls. Total reviewed item analyses: 42; package records: 187. Daily audit: DAILY_2026-10-16.md. Prepared cloud storage does not authorize enabling a second AI generator with an independent budget; see CLOUD_DEPLOYMENT.md.

## 2026-10-18 review

Azerbaijan source rows were reviewed against the rendered tables: 38 numbered rows are represented by 30 records, preserving Audi shared-cell assemblies. Six submitted-team package analyses were rewritten with source-specific mechanisms and five explicit no-update records rechecked. Eight shared-budget OpenAI gpt-6-luna calls produced 30 drafts. Codex read both languages, corrected five drafts, retained every original and recorded output hashes before publication. Total reviewed detail analyses: 72 (30 Luna and 42 historical model records); total packages remain 187. Twelve documents still await full detailed review. See DAILY_2026-10-18.md and maintenance/2026-10-18/luna-review.json.
