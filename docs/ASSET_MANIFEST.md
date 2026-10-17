# Asset manifest

All delivered artwork is original illustrative project material, not official Formula 1/team artwork, a technical measurement, or a factual race record. No official logos, portraits or images from the reference bundle are used in production.

| File | Source | Use | Status |
| --- | --- | --- | --- |
| public/art/raceway.webp | Built-in imagegen, 2026-10-13 | Separate painted track/background layer | Original concept illustration |
| public/art/car-side.webp | Built-in imagegen, 2026-10-13 | Transparent neutral concept car | Original illustrative; 2172×724, no sponsor marks |
| public/art/frames/frame-0.webp … frame-7.webp | Built-in imagegen, 2×4 sprite sheet, 2026-10-13 | Eight 2D approach/turning angles | Original demo animation frames; 768×256 each |
| public/art/car-fallback.svg | Project-authored SVG | Image-error fallback | Neutral technical concept, not CAD |
| public/fonts/BarlowCondensed-ExtraBold.ttf | https://github.com/google/fonts/tree/main/ofl/barlowcondensed | Poster headings | SIL Open Font License; license in public/fonts/OFL.txt |
| references/* | User-provided reference images | Internal composition/style reference only | Not licensed as production assets; not served from public/ |

The generated originals remain in the Codex generated_images directory; optimized workspace copies are self-contained. Raster preparation consisted of WebP encoding and splitting the regular sprite grid. No watermark removal or third-party logo extraction.

Art mapping is recorded in `src/config/art-manifest.ts`; runtime metadata in `public/art/asset-metadata.json`. Team hue changes are clearly labeled neutral concept variants. No claim is made that variants depict the actual car design or livery of any season.

## Art gaps

- Ten genuinely team-specific season livery packs remain pending. The gallery currently aligns color variants of one original car.
- Generated angle frames have small silhouette/baseline differences. Final production animation needs hand-reviewed frame registration and better continuity into the parked-side painting.
- Smoke is an independent 2D CSS effect; dedicated painted smoke and skid sprites would improve fidelity.
- DEMO fictional drivers retain typographic name/number artwork. Real-mode portraits were added on 2026-10-14; see OFFICIAL_ASSETS.md.
- Technical before/after comparison is not shown because no verified versioned component imagery exists.

2026-10-13 visual refinement: public/art/surface-grain.svg is a project-authored static SVG noise tile used as a low-opacity surface overlay. Existing car/background rasters are unchanged; color grading, contact shadows and atmospheric blending are rendered in CSS. Hotspot source coordinates are unchanged.

## 2026-10-17 intro pack (A1)

`public/art/cars/2026/red-bull/` contains ten project-authored SVG angle drawings and `parked-side.svg` on a shared 1086×500 canvas, ground y=410. These are original 2D paths, without a 3D pipeline, logos or sponsors. Navy, red and yellow reference the [official 2026 team page](https://www.formula1.com/en/teams/red-bull-racing); geometry is illustrative, `actualTeamLivery:false`. Only this winner team is mapped; other seasons/teams receive the neutral SVG with a pending label. No generation API was called.

The existing eight DEMO rasters are preserved. Their alpha bounds (alpha > 40) are measured in `demoFrameBounds` and mapped by `demoFrameRegistration` to width 940, center x=543 and ground y=410 on the same render canvas. This corrects scale/baseline drift without editing original pixels. Source clipping at the canvas edge remains an artistic limitation; registration does not reconstruct missing pixels. Parked painting remains a separate DEMO illustration.

Earlier statements above about no official assets and gallery hue variants apply to the original DEMO build only. Real mode uses remote official references documented in OFFICIAL_ASSETS.md; this intro uses the original pack above.
