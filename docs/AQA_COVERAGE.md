# AQA GCSE Biology (8461): Section 4.1 Cell biology coverage matrix (V1.2)

This matrix is the result of the V1.2 audit. For every requirement of 4.1.1.1–4.1.3.3 it was checked against the source code, not against earlier documentation. The audit narrative, the list of corrections and the cross-expedition allocation table are in [CURRICULUM_AUDIT.md](CURRICULUM_AUDIT.md).

This is a teaching resource that follows the published specification. It is not endorsed by AQA.

## How to read the matrix

**K/S:**
- **K** = knowledge.
- **S** = skill: maths (MS), working scientifically (WS) or apparatus and techniques (AT).

**Classification.** This is the single source of truth, kept in `src/content/curriculum.js`:
- **Core**: GCSE content for Foundation and Higher Tier.
- **HT**: Higher Tier only. In 4.1 the only HT statement is giving a bacterial population in standard form (4.1.1.6).
- **Support**: supporting scientific context. It helps understanding, or is examined in another topic. It is not required here.
- **Beyond**: Beyond GCSE enrichment. It never counts towards completion or scores.
- **Bio**: Biology only (Separate Biology, 4.1.1.6). This is a separate flag and is not the same as HT.

**Action**, from the V1.2 brief:
- KEEP = correct, unchanged.
- ADAPT = content improved.
- RECLASSIFY = tier or class changed.
- CORRECT = scientific or curricular error fixed.
- ADD = new content.
- REMOVE = taken out.

**Status:**
- **Covered**: content and assessment are both present.
- **Covered (simulated)**: practical skills practised virtually. Real practical work is still needed.
- **Partial**: present but limited. The limitation is stated.
- **Cross-expedition**: introduced here; the detailed treatment belongs to another expedition (see the allocation table).

**IDs:**
- Stops (for example `a_in`) open with `?stop=<id>&intro=0`.
- Hotspots begin `h_`.
- CP = checkpoint challenge (`CHALLENGES` in `src/content/questions.js`).
- FT = field task.
- Inv A–F = investigations (`src/ui/investigations.js`).
- Exam = exam practice: xa multiple choice, xb calculations, xc sequencing and matching, x6 six-mark.

**Source abbreviations:**
- hs = `src/content/hotspots.js`
- q = `src/content/questions.js`
- inv = `src/ui/investigations.js`
- env = `src/world/envs/*`
- ec = `src/ui/envctrl.js`
- cur = `src/content/curriculum.js`

## 4.1.1 Cell structure

### 4.1.1.1 Eukaryotes and prokaryotes

| Ref | Requirement | K/S | Class | V1.1 coverage | Source | Hotspot / activity | Assessment evidence | Action | Status |
|---|---|---|---|---|---|---|---|---|---|
| 4.1.1.1 | Plant and animal cells (eukaryotic) have a cell membrane, cytoplasm and genetic material in a nucleus | K | Core | Env A, Env B | hs, env | `h_a_membrane`, `h_a_nucleus`, `h_p_nucleus` | xa1, xa2, ba_q1 | KEEP | Covered |
| 4.1.1.1 | Bacterial (prokaryotic) cells are much smaller | K | Core | Env C at true relative size; compare tool | env, hs | `b_colony`, `h_b_colony`, FT `ft_size` | ba_q3, lab_q1 | KEEP | Covered |
| 4.1.1.1 | Cytoplasm and membrane surrounded by a cell wall | K | Core | Env C | hs | `h_b_wall` | ba_q2 | KEEP | Covered |
| 4.1.1.1 | Genetic material not in a nucleus; a single DNA loop | K | Core | Env C | hs | `h_b_dna`, FT `ft_bact` | ba_q2, xa2 | KEEP | Covered |
| 4.1.1.1 | May be one or more plasmids | K | Core | Plasmid hotspot | hs | `h_b_plasmid` ("a bacterium may have one, several or none"; plasmids carry extra genes, e.g. for antibiotic resistance) | **xa8 (new)** | ADD (question) | Covered |
| 4.1.1.1 | Scale and size of cells; order-of-magnitude calculations | S (MS 1b, 2a, 2h) | Core | Size ladder hotspot, compare tool | hs, inv | `h_ladder`, **Inv F step 2** | ba_q3, **sz_times, sz_order (new)** | ADD | Covered |
| 4.1.1.1 | Standard form | S (MS 1b) | Core | One exam item | q, inv | Inv F step 1 | xb2, **sz_sf (new, must be written in standard form)** | ADD | Covered |
| 4.1.1.1 | Prefixes centi, milli, micro, nano (WS 4.4) | S | Core | Size ladder text | inv | **Inv F unit table** | lab_q2, **sz_conv, sz_conv2 (new)**, mi_q2, xb9 | ADD | Covered |

