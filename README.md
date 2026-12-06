# Cellular Expedition: Beyond the Microscope

An immersive, first-person 3D virtual biology expedition into cells, for GCSE Biology. It covers **AQA GCSE Biology (8461) Section 4.1 Cell biology** (4.1.1.1 to 4.1.3.3), including three required practicals:

- microscopy;
- osmosis in potato tissue;
- antimicrobial effectiveness (microbiology).

It is the third expedition in a series, after the Bloodstream and Digestive expeditions. It is a **separate, standalone app** and does not change or depend on the other two.

- Runs entirely in the browser. There is no backend, account, API key or tracking.
- Progress is saved in `localStorage` under the `cellularExpedition.*` namespace. This means it is per browser and per device.
- Works offline once the page has loaded. All models, textures, sounds and microscope views are generated procedurally; nothing is downloaded at run time.
- Designed for GitHub Pages, using relative paths only.

## Quick start

```bash
npm install
```

```bash
npm run build
```

```bash
npm run serve
```

Then open <http://localhost:8080/>. Any static file server works; opening `index.html` directly from disk also works in most browsers, because the bundle is a classic script rather than a module.

## What is in it

| | |
|---|---|
| **Research laboratory hub** | A walkable lab with benches leading to each station. Moving to a station plays a "miniaturisation" transition. You can return to the lab at any time with **Q**, and the **Stations** menu (**T**) is keyboard accessible. A guided route visits everything in order. |
| **Environments** | A animal cell · B plant cell · C bacterial cell · D specialised cell gallery (sperm, nerve, muscle, root hair, xylem, phloem and optional extras) · E membrane transport (diffusion, osmosis, active transport) · F cell cycle and mitosis · G stem cells and differentiation. There are 28 stops in total across tissue, cell, organelle and molecular views. |
| **Scale system** | Four scale levels (tissue, cell, organelle, molecular) with announcements when the level changes. A calibrated scale bar is shown **only** where the view really is calibrated; illustrative views say what has been enlarged. There is a relative-size compare tool (true relative size, or representative mode) and a 3D specimen inspector. |
| **Hotspots** | 60 hotspots. Each has an explanation, a misconception, vocabulary, narration text and a quick question, with each learning objective classified as GCSE Core, Higher Tier only, Supporting context or Beyond GCSE, plus a separate Biology-only flag. Hotspots with only context or enrichment are optional and never count towards progress. |
| **Field tasks** | 10 interactive tasks inside the environments, for example identifying structures by clicking them, setting turgid, flaccid or plasmolysed cells, a fair test of temperature and diffusion, switching off respiration in active transport, and pausing mitosis to count chromosomes. Every click task has a keyboard alternative. |
| **Investigations** | A Microscopy (required practical) · B Osmosis in potato (required practical) · C Antimicrobials (required practical; fictional non-pathogenic strain, incubated at 25 °C, zone area by πr²) · D Surface area to volume ratio and exchange surfaces · E Bacterial population growth (2ⁿ; Foundation and Higher Tier, with standard form as the Higher Tier extension; log and logistic graphs as enrichment) · F Cell size, estimation and resolution. All data are **simulated**. |
| **Assessment** | Checkpoint challenges plus an exam section: multiple choice, calculations, sequencing and matching, and **three 6-mark questions** (specialised cells, the osmosis practical, stem cells). Questions are labelled AO1, AO2 or AO3. Calculations accept equivalent forms and sensible rounding. Extended answers are **self-assessed against a mark scheme**, not keyword-marked. |
| **Journal** | 10 tabs: observations, diagrams, comparisons, vocabulary, tasks, predictions, investigations, calculations, exam and summary. It can be exported as an HTML report or printed. |
| **Badges and certificate** | 8 badges earned by demonstrated understanding, and a completion certificate for the chosen route. |
| **Vocabulary** | 84 key terms with syllable breaks and word parts (for example *cyto-* = cell). Terms are highlighted where they appear. |
| **Pathways** | GCSE Foundation, GCSE Higher (default) and Advanced Exploration. A pathway decides what counts towards progress and scores; every pathway can open every environment. Foundation includes all three required practicals and the bacterial population calculations. |
| **Modes** | Lengths: Express (15–20 min), Core (50–70 min, all three required practicals), Full (90–120 min); plus seven topic missions. Guided route or free exploration. |
| **Accessibility** | Full keyboard operation, screen-reader announcements, reduced motion, high contrast, large text, a dyslexia-friendly font option, syllable and word-part display, optional read-aloud narration (browser speech), adjustable look sensitivity and pausing the biology (**B**). |
| **Quality** | Auto, low and high. Auto chooses low on phones, tablets, machines with 2 or fewer cores and software (non-GPU) graphics. |

