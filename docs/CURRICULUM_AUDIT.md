# Curriculum audit report: Cellular Expedition V1.2

**Scope.** AQA GCSE Biology (8461), Section 4.1 Cell biology: every requirement from 4.1.1.1 to 4.1.3.3.

**Method.** The published specification text was checked line by line against the V1.1 source code:
- hotspots
- checkpoint questions
- exam practice
- investigations
- field tasks
- environment controls
- progress and badge rules

Each requirement's result is recorded in [AQA_COVERAGE.md](AQA_COVERAGE.md). This report summarises:
- what was wrong;
- what changed;
- the classification rules;
- the cross-expedition allocation;
- what remains partial or unverified.

This audit was carried out by the developer against the published specification. It has not been reviewed by AQA, an examiner or an external subject specialist.

## 1. Key findings in V1.1

| # | Finding | Severity | Fix in V1.2 |
|---|---|---|---|
| 1 | **Bacterial population calculations were labelled Higher Tier only.** This affected mb_q2, xb4, gr_q1, gr_q2, the Investigation E heading "Calculate (Higher Tier)", the Investigation E spec tag "4.1.1.6 (HT)", the investigation menu and the journal formula sheet. The specification makes only *expressing the answer in standard form* HT. Foundation pupils were being told that compulsory content was optional. | High | All population calculations are now Foundation and Higher (tier FH). Separate HT items (gr_q2h, gr_q7h, mb_q4, xb4h) test standard form, and they are marked correct only when the answer is written in standard form. New both-tier items vary the starting number and division time and need unit conversions (mb_q5, gr_q4, gr_q5). The exponential-growth assumption is stated in every prompt and tested (gr_q6). |
| 2 | **"EXT" hotspots counted towards completion**, and some EXT hotspots held compulsory content. For example, `h_a_chromatin` explains why chromosomes are not visible between divisions; `h_t_membrane` explains "partially permeable". | High | Classification moved to per-objective level (`HOTSPOT_CLASS`). A hotspot is optional only if it has **no** Core or HT objective. Optional hotspots never count towards the percentage, checkpoints or badges. They are tracked separately as "enrichment" on the Advanced pathway. |
| 3 | No Biology-only flag. Culturing microorganisms (4.1.1.6) is in Separate Biology only. | Medium | A `bio` flag on hotspots, questions, vocabulary and investigations. Shown as a "Biology only" tag. It is independent of tier. |
| 4 | Antimicrobial practical: one area convention only. The control disc was modelled as a "6 mm zone". | High (scientific) | Total diameter is measured **including** the disc. The table shows both the total area including the disc and the clear area excluding the disc. The water control shows **no inhibition** (clear area 0), and the disc is never treated as inhibited growth. Every zone question states its convention. |
| 5 | RP1 drawings: labels were free text with a dot. There was no explanation that a drawing's magnification differs from the microscope's, or that screens resize images. | Medium | Ruled straight label lines (click the structure, then the label position). A full drawing-conventions checklist. A question on image size from real size. A screen-magnification question and explanation. |
| 6 | Missing maths skills named in the specification: **rate of water uptake** and **percentiles** (4.1.3.2); estimation of relative size or area (4.1.1.2). | High | Inv B steps 5–6 (mean vs instantaneous rate; percentiles from a fictional data set, distinguished from percentage change). Inv F step 3 (grid estimation). New exam items xb6 and xb7. |
| 7 | Missing knowledge: urea and CO₂ as diffusion examples; sugar absorption from the gut by active transport; the animal-cell osmosis comparison (burst or shrink); the exchange-surfaces comparison; "in mature animals, cell division is mainly restricted to repair and replacement"; acquiring sub-cellular structures during differentiation. | Medium | Hotspot text, an Inv B diagram, Inv D step 4 and new questions (see the matrix). |
| 8 | Diffusion factors listed "distance" alongside the specification's three factors (gradient, temperature, membrane surface area). | Low | Text now lists the specification's three factors and explains distance in the context of exchange surfaces. |
| 9 | SA:V wording implied diffusion is faster in small cubes. | Medium (misconception) | The model shows the same distance diffused in every cube; a larger proportion is reached in small cubes. Mark scheme corrected; new item sav_prop. |
| 10 | Active transport shown only as an ATP pump. The respiration-off switch did not say that diffusion and osmosis continue. | Low | Carriers can be passive; ATP pumps are a simplified example. Respiration off stops active transport only. |
| 11 | The Core route lacked the microbiology required practical. | Medium | The Core length includes all three required practicals. |
| 12 | No estimation activity and no magnification-versus-resolution demonstration. Images were never labelled by type. | Medium | New Investigation F. Image-type labels: genuine light micrograph, genuine EM, false-colour EM, simulated, illustrative diagram. |
| 13 | The 3D scale bar said "at centre of view" without explaining perspective. | Low | Now "valid only at the plane in focus", with a tooltip explanation. |
| 14 | Stem cell wording implied established cures and absolute protection from rejection. | Medium | "May be able to help conditions such as diabetes and paralysis (most still being researched)". Therapeutic cloning: cells "are not rejected", which "greatly reduces the risk of rejection" but does not guarantee success. Viral infection risk stated. |

