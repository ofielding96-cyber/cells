# Changelog

## 1.2.0 – 2026-12-06: AQA curriculum compliance and scientific quality assurance

A curriculum and assessment release. There is no graphical redesign: the V1.1 environments and visuals are unchanged, and no feature was removed. The full audit is in [docs/CURRICULUM_AUDIT.md](docs/CURRICULUM_AUDIT.md); the requirement-by-requirement matrix is in [docs/AQA_COVERAGE.md](docs/AQA_COVERAGE.md).

### Bacterial population calculations are for both tiers

- Corrected throughout: mb_q2, xb4, Investigation E, the investigation menu and the formula sheet no longer call the calculation Higher Tier.
- Only giving the answer in standard form is Higher Tier. There are new HT items (gr_q2h, gr_q7h, mb_q4, xb4h), and they are marked correct only when written in standard form.
- New both-tier items vary the starting number and division time, and need time-unit conversions and data interpretation (mb_q5, gr_q4, gr_q5). A binary fission question has also been added.
- The exponential-growth assumption is stated in every prompt and tested.
- Log graphs and the limiting-factors model are moved into a labelled enrichment panel.
- The Practical Scientist badge now needs a correct bacterial calculation and is open to both tiers.

### Classification and pathways

- New `src/content/curriculum.js` classifies every hotspot objective, question and vocabulary term. The classes are GCSE Core, Higher Tier only, Supporting context and Beyond GCSE. Biology only is a separate flag.
- Hotspots are optional only when they contain no compulsory content. Optional hotspots never count towards the percentage, checkpoints, scores or badges.
- Hotspot cards show "What you need to know", with each objective tagged.
- New pathways: GCSE Foundation, GCSE Higher (default) and Advanced Exploration (an enrichment tracker that never changes the percentage). They are set from the intro, from Settings or with `?pathway=`.
- Pathways are independent of the Express, Core and Full lengths, and every pathway keeps access to every environment.
- The Core length now includes all three required practicals.

### Practicals and investigations

- **RP1 microscopy:**
  - ruled straight label lines;
  - a full drawing-conventions checklist;
  - safe low-power-first focusing;
  - an image-size calculation;
  - an explanation of microscope magnification vs drawing magnification vs screen magnification, with a question.
- **RP2 antimicrobials:**
  - one stated convention: total diameter including the disc;
  - table columns for total area (including the disc) and clear area (excluding the disc);
  - the water control shows no inhibition;
  - sterilised dishes and media, nutrient broth, and storing plates upside down;
  - factors affecting zone size;
  - "a larger zone does not prove a better treatment".
- **RP3 osmosis:**
  - justified exclusion of anomalies;
  - rate of water uptake, mean vs instantaneous;
  - percentiles from a fictional data set;
  - an animal and plant cell comparison diagram (burst, normal, shrink; the wall resists expansion);
  - all data labelled simulated.
- **SA:V:**
  - cuboid SA:V;
  - proportion reached vs distance diffused (diffusion is not faster in small cubes);
  - a compact comparison of exchange surfaces across lungs, small intestine, gills, roots and leaves, showing which expedition covers each in detail.
- **New Investigation F, "Cell size, estimation and resolution":**
  - cm, mm, µm and nm conversions;
  - standard form;
  - "how many times larger" and orders of magnitude;
  - grid estimation of relative area;
  - why we estimate;
  - a demo showing that enlarging a low-resolution image adds no detail;
  - simulated specimen images with identification and scale-bar questions;
  - calibrated, typical, illustrative and enlarged sizes.

### Content corrections

- **Diffusion:**
  - O₂, CO₂ and urea examples;
  - gases and solutions; no membrane needed;
  - channels are not required (facilitated diffusion is Beyond GCSE);
  - the specification's three factors.
- **Osmosis:** water crosses both ways; no net movement at equal concentrations.
- **Active transport:**
  - sugar absorption from the gut;
  - carriers can be passive; the ATP pump is a simplified example;
  - respiration off stops active transport only.
- **Cell cycle:**
  - the DNA doubles but the chromosome count (by centromeres) does not;
  - identical daughter cells;
  - mitosis for growth, development, repair and replacement;
  - phase names not needed.
- **Differentiation:**
  - "In mature animals, cell division is mainly restricted to repair and replacement";
  - differentiating cells acquire sub-cellular structures.
- **Stem cells:**
  - diabetes and paralysis as potential treatments;
  - viral infection risk;
  - therapeutic cloning "not rejected", which reduces the risk but does not guarantee success.
- **Root hair cell:** the full plant-cell structure is stated; not all plant cells have chloroplasts.
- **3D scale bar:** "valid only at the plane in focus".

### Assessment

- 49 new items across checkpoints, exam practice and investigations. Every item now has spec, tier, class and Biology-only metadata.
- Assessment-objective labels corrected by what pupils actually do: os_q2, st_q2, micro_eval and mb_ctrl.
- Question headers show "Higher Tier only", "Biology only", "Context" and "Beyond GCSE" tags.
- On Foundation, exam scores exclude HT items.

### Documentation and tests

- New: [docs/CURRICULUM_AUDIT.md](docs/CURRICULUM_AUDIT.md), with the cross-expedition allocation table.
- Rewritten: [docs/AQA_COVERAGE.md](docs/AQA_COVERAGE.md).
- Updated: README, SCIENCE_NOTES (§9), LIMITATIONS, TESTING and DEPLOYMENT (pathway links).
- New regression checks for classification, Foundation access to bacterial calculations, enrichment not affecting completion, standard-form marking, inhibition-zone conventions, water uptake, percentiles, drawing scale and pathways.
- Result in the development container: **1397 automated checks passed**, using headless Chromium with software WebGL. No classroom or real-device testing has been done.

### Not done

- **Micrograph gallery.** No image with a licence that could be verified was available, so the gallery was not added. The simulation is kept, and every image is labelled.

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
