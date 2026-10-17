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
