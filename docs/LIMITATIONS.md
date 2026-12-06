# Limitations

## Not yet done or verified

- **No testing on real hardware or in a classroom.** All automated testing ran in headless Chromium with software WebGL (SwiftShader) in a cloud container. Performance on real school laptops, Chromebooks, iPads and interactive whiteboards has **not** been measured. See [TESTING.md](TESTING.md).
- **No external expert review.** The science was written against the AQA specification, but a subject specialist has not reviewed it.
- **No student or teacher trials.** Timings for Express, Core and Full are estimates.
- **No genuine micrographs.** All microscope views are simulated, and every image is labelled SIMULATED or ILLUSTRATIVE. Version 1.2 again did not add a micrograph gallery: Wikimedia Commons could not be reached from the build environment, and the images supplied with the brief were watermarked or had no licence information. Questions on interpreting unfamiliar images use simulated images and described scale bars. See SCIENCE_NOTES §1 for how licensed images could be added.
- **Curriculum classification not externally reviewed.** The Core / Higher Tier / Supporting / Beyond GCSE classification and the Biology-only flags (V1.2) follow the published specification text. They have not been checked by AQA, an examiner or another teacher. See [CURRICULUM_AUDIT.md](CURRICULUM_AUDIT.md).
- **Partially covered specification points:** algal cell walls and cloning plants from meristems are in the text but have no dedicated question. Isotonic and energy drinks in sport (WS 1.5) are not included.
- **Cross-expedition allocation not verified.** Exchange surfaces are compared only briefly here; the detail is allocated to the Digestive, Respiratory, Botanical and Bloodstream expeditions. Those apps were not changed or checked in this release.
- **English only.** UI strings are gathered in `src/i18n/strings.js`, but no translations are supplied. Much of the content text in `src/content/` is not yet keyed for translation.
- **Screen-reader testing** has been automated (ARIA roles, labels, live regions, keyboard paths). It has not been tested with NVDA, JAWS, VoiceOver or TalkBack.

## Scientific simplifications

- The plant cell's vacuole fills about 56% of the cell, less than the 80–90% typical of many mature plant cells. The cytoplasm layer is drawn thicker so that chloroplasts fit at a visible size. See SCIENCE_NOTES §8.
- The leaf section is a small block (≈ 240 × 44 µm in area) with simplified cell shapes. Veins (xylem and phloem in the leaf) are not shown, and guard-cell wall thickening is not modelled.
- In the bacterium, the supercoiled chromosome is drawn far thicker and much shorter than real DNA (a real *E. coli* chromosome is about 1.6 mm long when stretched out).
- 3D models are illustrative. The number of organelles and ribosomes is far lower than in real cells, the cytoplasm is shown semi-transparent and uncrowded, and colours are conventional rather than real.
- Within a calibrated environment, some structures are deliberately enlarged or shortened so they can be seen: ribosomes enlarged, flagella and axons shortened. Each such change is stated in the scale panel.
- The specimen gallery, membrane, cell cycle and stem cell environments are not calibrated. No scale bar is shown there, by design.
- The particle simulations use a few hundred enlarged particles with simplified rules. The osmosis model makes water cross less freely from the more concentrated side, as a stand-in for water potential. It shows the right direction and qualitative behaviour, but random fluctuations can briefly go either way, particularly in the "equal" case.
- The cell-cycle model shows 4 chromosomes, not 46, and stage durations are not proportional to real ones.
- All investigation data are simulated, with seeded random variation. They are not real measurements and should not be presented as such.
- The antimicrobial practical uses a fictional strain and generic "Antibiotic A/B" and "Antiseptic C" rather than real products.

## Assessment

- Pathways change only what counts towards the percentage, scores and badges. On Foundation, Higher Tier-only items (standard form for bacterial populations) are still shown and can be attempted, but are not counted. Supporting-context questions inside checkpoints are counted; supporting-only and Beyond GCSE hotspots are not.
- Percentiles use the nearest-rank method, which is stated in the app. Other methods (interpolation) give slightly different answers for some data sets.
- The estimation task accepts a range (± 4 percentage points). It cannot check how the pupil counted squares.
- Extended (6-mark) answers are **self-assessed** against an indicative mark scheme and level descriptors. The app deliberately does not keyword-mark them, so the score depends on honest self-assessment.
- Calculation marking accepts equivalent forms (standard form, ×, x, ^, commas, units) and stated rounding tolerances. Unusual notations may still be rejected. The feedback shows the worked method.

## Technical

- Progress is stored in `localStorage` for one browser on one device. Clearing site data, private browsing or a different device means progress is lost. Export the HTML report to keep a record.
- WebGL is required. If WebGL is unavailable or the context is lost, a recovery message is shown.
- The `dist/app.js` bundle is about 1.0 MB minified (about 295 kB gzipped). There is no service worker, so "offline" means the page keeps working after loading. It cannot be opened for the first time without a connection.
- Pointer lock (mouse-look) is optional. Some managed school browsers block it; drag-to-look always works.
- Speech narration uses the browser's built-in speech synthesis. The available voices vary by device, and narration may be silent where none is installed.
- Auto quality uses simple device checks (cores, mobile, software renderer). It does not adapt to the frame rate during use. Use `?quality=low` on slow machines.
