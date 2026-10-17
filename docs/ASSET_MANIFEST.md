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

## 2026-10-17 independent UI refresh studies (phase one)

Scope: `design/prototypes/ui-refresh-2026-10-17/` only; no candidate is imported into the formal website. The user explicitly requested real official car images and portraits for this study, superseding original-art defaults for these prototypes. No new raster illustration, generated car, hand-drawn person, 3D scene or model is used.

| Material | Actual source | Use / handling |
| --- | --- | --- |
| Champion car | `src/config/official-assets.json`, Red Bull 2026 `carUrl`; [official team page](https://www.formula1.com/en/teams/red-bull-racing) | Existing remote 3392×746 transparent official image. Nose stays right. No horizontal flip, livery recoloring, download, or rehosting. |
| Champion portrait | `src/config/driver-portraits.json`, `max_verstappen`; [official driver page](https://www.formula1.com/en/drivers/max-verstappen) | Existing remote 2026 transparent 720×2069 portrait. CSS crop, fade and restrained desaturation/tone only. Portrait sits behind car. |
| B1 car strips / B2 posters | Existing official assets for the real snapshot's 11 constructors; Verstappen and Hadjar's configured 2026 portraits | Remote source references, original years retained in prototype data and poster credits. Current team pairing comes from the latest race result, not historical constructor membership. |
| Race labels and standings | `data/live/snapshot.json`, as of `2026-10-11T12:00:00Z` | Latest completed current-season GP: Singapore, round 17, Max Verstappen / Red Bull. No data refresh or fictional statistics. Shared DEMO theme file contributes colors/names only. |
| Typeface | Existing Barlow Condensed font / `public/fonts/OFL.txt` | Existing SIL OFL asset, no new font dependency. |
| GSAP | Existing installed GSAP 3.15.0, `node_modules/gsap/dist/gsap.min.js` | Existing runtime served locally; package declares [Standard no-charge license](https://gsap.com/standard-license/). No paid or membership components added. |
| Fluid cursor, grain, lights and borders | Original prototype JavaScript, GLSL and CSS | Independently implemented 2D advection, pressure projection and dye. Procedural noise and lighting are surface effects, not car/person artwork. |
| Review media | `docs/screenshots/ui-refresh-prototypes/` | Actual local browser recordings and key-frame screenshots of the studies; these are review evidence, not interface backgrounds. |

Visual references only; **no component source code was copied or ported**:

- [Aceternity Spotlight](https://ui.aceternity.com/components/spotlight), [Lamp](https://ui.aceternity.com/components/lamp-effect), [Moving Border](https://ui.aceternity.com/components/moving-border), [Focus Cards](https://ui.aceternity.com/components/focus-cards), [Card Spotlight](https://ui.aceternity.com/components/card-spotlight), [Hover Border Gradient](https://ui.aceternity.com/components/hover-border-gradient), [Text Generate](https://ui.aceternity.com/components/text-generate-effect): public demos used as visual direction. No license claim is made for uncopied source; no Pro/member content used.
- [MotionSites public sections](https://motionsites.org/sections): visual hierarchy reference for A3 and B3. No template or paid prompt used.
- [Uiverse](https://uiverse.io/): button/loader visual direction. No individual element source copied.
- [React Bits Splash Cursor](https://reactbits.dev/animations/splash-cursor): visual reference. Its [actual license](https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md) is MIT **with Commons Clause v1.0**, not unqualified MIT. This study does not copy or port its implementation; `fluid.js` is independently written.

Official media remain subject to their owners' rights; configured remote references do not establish a redistribution license. This phase stays local. Full data/source limitations remain in the existing official-source documentation and the prototype overview.

## 2026-10-17 selected UI integration (phase two)

The user selected A3, the refined entrance, cursor OFF, B5 five lights, then explicitly added B1/B2/B3/B4/B6. These selected effects now run in the local formal website. The archived phase-one studies remain independent and unchanged.

- A3 reads the shared latest-GP winner and existing official intro/portrait manifests. The current saved result is Singapore 2026-10-11, Max Verstappen / Red Bull. The portrait stays behind the unchanged, nose-right car. Motion goes left to right; braking rotates the right nose downward. No horizontal flip, new image generation, image download or rehosting. The former image reflection is removed; the contact shadow is a radial fade without a rectangle.
- Existing prototype CSS/GSAP designs were adapted into scoped project components. B2 uses only planar rotation, bounded to ±2.5°. No 3D library, Framer Motion, new dependency, copied third-party component or paid template was added. Reference/license disclosures above still apply.
- Fluid cursor code remains in the archived study only and is not imported into the formal website. The thin-bar B5 alternative is not imported.
- B6 wraps actual heading text in word spans while preserving a complete accessible heading label, layout and emphasis. System reduced motion and the saved site motion preference stop these decorative effects; keyboard navigation skips heading and indicator interpolation.
- `docs/screenshots/ui-refresh-integrated/` contains actual localhost production-build review recordings and screenshots. The B5 assistant-pending recording explicitly uses browser transport interception because the real API key is absent. It makes no model call and demonstrates no generated answer.
