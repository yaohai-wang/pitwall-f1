# UI refresh · phase one only

Independent, local HTML/CSS/JS prototypes. Nothing is imported by the formal website.

Run `node design/prototypes/ui-refresh-2026-10-17/serve.mjs`, then open http://127.0.0.1:4173.
`prepare.mjs` reads the current repository snapshot and official asset configuration. Its output contains real standings only; shared theme data contributes display colors, never DEMO statistics. `production-baseline.json` is the pre-implementation SHA-256 inventory for formal code, public assets and data.

Official car/portrait URLs stay remote. No downloaded, generated or redrawn car/person assets. Reference effects are independently implemented with CSS, the already installed GSAP runtime and an original 2D fluid shader. See `docs/ASSET_MANIFEST.md` for provenance and licensing notes.

Videos and key frames: `docs/screenshots/ui-refresh-prototypes/`. Stop after review; importing any candidate into production requires the user's phase-two selection.