### 4.1.1.2 Animal and plant cells

| Ref | Requirement | K/S | Class | V1.1 coverage | Source | Hotspot / activity | Assessment evidence | Action | Status |
|---|---|---|---|---|---|---|---|---|---|
| 4.1.1.2 | Nucleus, cytoplasm, cell membrane, mitochondria, ribosomes, and their functions | K | Core | Env A hotspots | hs | `h_a_nucleus`, `h_a_cytoplasm`, `h_a_ribosome`, `h_a_mito`, `h_a_membrane`; FT `ft_animal` | an_q1–an_q3 | KEEP | Covered |
| 4.1.1.2 | Plant cells often have chloroplasts and a permanent vacuole; cellulose cell wall | K | Core | Env B hotspots | hs | `h_p_wall`, `h_p_vacuole`, `h_p_chloro`; FT `ft_turgor` | pl_q1–pl_q3, xa2 | KEEP | Covered |
| 4.1.1.2 | Not all plant cells have chloroplasts ("often") | K | Core | Chloroplast misconception text | hs, inv | `h_p_chloro`, `h_rh_hair` (now states it), Inv F image P (onion) | pl_q2, **xa8, sz_img (new)** | ADD | Covered |
| 4.1.1.2 | Algal cells also have a cellulose wall | K | Core | Hotspot text | hs | `h_p_wall` | – (recall only) | KEEP | Partial: no dedicated question |
| 4.1.1.2 | Explain how sub-cellular structures relate to their functions | K | Core | Hotspot "structure → function" lines | hs | All Env A, B, C hotspots | an_q2, x6_spec | KEEP | Covered |
| 4.1.1.2 | Endoplasmic reticulum, Golgi, cristae, grana, chromatin and nucleolus names | K | Beyond | Tagged EXT | cur | `h_a_er`, `h_a_golgi`, `h_a_cristae`, `h_p_grana`, `h_a_chromatin` (name only) | none (never counted) | RECLASSIFY (per objective; `h_a_chromatin` now carries core content too) | Covered as enrichment |
| 4.1.1.2 | Recognise, draw and interpret images of cells (WS 1.2) | S | Core | Simulated microscope, drawing | inv | Inv A step 4, **Inv F step 5 (simulated images P–S)** | **micro_draw_check, sz_img, sz_img2 (new)** | ADD | Covered, using simulated images (no licensed micrographs; see LIMITATIONS) |
| 4.1.1.2 | Use estimations; explain when they should be used to judge relative size or area (MS 1d) | S | Core | None | inv | **Inv F step 3 (grid estimation)** | **sz_area, sz_why (new)** | ADD | Covered |
| 4.1.1.2 RP1 | Use a light microscope to observe, draw and label plant and animal cells; include a magnification scale (AT 1, 7) | S | Core | Inv A | inv | Inv A: specimen choice, slide preparation (stains), low power first, safe focusing, graticule, drawing | micro_prep_*, mi_q3, micro_res, micro_calc_real, **micro_calc_image, micro_draw_check, micro_mag_screen (new)** | ADAPT: straight ruled label lines; drawing checklist (outline, proportion, no shading, labels, magnification); safe-focusing method; microscope vs drawing vs screen magnification | Covered (simulated) |

### 4.1.1.3 Cell specialisation

