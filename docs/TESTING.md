# Testing

## How to run

```bash
npm install
```

```bash
npm run build
```

```bash
npm test
```

`tests/run.mjs` starts a static server on a free port and runs two parts:

1. **Node checks**: content and model functions, with no browser.
2. **Browser checks**: Playwright with headless Chromium. WebGL runs on the SwiftShader software renderer:

   ```
   --use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader
   ```

Playwright is loaded with `require('playwright')`, and a Chromium build must be available. In the development container these were pre-installed. Elsewhere, install Playwright and a browser:

```bash
npm i -D playwright
```

```bash
npx playwright install chromium
```

A full run takes about 5–9 minutes with software rendering.

## Latest result

**805 passed, 0 failed** (version 1.1.0). This was on the final build in the development container (headless Chromium, SwiftShader). Version 1.0.0 had 786 checks; 1.1.0 added 19 scientific-geometry checks.

## What is checked

| Section | Examples |
|---|---|
| Content integrity | There are 45–60 hotspots with unique IDs, and each has an explanation, structure→function, narration, vocabulary (all defined) and a quick check. Every stop belongs to a checkpoint, and every checkpoint has a challenge. Scale-step and station targets exist. Question IDs are unique and every question has an AO label. Each MCQ has one correct answer, each calculation has a worked solution, and each 6-mark question has levels and indicative content. The three required 6-mark questions are present. Every environment has a field task. Routes and missions reference real stops, hotspots, field tasks and exam sections. There are 8 named badges, and the organelle badge's hotspots exist. Syllable and word-part entries are vocabulary terms. |
| Calculation marking | `parseNumber` accepts `5 × 10^-3`, `5x10^-3`, `5×10⁻³`, `5e-3`, `1/200`, `1,000`, `1 000`, `×400`, trailing units such as `25 µm`, and `%`. Answers within the rounding tolerance and in standard form are accepted. Wrong values and wrong units are rejected, and a units mistake gets specific feedback. |
| Investigation models | Osmosis data are reproducible from the seed, cₛ is in a realistic range, and the model gains mass in water, loses mass at 1.0 mol/dm³ and is zero at cₛ. Zero-crossing interpolation is correct. Graticule calibration is correct (3.6 and 14.4 µm per division). SA:V ratios are correct, and the small cube changes completely first. 2ⁿ growth is correct. |
| Boot | No page errors. The briefing shows on the first visit. `localStorage` uses only `cellularExpedition.*` keys. |
| Every location | All 28 stops are visited and each environment builds without errors. Every hotspot has a 3D anchor and all 60 markers are created. |
| Hotspots | Markers are visible in the animal cell. A hotspot opens with the keyboard (focus + Enter) and shows a card with structure → function. Discovery is recorded. |
| Scale system | The scale HUD is present. A calibrated view shows a scale bar; an illustrative view shows none and is labelled. Changes are announced (aria-live). A scale step travels to the organelle level. The compare tool opens and its equal-size mode is labelled not to scale. The specimen inspector opens. |
| Field tasks | Structures are pickable. The animal-cell identification task completes from scene picks, then shows its follow-up question. The turgor task completes from the environment controls. |
| Membrane simulator | Osmosis: in a concentrated outside solution, water leaves the cell and the membrane moves inwards within 30 s. Diffusion, active transport and the "equal" and "dilute" cases were checked with separate scripts during development, not in `npm test`. |
| Scientific geometry (1.1) | The plant cell passes `checkCompartments()` in the turgid, flaccid and plasmolysed states. This means every organelle is inside the membrane and outside the vacuole, cell sap is only in the vacuole, and the nucleus is placed correctly. The plant and animal cut-aways switch on and off. Each chloroplast has at least 5 grana made of separate discs. In the leaf section, every chloroplast is inside a mesophyll or guard cell, none is in the epidermis, and stomata and spongy mesophyll are present. No bacterial ribosome is directly in front of the inside viewpoint, and plasmids are a different colour from the chromosome. The membrane panel shows no `null`, `undefined` or `NaN`, and names channel and carrier proteins in all three modes. |
| Cell cycle | Jumping to mitosis shows doubled DNA with the chromosome number unchanged. Cytokinesis produces two cells. |
| Investigations | All five open. Microscopy is labelled as simulated and the microscope view carries a SIMULATED label. A calculation accepts standard form (6.4 × 10^1 = 64). |
| Journal, exam and report | There are 10 journal tabs and each renders without errors. 6-mark questions are present in exam practice and are self-assessed (no keyword marking). Report export is available. |
| Laboratory hub | The stations menu (T) opens and lists all stations. A station transition works. Return to lab (Q) keeps progress. Progress persists after a reload. |
| Accessibility | Every visible button has an accessible name. The high contrast and reduced motion settings apply. The vocabulary list shows syllables and word parts. There are no console errors in the walkthrough. |
| URL parameters | `?mission=microscopy`, `?quality=low`, `?stop=…&intro=0`, and a small touch-screen viewport (390×844). |

