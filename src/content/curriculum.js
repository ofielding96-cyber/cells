// Curriculum classification for AQA GCSE Biology 8461, section 4.1 Cell biology.
// This file is the single source for what is compulsory GCSE content, what is Higher Tier only, what is supporting
// context and what is enrichment. Completion, scores, badges and the coverage matrix all read from it.
//
// Classes (Biology Expeditions framework):
//   core    – GCSE Core: examinable for Foundation AND Higher Tier
//   ht      – GCSE Higher Tier only
//   support – Supporting scientific context: helps understanding, or is examined in another AQA section; not required here
//   beyond  – Beyond GCSE enrichment: never counted towards GCSE completion or scores
// "bio" (Biology only) is SEPARATE from tier: it marks content in the Separate Biology specification (8461) that is not in
// Combined Science. In section 4.1 this is all of 4.1.1.6 Culturing microorganisms (including required practical 2 and
// bacterial population calculations). Biology-only content is examined at BOTH tiers.
//
// The only Higher Tier statement in 4.1 is in 4.1.1.6: "(HT only) express the answer [number of bacteria] in standard
// form". Calculating the population itself, and πr² areas, are for both tiers.

export const CLS = {
  core: { label: 'GCSE Core', short: 'Core', desc: 'Examinable for Foundation and Higher Tier.' },
  ht: { label: 'GCSE Higher Tier only', short: 'Higher Tier', desc: 'Examinable for Higher Tier only.' },
  support: { label: 'Supporting scientific context', short: 'Context', desc: 'Helps you understand the GCSE content, or is examined in another topic. Not required here.' },
  beyond: { label: 'Beyond GCSE', short: 'Beyond GCSE', desc: 'Enrichment. Never needed for GCSE marks.' }
};

/** Curriculum pathways. Independent of expedition LENGTH (Express / Core / Full) and of topic missions. */
export const PATHWAYS = {
  foundation: { id: 'foundation', name: 'GCSE Foundation', counts: ['core'], desc: 'Everything examined at Foundation Tier, including all three required practicals and bacterial population calculations (Separate Biology). Higher Tier-only items are shown but optional.' },
  higher: { id: 'higher', name: 'GCSE Higher', counts: ['core', 'ht'], desc: 'Everything at Foundation Tier plus the Higher Tier-only skill in this section: giving bacterial population answers in standard form.' },
  advanced: { id: 'advanced', name: 'Advanced Exploration', counts: ['core', 'ht'], enrichment: true, desc: 'The GCSE Higher content, plus a tracker for the Beyond GCSE enrichment (organelle detail, membrane molecules, logarithmic and logistic growth). Enrichment never changes your GCSE percentage or scores.' }
};
export const PATHWAY_IDS = ['foundation', 'higher', 'advanced'];
export const pathwayOf = (d) => PATHWAYS[d && d.pathway] || PATHWAYS.higher;