| Ref | Requirement | K/S | Class | V1.1 coverage | Source | Hotspot / activity | Assessment evidence | Action | Status |
|---|---|---|---|---|---|---|---|---|---|
| 4.1.1.3 | Sperm cells | K | Core | Env D | hs | `h_sp_tail`, `h_sp_mid` | sp_q1, x6_spec | KEEP | Covered |
| 4.1.1.3 | Sperm head enzymes / acrosome | K | Support (enzymes) / Beyond (name) | Tagged EXT | cur | `h_sp_acro` (optional) | none counted | RECLASSIFY (acrosome not required) | Covered as context |
| 4.1.1.3 | Nerve cells | K | Core | Env D | hs | `h_nv_axon`, `h_nv_dend` | sp_q1 (via x6_spec) | KEEP | Covered |
| 4.1.1.3 | Muscle cells | K | Core | Env D | hs | `h_mu_fibril`, `h_mu_mito` | – | KEEP | Covered |
| 4.1.1.3 | Root hair cells | K | Core | Env D | hs | `h_rh_hair` (now: wall, membrane, nucleus, permanent vacuole, no chloroplasts), `h_rh_mito` | sp_q1, x6_spec | ADAPT | Covered |
| 4.1.1.3 | Xylem and phloem cells | K | Core | Env D | hs | `h_xy_vessel`, `h_xy_lignin`, `h_ph_sieve`, `h_ph_plate` | sp_q1, x6_spec | KEEP | Covered |
| 4.1.1.3 | Explain structure → function from given information (unfamiliar cells, AO2) | S | Core | Optional gallery `s_extra` | q | `h_extra` (Support) | **sp_q4 (new, ciliated cell)** | ADD | Covered |

### 4.1.1.4 Cell differentiation

| Ref | Requirement | K/S | Class | V1.1 coverage | Source | Hotspot / activity | Assessment evidence | Action | Status |
|---|---|---|---|---|---|---|---|---|---|
| 4.1.1.4 | Explain the importance of differentiation | K | Core | Stem cell hotspots | hs, q | `h_sc_es`, `h_sc_mer` | sp_q2, **xc4 (new)** | ADD | Covered |
| 4.1.1.4 | Distinguish division, growth, differentiation and specialisation | K | Core | Implicit | q | – | **sp_q5 (new match)** | ADD | Covered |
| 4.1.1.4 | Most animal cells differentiate at an early stage; many plant cells keep the ability throughout life | K | Core | Meristem misconception text | hs, cur | `h_sc_mer` (objective added) | sp_q3 | ADAPT | Covered |
| 4.1.1.4 | In mature animals, cell division is mainly restricted to repair and replacement | K | Core | Partly implied | hs | `h_sc_adult` (now states it verbatim) | sp_q3, cy_q4 | CORRECT (wording) | Covered |
| 4.1.1.4 | A differentiating cell acquires different sub-cellular structures and becomes specialised | K | Core | Not stated | hs | `h_sp_mid` (now states it) | sp_q5, xc4 | ADD | Covered |

### 4.1.1.5 Microscopy

| Ref | Requirement | K/S | Class | V1.1 coverage | Source | Hotspot / activity | Assessment evidence | Action | Status |
|---|---|---|---|---|---|---|---|---|---|
| 4.1.1.5 | How microscopy techniques have developed; EM increased understanding of sub-cellular structures | K | Core | Lab hotspot | hs | `h_micro`, scale levels | micro_eval, **xa6 (new)** | ADD | Covered |
| 4.1.1.5 | Differences in magnification and resolution | K | Core | Hotspot text | hs, inv | `h_micro`, **Inv F step 4 (resolution demo: enlarging a low-resolution image adds no detail)** | mi_q4, xc2, **mi_q5, sz_res, micro_mag_screen (new)** | ADD | Covered |
| 4.1.1.5 | magnification = image size ÷ real size; rearranging | S (MS 1a, 3b) | Core | Inv A, exam | inv, q | Inv A step 5 | mi_q1, mi_q2, xb1, micro_calc_real, **micro_calc_image, xb9, sz_img2 (new)** | ADD | Covered |
| 4.1.1.5 | Express answers in standard form if appropriate | S (MS 1b) | Core | xb2 | q | Inv F | xb2, sz_sf | ADD | Covered |
| 4.1.1.5 | Prefixes (WS 4.4) | S | Core | As 4.1.1.1 | inv | Inv F | sz_conv, sz_conv2 | ADD | Covered |
| — | Scale bar in the 3D views | — | Support | "At centre of view" | `src/ui/scale.js` | Scale HUD | – | CORRECT: now "valid only at the plane in focus", with a perspective explanation | Covered |

### 4.1.1.6 Culturing microorganisms (Biology only)

