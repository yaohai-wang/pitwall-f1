# Complete interface language selection

The user requires Chinese UI in Chinese and English UI in English, retaining the existing slice gallery, driver posters and technical panels.

`src/lib/live/locale.ts` provides display-only mappings for the current 23 drivers, 11 teams, 23 event/circuit names, team bases and recorded finish statuses. `localizedSnapshot` clones the display data; canonical IDs, source hashes, timestamps, numerical results and probabilities stay intact. English remains the original source spelling. Unknown new Chinese names get an explicit pending-translation label rather than silently leaking English; add verified translations when extending the season roster/calendar.

Real pages, news cards/filters, upgrade labels and summaries, championship commentary, source disclosures, shell navigation/footer, document titles, image alternatives and the missing-page screen follow the selected locale. Chinese uses localized organization/component terms. Source URLs and embedded original photographic sponsor marks remain untouched. Model/evidence machine identifiers remain in stored records; Chinese display uses translated labels. No new AI request is made on language changes.

Chinese long names adapt only typography inside existing gallery strips and badges. On narrow screens, the existing menu expands with wrapping links, including longer English navigation labels. Native filters and hotspot positions are unchanged. Language links preserve current paths and query parameters.

## Daily editorial maintenance

Write both `zh` and `en` prose in full, using Chinese driver/team names and plain Chinese technical terms in `zh`. Never insert untranslated source titles into Chinese news or reuse Chinese text in `en`. Preserve original evidence, hashes and attribution in storage. Use the shared display dictionaries; add mappings for newly introduced entities. Avoid changing numeric facts to make localization easier.

## Validation evidence

- TypeScript, ESLint and production build checked during implementation.
- `tests/real.spec.ts` verifies single-language visible UI and document titles, source-bound results, both language directions, and preserved news/team/category and upgrade/race/component filters.
- `docs/localization-checks.json` records the desktop check of 16 routes in both languages (32 checks), including expanded source details.
- `docs/localization-mobile-checks.json` records completed responsive checks and the final filter round-trip state. Screenshots are in `docs/screenshots/localization/`.
- An initial run passed 15 existing tests but timed out on the final request while iCloud had made project files dataless. Requested local downloads without changing source content; the isolated failed test and new language regression passed after materialization. Record final responsive/build outcomes in PROGRESS rather than treating infrastructure timeouts as passes.
