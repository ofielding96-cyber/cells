# Changelog

## 1.1.0 – 2026-12-06: scientific visual refinement

A refinement release. No content, assessment, investigation, journal, progress, achievement, accessibility or mission-link behaviour was removed or redesigned. Before and after screenshots of 11 views are in `docs/screenshots/`.

### Lighting and clarity

- Less murk: lighter fog in the animal cell, bacterium and leaf views.
- Cytoplasm particles fade out near the camera, so they no longer block the foreground.
- Shared clipping plane for cut-away views.

### Animal cell

- Mitochondria have a smooth outer membrane and a continuous folded inner membrane (cristae), with both membrane rims visible at the cut face. The close-up mitochondrion is shown cut open.
- Chromatin is an irregular network with denser patches, not tangled rods.
- Less cytoskeleton clutter.
- Ribosomes are kept out of the camera's path at the viewpoints.
- New optional cut-away view.

### Plant cell (rebuilt in `src/world/envs/plantcell.js`)

- A clear, large permanent vacuole with a visible boundary. The tonoplast is named as Beyond GCSE.
- Cell sap is only inside the vacuole.
- Every chloroplast, mitochondrion and ribosome, and the nucleus, sits in the cytoplasm layer between the membrane and the vacuole, in the turgid, flaccid and plasmolysed states.
  - This is checked mathematically by `checkCompartments()`.
  - The nucleus sits at the side of the cell, against the membrane.
- Cut-away slice view with a colour legend. It is on by default at the cut-away stop.

### Chloroplast

Double-membrane envelope, stroma, and many grana made of separate thylakoid discs joined by stroma lamellae. It is no longer drawn as solid cylinders, and the inspector shows it cut open.

### Leaf tissue (new reusable module `src/world/leaf.js`)

- A calibrated transverse section, cut open at the front, with all layers:
  - waxy cuticle;
  - upper epidermis without chloroplasts;
  - elongated, closely packed palisade cells;
  - irregular spongy mesophyll with air spaces;
  - lower epidermis with stomata and guard cells.
- Every chloroplast is inside a cell, checked by `check()`.

### Bacterium

- The main chromosome is supercoiled and golden. Plasmids are smaller teal rings, clearly distinct from it.
- Ribosomes are fewer and darker, and none sit in front of the inside viewpoint.
- New inside viewpoint near one pole of the cell.
- Colony rods have varied tilts.
- Optional structures and their caveats are unchanged.

### Membrane transport

- Phospholipids have thicker tails.
- Channel proteins are violet and carrier proteins (pumps) are orange. Both span the bilayer and stand proud of it, and both are present in every mode.
- Sugar is now drawn white, so it is not confused with the carriers.
- A legend separates passive from active transport.
- A note explains the ATP simplification when respiration is switched off.
- Fixed: the statistics panel printed "null" in the diffusion and active-transport modes.
- The pumps now move with the membrane during osmosis.

### Science quality assurance

- The antimicrobial practical now distinguishes disc diameter, zone-of-inhibition diameter and area.
- Microscope view: documented that only structures above the light-microscope resolution limit are drawn.
- Fixed a wrong comment about the graticule span.
- Hotspot texts updated to match the new colours and structures. There are still 60 hotspots.
- No micrograph gallery was added, because no images with a confirmed licence were available.

### Tests

19 new scientific-geometry checks covering:

- plant compartments in every state;
- both cut-aways;
- chloroplast grana;
- the leaf chloroplast placement;
- the bacterial ribosomes and plasmid colour;
- the membrane panel text.

`npm test`: **805 passed, 0 failed** (headless Chromium, software WebGL).

## 1.0.0 – 2026-12-04

First release of **Cellular Expedition: Beyond the Microscope**, the third app in the expedition series. It is a standalone app built on the Digestive Expedition engine; the Bloodstream and Digestive apps are unchanged.

### Phase 1: foundation and cell environments

- Engine taken from Digestive Expedition: first-person navigator (guided and free modes), hotspot layer, quality settings, audio, `localStorage` progress (now namespaced `cellularExpedition.*`), i18n structure.
- Research laboratory hub with benches, a stations menu (**T**), return to lab (**Q**) and a miniaturisation transition (shortened when reduced motion is on).
- Environments A (animal cell), B (plant cell) and C (bacterium), each with tissue, cell and organelle views.
- Scale system:
  - four levels (tissue, cell, organelle, molecular) with on-screen and screen-reader announcements;
  - a scale bar only in calibrated views;
  - a relative-size compare tool (true relative and representative modes);
  - a 3D specimen inspector.

### Phase 2: specialised cells, transport, cell division and stem cells

- Environment D: specimen gallery (sperm, nerve, muscle, root hair, xylem, phloem and optional extras).
- Environment E: membrane simulator for diffusion, osmosis and active transport, with live counts and net-flux plot. The random walk is frame-rate independent.
- Environment F: cell cycle with play, pause, scrub and stage jumps, and a chromosome close-up.
- Environment G: stem cells and differentiation, with evidence cards.
- Environment controls panel for each environment: turgor, optional bacterial structures, mitochondria count, transport sliders, and cycle playback.

### Phase 3: investigations

- A Microscopy (required practical): slide preparation, simulated microscope, graticule measurement, drawing, calculations and evaluation.
- B Osmosis (required practical): seeded simulated data, anomaly ticking, % change, mean, graph and zero crossing.
- C Antimicrobials (required practical): a fictional harmless strain at 25 °C, a measurable plate, and πr².
- D Surface area to volume ratio, using agar cubes.
- E Bacterial population growth: 2ⁿ, log axis and limiting factors.

### Phase 4: content and assessment

- 60 hotspots, tagged Core, Higher Tier or Beyond GCSE, each with a misconception, vocabulary, narration and a quick check.
- 10 field tasks, each with a keyboard alternative.
- Checkpoint challenges and exam practice, labelled AO1, AO2 or AO3:
  - three 6-mark questions (specialised cells, the osmosis practical, stem cells), self-assessed against levels;
  - calculation marking that accepts equivalent forms and rounding.
- Journal with 10 tabs; HTML report export and printing; 8 badges; a completion certificate.
- Express, Core and Full routes, and 7 topic missions (`?mission=`).
- 84-term vocabulary list with syllables and word parts.

### Phase 5: quality assurance and documentation

- Automated test suite (`npm test`): 786 checks, all passing, in headless Chromium with software WebGL.
- Fixes found by testing:
  - `×400` input parsing;
  - membrane-transport calibration label (it is now illustrative);
  - the cytokinesis jump;
  - the osmosis field-task direction;
  - the osmosis model, which now starts with exact proportions and uses solute-dependent water crossing, so equal solutions give no net movement;
  - microscope rendering performance (a single blur pass);
  - visibility of the microbiology plate lawn and zones.
- Documentation: README, AQA_COVERAGE, SCIENCE_NOTES, LIMITATIONS, TESTING, DEPLOYMENT.