| Ref | Requirement | K/S | Class | V1.1 coverage | Source | Hotspot / activity | Assessment evidence | Action | Status |
|---|---|---|---|---|---|---|---|---|---|
| 4.1.1.6 | Binary fission, as often as once every 20 min with enough nutrients and a suitable temperature | K | Core, Bio | Env C, Inv E | hs, inv | `h_b_colony`, **Inv E step 1** | **gr_fission (new)** | ADD | Covered |
| 4.1.1.6 | Nutrient broth or colonies on agar | K | Core, Bio | Brief mention | inv | **Inv C step 1 text** | mb_why | ADD | Covered |
| 4.1.1.6 | Uncontaminated cultures needed for investigating disinfectants and antibiotics | K | Core, Bio | Hotspot | hs, inv | `h_microbio`, Inv C step 1 | mb_why | ADAPT | Covered |
| 4.1.1.6 | **Calculate the number of bacteria from the mean division time (both tiers)** | S (MS 1a, 2a, 2h) | **Core, Bio** (was wrongly HT) | Inv E, mb_q2, xb4: all labelled HT | inv, q, cur | **Inv E step 3** (method box; exponential assumption) | mb_q2, **mb_q5, gr_q1, gr_q2, gr_q4 (time units), gr_q5 (interpret data), gr_q6 (assumption)**, xb4 | **RECLASSIFY + ADD** | Covered |
| 4.1.1.6 | (HT only) express the answer in standard form | S (MS 1b) | **HT**, Bio | Mixed into the above | inv, q | **Inv E step 4** | **gr_q2h, gr_q7h, mb_q4, xb4h (new; marked only if written in standard form)** | ADD | Covered |
| 4.1.1.6 | Exponential assumption (enough nutrients, suitable temperature) | K | Core, Bio | Limiting-factors toggle | inv | Inv E method box | gr_q6, gr_q3 (Support) | ADD | Covered |
| 4.1.1.6 | Log graphs, logistic (limiting factors) model | — | Beyond | Shown openly | inv | Inv E step 2, "Enrichment" panel | none counted | RECLASSIFY | Covered as enrichment |
| 4.1.1.6 | Cross-sectional area of colonies or clear areas using πr² | S (MS 5c) | Core, Bio | One area convention | inv, q | **Inv C table: total diameter including disc; total area including disc; clear area excluding disc** | mb_q1, mb_area_C, **mb_area_C_clear, xb8 (new)** | CORRECT + ADD | Covered |
| 4.1.1.6 | Aseptic technique: sterilise Petri dishes and media; flame loops; tape lid and store upside down; 25 °C maximum | K, S | Core, Bio | Partial (no media sterilisation; no upside-down reason) | inv, q | Inv C step 1, `h_microbio` | mb_q3, mb_aseptic (sterile dishes and agar step added), **mb_why (5 pairs)** | ADD | Covered |
| 4.1.1.6 RP2 | Effect of antiseptics or antibiotics on bacterial growth; zones of inhibition (AT 1, 3, 4, 8) | S | Core, Bio | Inv C | inv | Inv C. The water control shows **no inhibition** (the 6 mm is the disc, not inhibited growth). Factors: effectiveness, concentration, diffusion through agar. A larger zone ≠ a better treatment for patients. | mb_ctrl, mb_concl, **mb_factors (new)** | CORRECT + ADD | Covered (simulated) |

## 4.1.2 Cell division

### 4.1.2.1 Chromosomes

| Ref | Requirement | K/S | Class | V1.1 coverage | Source | Hotspot / activity | Assessment evidence | Action | Status |
|---|---|---|---|---|---|---|---|---|---|
| 4.1.2.1 | Chromosomes made of DNA in the nucleus; each carries many genes | K | Core | Env F | hs | `h_cc_chrom`, `h_dna_chrom`, `h_dna_gene` | cy_q2 | KEEP | Covered |
| 4.1.2.1 | In body cells chromosomes are normally in pairs | K | Core | Env F model (2 pairs) | hs | `h_cc_chrom`, FT `ft_count` | cy_q2 | KEEP | Covered |
| 4.1.2.1 | Chromatid and centromere names; DNA double helix | K | Beyond / Support (4.6) | Tagged | cur | `h_dna_chrom` (Beyond names), `h_dna_helix` (Support, optional) | none counted | RECLASSIFY | Covered as context |
| 4.1.2.1 | Models and analogies to explain division (WS 1.2) | S | Core | Animated model | env | `cc_cell` cycle player | FT `ft_count` | KEEP | Covered |

