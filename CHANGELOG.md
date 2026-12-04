# Changelog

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