## URL parameters

| Parameter | Effect |
|---|---|
| `?mission=<id>` | Start a topic mission: `structure`, `microscopy`, `specialised`, `transport`, `mitosis`, `stem`, `microbiology`. |
| `?pathway=foundation\|higher\|advanced` | Set the curriculum pathway (what counts towards progress and scores). |
| `?quality=low\|high` | Force a quality setting, for example on slow school laptops. |
| `?stop=<stopId>&intro=0` | Teacher link: jump straight to a stop and skip the intro. Examples: `?stop=t_osmo&intro=0`, `?stop=lab_micro&intro=0`. |

## Controls

- **Guided route:** Next and Previous, or **N** and **P**. Drag or use the arrow keys to look around.
- **Free exploration:** **W A S D** or the arrow keys to move. Inside cells, **R**/Space moves up and **F**/**C** moves down. Hold **Shift** to go faster.
- **G** switch mode · **T** stations · **Q** return to lab · **J** journal · **H** help · **B** pause or resume the biology · **E** interact · **Esc** close.

## Project layout

```
index.html           single page; loads dist/app.js and css/style.css
css/style.css
dist/app.js          built bundle (committed, so GitHub Pages needs no build step)
src/main.js          renderer, camera, quality, loop
src/app.js           App shell: HUD, panels, intro, settings, stations, transitions
src/core/            state (localStorage), progress and badges, audio
src/nav/             first-person navigator (guided and free)
src/world/           procedural geometry, materials, textures, environments (envs/);
                     leaf.js is a reusable leaf cross-section, envs/plantcell.js the compartmentalised plant cell
src/content/         stops, checkpoints, hotspots, field tasks, questions, vocabulary, routes
src/ui/              hotspots, scale HUD and compare tool, inspector, investigations,
                     environment controls, journal, quiz, report and certificate
src/i18n/strings.js  UI strings (English; structure ready for translation)
scripts/serve.mjs    tiny static server for development
tests/run.mjs        content tests + Playwright browser tests
docs/                science notes, limitations, testing, deployment, AQA coverage;
                     screenshots/before and screenshots/after compare versions 1.0 and 1.1
```

## Documentation

- [docs/AQA_COVERAGE.md](docs/AQA_COVERAGE.md): the V1.2 coverage matrix: every specification point with classification, source, activity, assessment evidence, action and status.
- [docs/CURRICULUM_AUDIT.md](docs/CURRICULUM_AUDIT.md): the V1.2 audit report: findings, classification rules, pathways, cross-expedition allocation table, assessment audit and what remains partial.
- [docs/SCIENCE_NOTES.md](docs/SCIENCE_NOTES.md): scientific basis, scale calibration, models and image policy.
- [docs/LIMITATIONS.md](docs/LIMITATIONS.md): known simplifications and limits.
- [docs/TESTING.md](docs/TESTING.md): what has been tested, and how.
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md): publishing on GitHub Pages.
- [CHANGELOG.md](CHANGELOG.md)

## Licence

MIT for the code. All models and images are generated by the program. The app does not include any third-party micrographs; see SCIENCE_NOTES for how licensed micrographs could be added.