### 4.1.2.2 Mitosis and the cell cycle

| Ref | Requirement | K/S | Class | V1.1 coverage | Source | Hotspot / activity | Assessment evidence | Action | Status |
|---|---|---|---|---|---|---|---|---|---|
| 4.1.2.2 | Three overall stages: growth and copying; mitosis; division of cytoplasm and membrane | K | Core | Env F | hs, env | `h_cc_cycle`, `h_cc_mitosis`, `h_cc_cyto` | cy_q1, xc1 | KEEP | Covered |
| 4.1.2.2 | DNA replicates to form two copies of each chromosome; the DNA doubles but the chromosome count (counted by centromeres) does not | K | Core | Partly | hs | `h_cc_cycle` misconception (sister chromatids; count centromeres; still 4 chromosomes) | cy_q2, FT `ft_count` | ADAPT | Covered |
| 4.1.2.2 | Two genetically identical cells | K | Core | Hotspot | hs | `h_cc_mitosis` ("identical to each other and to the parent") | cy_q2 | ADAPT | Covered |
| 4.1.2.2 | Phase names of mitosis | — | Beyond (spec says not needed) | Optional labels | env, hs | `h_cc_mitosis` states they are not needed | none | KEEP | Covered as enrichment |
| 4.1.2.2 | Mitosis in growth and development; recognise situations where mitosis occurs | K, S | Core | cy_q3 (Support: mitotic index) | q | `h_cc_cyto`, `h_cc_mitosis` | **cy_q4 (new: contexts incl. a non-example)**, xc4 | ADD | Covered |

### 4.1.2.3 Stem cells

| Ref | Requirement | K/S | Class | V1.1 coverage | Source | Hotspot / activity | Assessment evidence | Action | Status |
|---|---|---|---|---|---|---|---|---|---|
| 4.1.2.3 | Definition of a stem cell | K | Core | Env G | hs | `h_sc_es` | st_q1 | KEEP | Covered |
| 4.1.2.3 | Function of stem cells in embryos, adult animals and plant meristems | K | Core | Env G | hs | `h_sc_es`, `h_sc_adult`, `h_sc_mer`; FT `ft_stem` | st_q1 | KEEP | Covered |
| 4.1.2.3 | Embryonic stem cells cloned and made to differentiate into most human cell types | K | Core | Hotspot | hs | `h_sc_es` | x6_stem | ADAPT | Covered |
| 4.1.2.3 | Adult bone marrow stem cells form many cell types including blood cells | K | Core | Hotspot | hs | `h_sc_adult` | st_q3 | KEEP | Covered |
| 4.1.2.3 | Meristems differentiate into any plant cell throughout life | K | Core | Hotspot | hs | `h_sc_mer` | sp_q3 | KEEP | Covered |
| 4.1.2.3 | Treatment with stem cells **may** help conditions such as diabetes and paralysis (potential vs established) | K | Core | Evidence cards | hs, ec | `h_sc_es` (now "may", "still being researched"); evidence cards e7 | **st_q3 (new)**, x6_stem | ADD | Covered |
| 4.1.2.3 | Therapeutic cloning: embryo with the patient's genes; cells not rejected | K | Core | Hotspot | hs | `h_sc_cloning` (not rejected; reduces rejection risk; no guarantee of success) | st_q3, x6_stem | CORRECT (wording) | Covered |
| 4.1.2.3 | Risks (viral infection) and ethical or religious objections | K | Core | Evidence cards | hs, q | `h_sc_es`, `h_sc_cloning` | st_q2 (AO1), x6_stem | ADAPT | Covered |
| 4.1.2.3 | Cloning plants from meristems: rare species, crops | K | Core | Hotspot | hs | `h_sc_mer` | – | KEEP | Partial: no dedicated question |
| 4.1.2.3 | Evaluate risks, benefits and social and ethical issues (WS 1.3) | S | Core | 6-mark question | q | Evidence cards | x6_stem (AO3) | KEEP | Covered |
| 4.1.2.3 | Stem cell techniques | — | Not required (spec) | Not included | — | — | — | KEEP | n/a |