## 2. Classification rules

These are implemented in `src/content/curriculum.js`, which is the single source of truth.

1. **GCSE Core** is examinable at both tiers.
2. **Higher Tier only** applies to the one HT statement in 4.1: expressing a bacterial population in standard form.
3. **Supporting scientific context** helps understanding or is examined in another topic, for example DNA as a double helix (4.6) and the words tissue and lignin (4.2). It is shown and can be assessed in practice questions, but supporting-only hotspots do not count towards completion.
4. **Beyond GCSE** covers enrichment: ER, Golgi, cristae, grana and acrosome names; phospholipids, channel proteins and ATP; mitosis phase names; log and logistic growth; water potential. It **never** counts towards completion, scores or badges.
5. **Biology only** is a separate flag (4.1.1.6). It is not a tier.
6. Classification is applied to each learning objective, question and vocabulary term. A hotspot that contains any Core or HT objective is never optional.

## 3. Pathways and completion

| Pathway | Counts towards % and scores | Notes |
|---|---|---|
| GCSE Foundation | Core | Includes all three required practicals and the bacterial population calculations. Only HT standard-form items are excluded (they remain visible and can be attempted). |
| GCSE Higher (default) | Core + HT | |
| Advanced Exploration | Core + HT | Adds an enrichment tracker ("Enrichment n/m" in the progress tooltip). Enrichment never changes the percentage. |

Pathways and expedition lengths are independent: Express, Core and Full are lengths. Every pathway keeps access to every environment, hotspot and investigation.

How to set the pathway:
- the intro screen ("Choose your pathway");
- Settings → Curriculum pathway;
- a teacher link with `?pathway=foundation|higher|advanced`.

## 4. Cross-expedition allocation

Cellular Expedition introduces the general principles. The detailed treatment of each organ system belongs to the expedition listed. The table in Inv D step 4 is a compact comparison and states where the detail lives.

| Topic | Introduced in Cellular | Detailed treatment in |
|---|---|---|
| SA:V ratio and the need for exchange surfaces and transport systems | **Cellular** (Inv D, xa5, xb3, tr_q3, sav_*) | Cellular |
| General principles of effective exchange surfaces (area, thin membrane, blood supply, ventilation) | **Cellular** (Inv D step 4) | Cellular |
| Small intestine (villi) | Compact row in the Inv D table; sav_exchange | **Digestive** expedition |
| Sugar absorption by active transport in the gut | `h_t_active` text | **Digestive** expedition |
| Lungs (alveoli) | Compact row; sav_exchange; tr_q4 (O₂/CO₂) | **Respiratory** expedition |
| Fish gills | Compact row; sav_exchange | **Respiratory** expedition |
| Roots (root hairs), water and mineral uptake | Env D root hair cell; compact row | **Botanical** expedition |
| Leaves as an exchange surface | Compact row; Env B leaf section | **Botanical** expedition |
| Transport systems (blood circulation; xylem and phloem transport) | Named as the reason large organisms need transport; xylem and phloem as specialised cells | **Bloodstream** (animals) and **Botanical** (plants) expeditions |
| Urea excretion by the kidney | Diffusion example only (xa7, tr_q4) | Outside 4.1 (4.5 Homeostasis) |

