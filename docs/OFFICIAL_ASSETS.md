# Official team imagery — user-selected public use (B2)

The user requested actual team liveries on 2026-10-13. `src/config/official-assets.json` records the car and logo URLs currently embedded in the [official Formula 1 team directory](https://www.formula1.com/en/teams) and its individual team pages. Each entry records its own verification timestamp in UTC.

## Verified coverage

All 11 current team pages were retrieved, and all 22 car/logo image URLs passed an HTTP HEAD check with a successful status and an `image/*` content type on 2026-10-13.

| Internal team key | Official source |
| --- | --- |
| mclaren | https://www.formula1.com/en/teams/mclaren |
| mercedes | https://www.formula1.com/en/teams/mercedes |
| red-bull | https://www.formula1.com/en/teams/red-bull-racing |
| ferrari | https://www.formula1.com/en/teams/ferrari |
| williams | https://www.formula1.com/en/teams/williams |
| racing-bulls | https://www.formula1.com/en/teams/racing-bulls |
| aston-martin | https://www.formula1.com/en/teams/aston-martin |
| haas | https://www.formula1.com/en/teams/haas |
| audi | https://www.formula1.com/en/teams/audi |
| alpine | https://www.formula1.com/en/teams/alpine |
| cadillac | https://www.formula1.com/en/teams/cadillac |

The car references explicitly identify 2026 assets. Most existing teams' logos still contain 2025 in their asset paths: these were copied from the current official pages, not guessed or rewritten. Audi and Cadillac logo paths explicitly identify 2026. The manifest season describes the team page/car season, not a claimed logo creation year.

These are official presentation images of the season's cars. They do not establish the exact livery, sponsor placement, or technical specification used at every Grand Prix. Do not infer upgrade geometry or race-specific parts from these side views.

## Provenance and rights

Only remote URLs are stored; no official raster files were downloaded into this repository. Copyright and trademarks remain with Formula 1, the teams, sponsors, and other applicable owners. Public accessibility is not a public license, and no redistribution or commercial-use license is claimed. On 2026-10-17 the user selected B2: continue referencing official car images, driver portraits and team marks in the planned public site. 用户已选择公开使用，自担版权风险或自行取得授权。This decision does not grant a licence or official endorsement. No public deployment is performed in this fix task. Attribution must remain accessible through the source/methodology disclosure.

Preserve official colors when displaying these assets. Do not apply the old demo hue-rotation filters. Do not represent concept artwork as an official fallback if a remote official image fails to load; show a clearly named unavailable state or a separate explicitly labeled concept illustration.

## Refresh and verification

Run `node scripts/sync-official-assets.mjs` with Node available. The script:

1. Confirms each team slug is present in the official directory.
2. Reads each current official team page.
3. Extracts the 2026 `carright.webp` image and the page's own logo reference.
4. Checks both image URLs with HTTP HEAD and verifies the response content type.
5. Replaces the JSON manifest only after every team has passed validation.

The script fails on missing team/image entries instead of inventing paths or silently supplying demo imagery. It makes no image-file downloads, changes no dependencies, and does not publish anything. Formula 1 may change these URLs or deny embedding at a later date; successful verification records availability at the timestamp only.

## Driver portraits — 2026-10-14

`src/config/driver-portraits.json` covers all 23 drivers in the saved season standings. `scripts/sync-driver-portraits.mjs` discovered 22 current portraits from the individual profiles linked by the [F1 driver directory](https://www.formula1.com/en/drivers). Yuki Tsunoda's current profile returns 404, so his verified [2025 results archive](https://www.formula1.com/en/results/2025/drivers/YUKTSU01/yuki-tsunoda) supplies an explicitly labeled 2025 portrait. The archive image rendition is requested at 720px; its discovered asset path is retained and the provider's generic fallback transformation is removed. All 23 image URLs passed HEAD image-content checks; browser validation also loaded all 23 standings portraits. No portrait image files were downloaded or AI-generated. The B2 decision and attribution requirements above also apply to portraits.

Original poster cards now contain the portraits, with source/year links; missing images retain readable initials and names in the same layout. Real standings use compact portraits. DEMO fictional drivers remain independent and do not receive real people's photos.

## Technical reference photographs and upgrade markers — 2026-10-14

`src/config/technical-car-photos.json` pins one original 3200 × 1800 gallery rendition from each of the eleven official Formula 1 team pages. Exact image URLs, discovery pages, season and check timestamps are stored together. These three-quarter/front photographs expose wing planes that are hidden by the endplate in the previous pure side-profile asset. They are used only inside the existing upgrade explorer; original homepage slices, overview car composition and driver posters are unchanged. Remote photos are embedded directly, with no downloaded/generated car-image fallback and no distortion, recoloring or cropping. The surrounding technical panel retains its existing design.

Photos are region references, not evidence of selected-event fitment. Most pinned photos are from Japan; Ferrari uses a China photo with the foreground/left car as the annotation target. The source disclosure makes this distinction explicit. Each photo's manually calibrated `anchors` use percentages of its unmodified 16:9 canvas. They indicate approximate component areas, not exact geometry or technical drawings. Cadillac's diffuser and Haas's rear-impact structure are occluded in these views and are labeled “背面区域 / REAR AREA”. Never move these anchors to a different photo without visual calibration.

Verified markers require a matching source-document hash and selected team/race. All matching entries appear together, grouped only when they share the same detailed location. Navigation still uses the seven original broad component groups. An unreported selected component receives a static locator, not a verified-update pulse. The 3.4-second opacity animation honors both system reduced motion and the site's motion switch. Text stays steady; labels are native keyboard-operable buttons with at least 44px hit targets. Image failure removes spatial markers while retaining the source-backed briefing and component controls.

Validation: TypeScript, ESLint, upgrade evidence validation and 12 Playwright tests passed. `docs/upgrade-marker-checks.json` records the final browser image/dimension checks; screenshots are in `docs/screenshots/upgrade-markers/`. No public release or asset-rights expansion is implied by these local checks.

## B2 source-link audit — 2026-10-17

Every real page receives the existing footer methodology link from the route shell. The gallery includes its source disclosure; team overview links the official team page; each portrait card links its current/archive profile and image year; the upgrade source disclosure links the pinned team photograph. Standings, results and driver profile retain the same footer access. No link was missing, so no UI or asset-mode code change was required for B2. No official images were downloaded or rehosted.