## 4.1.3 Transport in cells

### 4.1.3.1 Diffusion

| Ref | Requirement | K/S | Class | V1.1 coverage | Source | Hotspot / activity | Assessment evidence | Action | Status |
|---|---|---|---|---|---|---|---|---|---|
| 4.1.3.1 | Definition: net movement of particles in a gas or solution from higher to lower concentration | K | Core | Simulator | hs, env | `h_t_diff` (gases and solutions; no membrane needed; particles keep moving at equilibrium) | tr_q1, xc3 | ADAPT | Covered |
| 4.1.3.1 | Examples: O₂ and CO₂ in gas exchange; urea from cells into the blood plasma | K | Core | Partly | hs, q | `h_t_diff` (all three now named) | **tr_q4, xa7 (new)** | ADD | Covered |
| 4.1.3.1 | Factors: concentration gradient, temperature, membrane surface area | K | Core | Simulator (also included distance) | hs, env | `h_t_factors` (now lists the spec's three factors; distance linked to exchange surfaces); FT `ft_diff` | tr_q2 | CORRECT | Covered |
| 4.1.3.1 | Channel proteins / facilitated diffusion | — | Beyond | Shown without a caveat | hs, ec | `h_t_membrane` (channels not needed for all diffusion), envctrl legend | none counted | CORRECT | Covered as enrichment |
| 4.1.3.1 | Single-celled organisms: large SA:V gives sufficient transport | K | Core | Inv D | inv | Inv D | xa5, sav_concl | KEEP | Covered |
| 4.1.3.1 | Calculate and compare SA:V | S (MS 1c, 5c) | Core | Cubes only | inv, q | Inv D step 2–3 | tr_q3, xb3, sav_r1–3, **sav_sa (cuboid, new)** | ADD | Covered |
| 4.1.3.1 | Proportion reached by diffusion vs distance diffused (smaller cubes do not have faster diffusion) | K | Core (interpretation) | Misleading wording | inv | Inv D (same distance shown per cube) | **sav_prop (new)**, sav_concl (corrected mark point) | CORRECT | Covered |
| 4.1.3.1 | Need for exchange surfaces and a transport system in multicellular organisms | K | Core | Inv D conclusion | inv | Inv D step 4 | sav_concl, xa5 | ADAPT | Covered |
| 4.1.3.1 | Adaptations of small intestine, lungs, gills, roots, leaves | K | Core | Not compared | inv | **Inv D step 4 compact comparison table** | **sav_exchange (new)** | ADD | **Cross-expedition**: compact comparison here; detail in the Digestive, Respiratory and Botanical expeditions |
| 4.1.3.1 | Effectiveness: large area, thin membrane, blood supply, ventilation | K | Core | Partly | inv | Inv D step 4 | sav_exchange, tr_q2 | ADD | Covered |
| 4.1.3.1 | Isotonic and energy drinks in sport (WS 1.5) | — | Support | None | — | — | — | — | Not included (listed under LIMITATIONS) |

### 4.1.3.2 Osmosis

| Ref | Requirement | K/S | Class | V1.1 coverage | Source | Hotspot / activity | Assessment evidence | Action | Status |
|---|---|---|---|---|---|---|---|---|---|
| 4.1.3.2 | Osmosis definition; partially permeable membrane | K | Core | Simulator | hs, env | `h_t_osmo` (water crosses both ways; solute does not; equal concentrations give no net movement), FT `ft_osmo` | tr_q1, xc3 | ADAPT | Covered |
| 4.1.3.2 | Effects on animal and plant cells (dilute, equal, concentrated) | K | Core | Plant only (turgor control) | inv, env | Env B turgor; **Inv B step 7 diagram (animal: swell and burst, normal, shrink; plant: wall resists expansion)** | **os_q4, osmo_cells (new)**, xa3 | ADD | Covered |
| 4.1.3.2 | Water potential | — | Beyond | — | inv | Note in Inv B step 7 | none | ADD (note) | Covered as enrichment |
| 4.1.3.2 | Recognise, draw and interpret diagrams that model osmosis (WS 1.2) | S | Core | Simulator | env, inv | `t_osmo`, Inv B step 7 | os_q4 | ADD | Covered |
| 4.1.3.2 | Simple compound measures: rate of water uptake | S (MS 1a, 1c) | Core | **Missing** | inv, q | **Inv B step 5** | **osmo_rate, osmo_rate_type (mean vs instantaneous rate), xb6 (new)** | ADD | Covered |
| 4.1.3.2 | Use percentiles | S | Core | **Missing** | inv, q | **Inv B step 6 (fictional data)** | **osmo_pctile, osmo_pctile_mean, xb7 (new)** | ADD | Covered |
| 4.1.3.2 | Percentage gain and loss of mass | S | Core | Inv B | inv, q | Inv B step 2 | os_q1, xb5, osmo_pct, os_q2 (AO2) | ADAPT (why % change explained) | Covered |
| 4.1.3.2 | Plot, draw and interpret graphs (MS 4a–4d) | S | Core | Inv B | inv | Inv B step 3 | osmo_zero_* | KEEP | Covered |
| 4.1.3.2 RP3 | Effect of a range of salt or sugar concentrations on the mass of plant tissue (AT 1, 3, 5) | S | Core | Inv B | inv | Inv B (all data labelled SIMULATED) | osmo_method, osmo_vars, osmo_anom, **osmo_anom_why (new: never discard without justification)**, osmo_improve, x6_osmo | ADD | Covered (simulated) |

### 4.1.3.3 Active transport

| Ref | Requirement | K/S | Class | V1.1 coverage | Source | Hotspot / activity | Assessment evidence | Action | Status |
|---|---|---|---|---|---|---|---|---|---|
| 4.1.3.3 | Against a concentration gradient; energy from respiration | K | Core | Env E `t_active` | hs, env | `h_t_active`, FT `ft_active` | xa4, tr_q1 | KEEP | Covered |
| 4.1.3.3 | Mineral ions into root hairs from dilute soil solutions; plants need ions for healthy growth | K | Core | Hotspot | hs | `h_rh_mito`, `h_t_active` | xa4, x6_spec | ADAPT | Covered |
| 4.1.3.3 | Sugar absorbed from lower concentrations in the gut into the blood; used for respiration | K | Core | **Missing** | hs | `h_t_active` (now named) | an_q2 | ADD | Covered; detail cross-expedition (Digestive) |
| 4.1.3.3 | Carrier proteins can be passive or active; ATP pumps are a simplified example | — | Support / Beyond (ATP) | Pump-only description | hs, ec | `h_t_active` text, envctrl legend | none | CORRECT | Covered as context |
| 4.1.3.3 | Respiration off stops active transport only (diffusion and osmosis continue) | K | Core | ATP note | hs, ec | `h_t_active` misconception, envctrl | `h_t_active_q` | CORRECT | Covered |
| 4.1.3.3 | Describe and explain the differences between diffusion, osmosis and active transport | K | Core | CP 7 | q | – | tr_q1, **xc3 (new)** | ADD | Covered |

## Mathematical skills (MS) used

| Skill | Where | Items |
|---|---|---|
| 1a decimal and standard form | Inv E, Inv F | gr_q2h, gr_q7h, mb_q4, xb4h (HT), sz_sf, xb2 (Core) |
| 1b standard form | Inv F, Inv E | as above |
| 1c ratios, fractions, percentages | Inv B, Inv D | os_q1, xb5, sav_r*, sav_sa, osmo_rate |
| 1d estimates | Inv F | sz_area, sz_why |
| 2a significant figures | Inv C, Inv E | mb_q1, mb_area_C, gr_q7h |
| 2h orders of magnitude | Inv F | sz_order, sz_times |
| 3a, 3b change subject, substitute | Inv A | micro_calc_image, xb9, mi_q2 |
| 4a–4d graphs | Inv B, Inv E | osmo_zero_* (Inv E graphs are not assessed) |
| 5c area (πr²), surface area, volume | Inv C, Inv D | mb_q1, mb_area_C(_clear), xb8, sav_sa |
| Percentiles (4.1.3.2) | Inv B | osmo_pctile, xb7 |

## Assessment objectives

Every item carries an AO label assigned by what the pupil actually does. The labels changed in V1.2 are listed in [CURRICULUM_AUDIT.md](CURRICULUM_AUDIT.md#assessment-audit).
