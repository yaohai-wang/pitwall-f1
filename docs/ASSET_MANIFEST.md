# Asset manifest

The DEMO artwork is original illustrative project material, not official team artwork, technical measurements or factual race records. Real-mode official images/portraits/marks remain remote references documented in OFFICIAL_ASSETS.md. Images from the user reference bundle are not served as interface assets.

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

- Only the Red Bull official intro image is measured and verified; other team/season intro mappings use text only. The real gallery retains its official remote references; the DEMO gallery uses concept variants.
- DEMO frame baseline/scale registration is implemented below. Source silhouettes retain differences and edge clipping; continuity into the separate parked painting remains illustrative.
- Smoke is an independent 2D CSS effect; dedicated painted smoke and skid sprites would improve fidelity.
- DEMO fictional drivers retain typographic name/number artwork. Real-mode portraits were added on 2026-10-14; see OFFICIAL_ASSETS.md.
- Technical before/after comparison is not shown because no verified versioned component imagery exists.

2026-10-13 visual refinement: public/art/surface-grain.svg is a project-authored static SVG noise tile used as a low-opacity surface overlay. Existing car/background rasters are unchanged; color grading, contact shadows and atmospheric blending are rendered in CSS. Hotspot source coordinates are unchanged.

## 2026-10-17 intro pack (A1, superseded and removed)

The A1 SVG pack from commit `68d310f` was rejected and removed following the user’s explicit replacement decision. Real intro now uses `official-assets.json`’s unchanged Red Bull 2026 `carUrl` (3392×746, RGBA, alpha 0–255). No official image is saved locally. Measured alpha bounds and approximate wheel centers, method and SHA-256 are recorded in `src/config/intro-official-metadata.json` and `docs/validation/intro-real-car/official-image.json`. Real intro fallback is text only, with no SVG or AI car. A single side angle supports arrival/braking/settling; it does not claim multi-angle drift or real race footage.

The existing eight DEMO rasters are preserved. Their alpha bounds (alpha > 40) are measured in `demoFrameBounds` and mapped by `demoFrameRegistration` to width 800, center x=543 and ground y=410 on the same render canvas. This corrects scale/baseline drift without editing original pixels. Source clipping at the canvas edge remains an artistic limitation; registration does not reconstruct missing pixels. Parked painting remains a separate DEMO illustration.

Earlier statements above about no official assets and gallery hue variants apply to the original DEMO build only. Real mode uses remote official references documented in OFFICIAL_ASSETS.md; the real intro also uses its verified official remote reference.