The other expedition apps were not modified in this release, and they have not been checked against this table.

## 5. Assessment audit

Every question was checked for:
- accuracy;
- classification and tier;
- command word;
- marks;
- maths;
- assessment objective (by what the pupil actually does);
- demand.

| Item | Change | Reason |
|---|---|---|
| mb_q2, xb4, gr_q1, gr_q2 | HT → Foundation and Higher; prompts state the assumption | Finding 1 |
| os_q2 | AO3 → AO2 | Applies a known reason; no evaluation of data |
| st_q2 | AO3 "Suggest" → AO1 "Give" | Recall of the objections listed in the specification |
| micro_eval | AO3 → AO2 | Applies resolution values to explain; no evaluation |
| mb_ctrl | AO3 → AO1; options rewritten | Recall of the purpose of a control; the "6 mm zone" distractor now explains that the disc is not inhibited growth |
| mb_q1, mb_area_C | Prompt states the measurement convention | Finding 4 |
| sav_concl | Mark point corrected | Finding 9 |
| cy_q3 (mitotic index) | Classified Support | Not in the specification; kept as an application exercise |
| gr_q3 (why growth stops) | Classified Support | Beyond the exponential model required |

49 new items, all with metadata:
- Checkpoints:
  - mi_q5, sp_q4, sp_q5, tr_q4, os_q4, cy_q4, st_q3;
  - mb_q4 (HT), mb_q5.
- Exam practice:
  - xa6, xa7, xa8;
  - xb4h (HT), xb6, xb7, xb8, xb9;
  - xc3, xc4.
- Investigations:
  - micro_calc_image, micro_mag_screen, micro_draw_check;
  - osmo_anom_why, osmo_rate, osmo_rate_type, osmo_pctile, osmo_pctile_mean, osmo_cells;
  - mb_area_C_clear, mb_factors;
  - sav_sa, sav_prop, sav_exchange;
  - gr_fission, gr_q2h (HT), gr_q4, gr_q5, gr_q6, gr_q7h (HT);
  - sz_conv, sz_conv2, sz_sf, sz_times, sz_order, sz_area, sz_why, sz_res, sz_img, sz_img2.

Six-mark questions (x6_spec, x6_osmo, x6_stem) remain self-assessed against level descriptors. Their indicative content uses only GCSE terms.

Automated checks confirm that:
- every question has metadata, and every metadata entry refers to a real question;
- only standard-form items are HT, and each of them requires standard form;
- nothing but HT items is excluded from Foundation.

## 6. Micrograph gallery

The brief allowed a gallery of genuine micrographs **only if they were licensed**. Two sources were considered:
- **Wikimedia Commons.** This source has licence metadata, but it could not be reached from the build environment.
- **The images supplied with the brief.** These included watermarked stock-agency images and carried no licence information.

No image with a licence that could be verified was available, so **no genuine micrographs were added**. The simulated microscope is kept. Every image carries one of these labels:
- GENUINE LIGHT MICROGRAPH
- GENUINE ELECTRON MICROGRAPH
- FALSE-COLOUR ELECTRON MICROGRAPH
- SIMULATED
- ILLUSTRATIVE DIAGRAM

At present only the last two are used. Questions on recognising and interpreting unfamiliar images (sz_img, sz_img2, micro_mag_screen) use simulated images and a described scale bar, without inventing scale bars on real images. SCIENCE_NOTES §1 explains how licensed images could be added later, with source, author, licence and a verified scale.

## 7. Partial or unverified

- **Partial:**
  - algal cell walls (text only, no question);
  - plant cloning from meristems (text only, no dedicated question);
  - isotonic and energy drinks (WS 1.5, not included).
- **Simulated, not real:** all practical work and data. Pupils still need to do the required practicals in a laboratory.
- **Not verified:**
  - classroom use;
  - real devices (all testing was headless Chromium with software WebGL);
  - examiner review of the classifications and mark schemes;
  - consistency with the other expeditions' content.