// ------------------------------------------------------------------------------------------------ hotspots
// spec: main specification reference. obj: the learning objectives on the card, each [class, text].
// A hotspot counts towards GCSE completion if ANY of its objectives is in the pathway's counted classes, so a card is
// never made optional because it also carries enrichment.
const S = (spec, obj, bio = false) => ({ spec, obj, bio });
export const HOTSPOT_CLASS = {
  h_ladder: S('4.1.1.1', [['core', 'Use the prefixes centi, milli, micro and nano and convert between units'], ['core', 'Order of magnitude: each factor of 10 is one order of magnitude']]),
  h_a_tissue: S('4.1.1.2', [['core', 'Recognise animal cells (cheek cells, as in required practical 1)'], ['support', 'A tissue is a group of cells with a similar structure and function (4.2 Organisation)']]),
  h_a_membrane: S('4.1.1.2', [['core', 'The cell membrane controls the movement of substances into and out of the cell']]),
  h_a_nucleus: S('4.1.1.2', [['core', 'The nucleus contains genetic material that controls the activities of the cell'], ['beyond', 'The name “nuclear envelope”']]),
  h_a_chromatin: S('4.1.2.1', [['core', 'The nucleus contains chromosomes made of DNA'], ['support', 'Chromosomes only condense into visible shapes when a cell divides'], ['beyond', 'The names chromatin and nucleolus']]),
  h_a_cytoplasm: S('4.1.1.2', [['core', 'Most chemical reactions take place in the cytoplasm']]),
  h_a_ribosome: S('4.1.1.2', [['core', 'Ribosomes are where protein synthesis takes place'], ['core', 'Ribosomes are too small to be resolved by a light microscope']]),
  h_a_er: S('4.1.1.2', [['beyond', 'Endoplasmic reticulum: structure and function']]),
  h_a_golgi: S('4.1.1.2', [['beyond', 'Golgi apparatus: structure and function']]),
  h_a_mito: S('4.1.1.2', [['core', 'Mitochondria are where aerobic respiration takes place, releasing energy']]),
  h_a_cristae: S('4.1.1.2', [['support', 'A folded membrane gives a large surface area'], ['beyond', 'Cristae and the double membrane of the mitochondrion']]),
  h_p_tissue: S('4.1.1.2', [['core', 'Plant cells often have chloroplasts, but not all plant cells do'], ['support', 'The tissues of a leaf: palisade, spongy mesophyll, epidermis, stomata (4.2 Organisation)']]),
  h_p_epidermis: S('4.1.1.2', [['core', 'Onion epidermis cells are plant cells with no chloroplasts (required practical 1)']]),
  h_p_wall: S('4.1.1.2', [['core', 'Plant and algal cells have a cellulose cell wall, which strengthens the cell']]),
  h_p_membrane: S('4.1.3.2', [['core', 'Water moves into or out of plant cells by osmosis; the wall stops the cell bursting'], ['support', 'The words turgid, flaccid and plasmolysis']]),
  h_p_vacuole: S('4.1.1.2', [['core', 'Plant cells often have a permanent vacuole filled with cell sap'], ['beyond', 'The vacuole membrane (tonoplast)']]),
  h_p_nucleus: S('4.1.1.2', [['core', 'Plant cells have a nucleus containing genetic material']]),
  h_p_mito: S('4.1.1.2', [['core', 'Plant cells have mitochondria and respire all the time']]),
  h_p_chloro: S('4.1.1.2', [['core', 'Chloroplasts absorb light for photosynthesis'], ['support', 'Chlorophyll and photosynthesis (4.4 Bioenergetics)']]),
  h_p_grana: S('4.1.1.2', [['support', 'Stacked membranes increase surface area'], ['beyond', 'Grana and thylakoids']]),
  h_b_colony: S('4.1.1.6', [['core', 'Bacteria multiply by binary fission and grow as colonies on agar'], ['core', 'Bacteria are much smaller than eukaryotic cells']], true),
  h_b_wall: S('4.1.1.1', [['core', 'Bacteria have a cell wall (not made of cellulose)'], ['beyond', 'Peptidoglycan']]),
  h_b_capsule: S('4.1.1.1', [['beyond', 'Slime capsule (not all bacteria have one)']]),
  h_b_flagellum: S('4.1.1.1', [['support', 'Some bacteria have flagella for movement (may appear in unfamiliar diagrams)']]),
  h_b_dna: S('4.1.1.1', [['core', 'Bacterial genetic material is a single DNA loop, not enclosed in a nucleus']]),
  h_b_plasmid: S('4.1.1.2', [['core', 'There may be one or more small rings of DNA called plasmids; they carry extra genes, e.g. for antibiotic resistance']]),
  h_b_ribo: S('4.1.1.1', [['support', 'Bacteria have ribosomes too'], ['beyond', 'Bacterial ribosomes are smaller than eukaryotic ones']]),
  h_b_nomito: S('4.1.1.1', [['core', 'Prokaryotic cells have no nucleus and no mitochondria or chloroplasts']]),
  h_micro: S('4.1.1.5', [['core', 'Electron microscopes have much higher magnification and resolving power than light microscopes'], ['core', 'Magnification is not the same as resolution']]),
  h_sp_tail: S('4.1.1.3', [['core', 'Sperm cell: a tail to swim to the egg']]),
  h_sp_mid: S('4.1.1.3, 4.1.1.4', [['core', 'Sperm cell: many mitochondria release energy for swimming'], ['core', 'As a cell differentiates it acquires different sub-cellular structures and becomes specialised']]),
  h_sp_acro: S('4.1.1.3', [['support', 'Enzymes in the head digest a way into the egg (given as information in exam questions)'], ['beyond', 'The name acrosome; haploid nucleus']]),
  h_nv_axon: S('4.1.1.3', [['core', 'Nerve cell: a long extension carries impulses over long distances'], ['support', 'The name axon']]),
  h_nv_dend: S('4.1.1.3', [['core', 'Nerve cell: branched endings connect to many other cells'], ['beyond', 'The name dendrite']]),
  h_mu_fibril: S('4.1.1.3', [['core', 'Muscle cell: protein filaments slide to make the cell contract'], ['beyond', 'The name myofibril']]),
  h_mu_mito: S('4.1.1.3', [['core', 'Muscle cell: many mitochondria release energy for contraction']]),
  h_rh_hair: S('4.1.1.3', [['core', 'Root hair cell: a large surface area for absorbing water and mineral ions; no chloroplasts']]),
  h_rh_mito: S('4.1.3.3', [['core', 'Root hair cell: mitochondria release energy for active transport of mineral ions']]),
  h_xy_vessel: S('4.1.1.3', [['core', 'Xylem: hollow tubes with no end walls carry water and mineral ions']]),
  h_xy_lignin: S('4.1.1.3', [['core', 'Xylem: walls strengthened (with lignin) so the tubes do not collapse'], ['support', 'The name lignin (4.2 Organisation)']]),
  h_ph_sieve: S('4.1.1.3', [['core', 'Phloem: cells joined end to end carry dissolved sugars up and down the plant'], ['support', 'The name translocation (4.2 Organisation)']]),
  h_ph_plate: S('4.1.1.3', [['core', 'Phloem: pores in the end walls (sieve plates) let the sugar solution through']]),
  h_extra: S('4.1.1.3', [['support', 'Unfamiliar specialised cells: apply structure → function using the information given']]),
  h_t_diff: S('4.1.3.1', [['core', 'Diffusion: net movement from higher to lower concentration; particles keep moving at equilibrium']]),
  h_t_factors: S('4.1.3.1', [['core', 'Factors affecting the rate of diffusion: concentration gradient, temperature, surface area; a thin surface gives a short diffusion path']]),
  h_t_membrane: S('4.1.3.1', [['core', 'The cell membrane is partially permeable'], ['beyond', 'Phospholipid bilayer, channel and carrier proteins, facilitated diffusion']]),
  h_t_osmo: S('4.1.3.2', [['core', 'Osmosis: diffusion of water from a dilute to a concentrated solution through a partially permeable membrane']]),
  h_t_active: S('4.1.3.3', [['core', 'Active transport: against a concentration gradient, using energy from respiration'], ['beyond', 'ATP and carrier protein pumps']]),
  h_cc_chrom: S('4.1.2.1', [['core', 'Chromosomes are made of DNA, carry many genes and are found in pairs in body cells']]),
  h_cc_cycle: S('4.1.2.2', [['core', 'Before dividing, a cell grows, increases its sub-cellular structures and replicates its DNA']]),
  h_cc_mitosis: S('4.1.2.2', [['core', 'In mitosis one set of chromosomes is pulled to each end and the nucleus divides'], ['beyond', 'Names and details of the phases of mitosis']]),
  h_cc_cyto: S('4.1.2.2', [['core', 'The cytoplasm and cell membrane divide to form two identical cells; mitosis is used for growth, repair and replacement'], ['support', 'The name cytokinesis']]),
  h_dna_chrom: S('4.1.2.1', [['core', 'A chromosome is a long DNA molecule carrying many genes'], ['beyond', 'The names chromatid and centromere']]),
  h_dna_helix: S('4.1.2.1', [['support', 'DNA is a double helix (taught in 4.6 Inheritance)']]),
  h_dna_gene: S('4.1.2.1', [['core', 'Each chromosome carries a large number of genes'], ['support', 'A gene codes for a particular protein (4.6 Inheritance)']]),
  h_sc_es: S('4.1.2.3', [['core', 'Embryonic stem cells can differentiate into most types of human cell']]),
  h_sc_adult: S('4.1.2.3', [['core', 'Adult bone marrow stem cells can form many types of cell including blood cells'], ['core', 'In mature animals, cell division is mainly restricted to repair and replacement']]),
  h_sc_mer: S('4.1.2.3, 4.1.1.4', [['core', 'Meristems can differentiate into any plant cell throughout life; used to clone plants'], ['core', 'Most animal cells differentiate at an early stage; many plant cells keep the ability to differentiate throughout life']]),
  h_sc_cloning: S('4.1.2.3', [['core', 'Therapeutic cloning: an embryo with the patient’s genes, so the cells are not rejected']]),
  h_microbio: S('4.1.1.6', [['core', 'Aseptic technique; incubate school cultures at a maximum of 25 °C; tape the lid and store upside down']], true)
};
export const hotspotClasses = (id) => new Set((HOTSPOT_CLASS[id]?.obj || []).map(o => o[0]));
/** true if the hotspot carries knowledge the pathway counts (any objective) */
export const hotspotRequired = (id, pw) => [...hotspotClasses(id)].some(c => pw.counts.includes(c));
/** true if the hotspot carries only enrichment / context */
export const hotspotOptional = (id) => ![...hotspotClasses(id)].some(c => c === 'core' || c === 'ht');