Screenshots were also taken throughout development and inspected manually, covering every environment, investigation, the journal and the report. For 1.1, before and after screenshots of 11 views are in `docs/screenshots/before/` and `docs/screenshots/after/` (1440×900, high quality, software rendering).

The plant compartment and leaf checks were also run separately at `?quality=high` and `?quality=low`, with zero violations at both. `npm test` runs at the automatic quality setting.

## What has NOT been tested

- **Real hardware.** No tests were run on real GPUs, school laptops, Chromebooks, tablets or interactive whiteboards. The test prints a frame rate with software WebGL (about 16 fps in the container), which says **nothing** about real devices.
- **Other browsers.** Firefox and Safari/WebKit were not run. The code avoids browser-specific APIs, but this is unverified.
- **Assistive technology.** No testing with real screen readers (NVDA, JAWS, VoiceOver, TalkBack) or switch access.
- **Classrooms.** No teachers or students have used it, and no timing of the routes in real lessons.
- **Long sessions.** Memory use over a full 2-hour session has not been profiled.

### Suggested manual checks before classroom use

1. Open the app on the school's typical laptop and try Auto quality, then `?quality=low`.
2. Complete the Express route and check the time taken.
3. Test with the school's web filter and managed browser (pointer lock, downloads, `localStorage`).
4. Try keyboard-only use and a screen reader on one route.

## Version 1.2 regression checks

Added to `tests/run.mjs`. These are automated checks in Node and headless Chromium, not classroom or real-device tests.

- **Classification:**
  - every question (checkpoints, exam and investigations) has curriculum metadata, and every metadata entry refers to a real question;
  - every hotspot is classified;
  - no legacy `ht` flags remain.
- **Tiering:**
  - only 4.1.1.6 standard-form items are Higher Tier, and each requires standard form;
  - the bacterial calculations (mb_q2, mb_q5, xb4, gr_q1, gr_q2, gr_q4, gr_q5) and the πr² items are Foundation and Higher.
- **Biology-only flags:** culturing items are flagged; combined-science items are not.
- **Pathways:**
  - Foundation counts the bacterial calculations and excludes only HT items;
  - Higher and Advanced count HT;
  - an unknown pathway falls back to Higher;
  - `?pathway=foundation` works in the browser.
- **Completion criteria:**
  - discovering enrichment hotspots never changes the percentage on any pathway;
  - required hotspots do;
  - the Foundation microbiology checkpoint completes without the HT item, and the Higher one does not;
  - the exam score includes or excludes xb4h by pathway;
  - badges never require optional hotspots.
- **Marking:**
  - `isStandardForm` accepts and rejects the expected notations;
  - HT items reject correct values that are not in standard form, and show a hint in the browser;
  - Foundation items accept any correct form.
- **Inhibition zones:**
  - total area includes the disc and clear area excludes it;
  - the control has a clear area of 0;
  - xb8 marks the clear area;
  - every zone calculation states its convention;
  - the browser table shows both area columns.
- **Water uptake:** rate = mass ÷ time.
- **Percentiles:** nearest-rank values; the 50th percentile is not the mean.
- **Size:**
  - unit conversions and orders of magnitude;
  - the estimation answer is in a sensible range;
  - image size = real size × magnification;
  - drawing labels use ruled lines;
  - drawing magnification is distinguished from microscope magnification.
- **SA:V:** the same distance is diffused into every cube; the proportion reached differs.
- **Investigations:** all six investigations open, including the new F. Size; the size investigation shows labelled SIMULATED images.
- **Low graphics quality:** `?quality=low` still boots without errors (existing check).

V1.2 result in the development container: **all checks passed** (see the CHANGELOG for the count). There were no V1.1 regressions: every earlier check still runs and passes.