// ------------------------------------------------------------------------------------------------ questions
// spec reference for every assessment item; tier 'H' = Higher Tier only; bio = Biology only; cls 'beyond' would never count.
const Q = (spec, extra = {}) => ({ spec, tier: 'FH', cls: 'core', bio: spec.startsWith('4.1.1.6'), ...extra });
export const QUESTION_META = {
  // checkpoint challenges
  lab_q1: Q('4.1.1.1'), lab_q2: Q('4.1.1.1'),
  an_q1: Q('4.1.1.2'), an_q2: Q('4.1.1.2'), an_q3: Q('4.1.1.2'),
  pl_q1: Q('4.1.1.2'), pl_q2: Q('4.1.1.2'), pl_q3: Q('4.1.1.2'),
  ba_q1: Q('4.1.1.1'), ba_q2: Q('4.1.1.1'), ba_q3: Q('4.1.1.1'),
  mi_q1: Q('4.1.1.5'), mi_q2: Q('4.1.1.5'), mi_q3: Q('4.1.1.2 RP1'), mi_q4: Q('4.1.1.5'), mi_q5: Q('4.1.1.5'),
  sp_q1: Q('4.1.1.3'), sp_q2: Q('4.1.1.4'), sp_q3: Q('4.1.1.4'), sp_q4: Q('4.1.1.3'), sp_q5: Q('4.1.1.4'),
  tr_q1: Q('4.1.3.3'), tr_q2: Q('4.1.3.1'), tr_q3: Q('4.1.3.1'), tr_q4: Q('4.1.3.1'),
  os_q1: Q('4.1.3.2'), os_q2: Q('4.1.3.2'), os_q3: Q('4.1.3.2'), os_q4: Q('4.1.3.2'),
  cy_q1: Q('4.1.2.2'), cy_q2: Q('4.1.2.2'), cy_q3: Q('4.1.2.2', { cls: 'support' }), cy_q4: Q('4.1.2.2'),
  st_q1: Q('4.1.2.3'), st_q2: Q('4.1.2.3'), st_q3: Q('4.1.2.3'),
  mb_q1: Q('4.1.1.6'), mb_q2: Q('4.1.1.6'), mb_q3: Q('4.1.1.6'), mb_q4: Q('4.1.1.6', { tier: 'H' }), mb_q5: Q('4.1.1.6'),
  // exam practice
  xa1: Q('4.1.1.1'), xa2: Q('4.1.1.2'), xa3: Q('4.1.3.2'), xa4: Q('4.1.3.3'), xa5: Q('4.1.3.1'), xa6: Q('4.1.1.5'), xa7: Q('4.1.3.1'), xa8: Q('4.1.1.2'),
  xb1: Q('4.1.1.5'), xb2: Q('4.1.1.1'), xb3: Q('4.1.3.1'), xb4: Q('4.1.1.6'), xb4h: Q('4.1.1.6', { tier: 'H' }), xb5: Q('4.1.3.2'),
  xb6: Q('4.1.3.2'), xb7: Q('4.1.3.2'), xb8: Q('4.1.1.6'), xb9: Q('4.1.1.5'),
  xc1: Q('4.1.2.2'), xc2: Q('4.1.1.5'), xc3: Q('4.1.3.3'), xc4: Q('4.1.1.4'),
  x6_spec: Q('4.1.1.3'), x6_osmo: Q('4.1.3.2 RP3'), x6_stem: Q('4.1.2.3'),
  // investigations
  micro_calc_real: Q('4.1.1.5 RP1'), micro_calc_image: Q('4.1.1.5 RP1'), micro_draw_check: Q('4.1.1.2 RP1'), micro_eval: Q('4.1.1.5'), micro_res: Q('4.1.1.2 RP1'), micro_mag_screen: Q('4.1.1.5 RP1'),
  osmo_method: Q('4.1.3.2 RP3'), osmo_vars: Q('4.1.3.2 RP3'), osmo_pct: Q('4.1.3.2 RP3'), osmo_anom: Q('4.1.3.2 RP3'), osmo_anom_why: Q('4.1.3.2 RP3'), osmo_explain: Q('4.1.3.2'), osmo_improve: Q('4.1.3.2 RP3'),
  osmo_rate: Q('4.1.3.2'), osmo_rate_type: Q('4.1.3.2'), osmo_pctile: Q('4.1.3.2'), osmo_pctile_mean: Q('4.1.3.2'), osmo_cells: Q('4.1.3.2'),
  mb_aseptic: Q('4.1.1.6 RP2'), mb_why: Q('4.1.1.6 RP2'), mb_area_C: Q('4.1.1.6 RP2'), mb_area_C_clear: Q('4.1.1.6 RP2'), mb_ctrl: Q('4.1.1.6 RP2'), mb_concl: Q('4.1.1.6 RP2'), mb_factors: Q('4.1.1.6 RP2'),
  sav_r1: Q('4.1.3.1'), sav_r2: Q('4.1.3.1'), sav_r3: Q('4.1.3.1'), sav_concl: Q('4.1.3.1'), sav_prop: Q('4.1.3.1'), sav_exchange: Q('4.1.3.1'), sav_sa: Q('4.1.3.1'),
  gr_q1: Q('4.1.1.6'), gr_q2: Q('4.1.1.6'), gr_q2h: Q('4.1.1.6', { tier: 'H' }), gr_q3: Q('4.1.1.6', { cls: 'support' }), gr_q4: Q('4.1.1.6'), gr_q5: Q('4.1.1.6'), gr_q6: Q('4.1.1.6'), gr_q7h: Q('4.1.1.6', { tier: 'H' }), gr_fission: Q('4.1.1.6'),
  sz_conv: Q('4.1.1.1'), sz_conv2: Q('4.1.1.1'), sz_sf: Q('4.1.1.1'), sz_times: Q('4.1.1.1'), sz_order: Q('4.1.1.1'), sz_area: Q('4.1.1.2'), sz_why: Q('4.1.1.2'), sz_res: Q('4.1.1.5'), sz_img: Q('4.1.1.2'), sz_img2: Q('4.1.1.5')
};
/** classification of an assessment item; questions without an entry (e.g. hotspot quick checks) take their hotspot's spec */
export function qMeta(q) {
  const m = QUESTION_META[q.id];
  if (m) return m;
  if (q.id && q.id.endsWith('_q')) { const hs = HOTSPOT_CLASS[q.id.slice(0, -2)]; if (hs) return { spec: hs.spec, tier: 'FH', cls: hotspotOptional(q.id.slice(0, -2)) ? 'support' : 'core', bio: hs.bio }; }
  if (q.id && q.id.startsWith('micro_prep_')) return Q('4.1.1.2 RP1');
  if (q.id && q.id.startsWith('osmo_zero_')) return Q('4.1.3.2 RP3');
  return Q('4.1');
}
/** does this question count towards completion and scores on this pathway? */
export const questionCounts = (q, pw) => { const m = qMeta(q); if (m.cls === 'beyond') return false; if (m.tier === 'H' && !pw.counts.includes('ht')) return false; return true; };

// ------------------------------------------------------------------------------------------------ vocabulary
// Every term in the vocabulary list is classified. Default: core.
export const VOCAB_CLASS = {
  tissue: 'support', epithelium: 'support', epidermis: 'support', translocation: 'support', plasmolysis: 'support', turgid: 'support', flaccid: 'support',
  cytokinesis: 'support', neurone: 'support', axon: 'support', impulse: 'support', lignin: 'support', 'sieve plate': 'support', chlorophyll: 'support',
  photosynthesis: 'support', enzyme: 'support', 'chemical reaction': 'support', 'aerobic respiration': 'core', 'contract': 'core', 'muscle cell': 'core'
};
export const VOCAB_BIO = ['binary fission', 'colony', 'culture', 'incubate', 'aseptic technique'];
export const vocabClass = (term) => VOCAB_CLASS[term] || VOCAB_CLASS[term.toLowerCase()] || 'core';
