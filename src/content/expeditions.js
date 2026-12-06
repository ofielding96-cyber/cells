// Expedition lengths and topic missions, built from the same environments, hotspots and tasks.
// stops/hotspots null = all. Investigations: micro, osmo, microbio (required practicals), sav, growth, size.
// Lengths and missions are independent of the curriculum PATHWAY (Foundation / Higher / Advanced, see curriculum.js):
// the pathway decides which items count (e.g. Higher Tier-only items are optional on Foundation); the length decides how much is visited.
// Use ?mission=<id> in the URL to start directly in a mission (e.g. ?mission=microscopy).
const ALL_FT = ['ft_animal', 'ft_turgor', 'ft_bact', 'ft_size', 'ft_adapt', 'ft_diff', 'ft_osmo', 'ft_active', 'ft_count', 'ft_stem'];

export const EXPEDITIONS = {
  express: {
    id: 'express', kind: 'length', name: 'Express', time: '15–20 minutes',
    desc: 'A fast tour: one stop in each main environment, the key structures, two field tasks and a short multiple-choice check.',
    stops: ['lab', 'a_in', 'a_mito', 'p_out', 'b_out', 's_sperm', 's_roothair', 't_diff', 't_osmo', 'cc_cell', 'sc_lab'],
    hotspots: ['h_ladder', 'h_a_membrane', 'h_a_nucleus', 'h_a_cytoplasm', 'h_a_ribosome', 'h_a_mito', 'h_p_wall', 'h_p_vacuole', 'h_p_membrane', 'h_b_wall', 'h_b_flagellum',
      'h_sp_tail', 'h_sp_mid', 'h_rh_hair', 'h_t_diff', 'h_t_osmo', 'h_cc_chrom', 'h_cc_mitosis', 'h_sc_es', 'h_sc_mer'],
    fieldTasks: ['ft_animal', 'ft_osmo'], challenges: false, investigations: [], exam: ['A. Multiple choice']
  },
  core: {
    id: 'core', kind: 'length', name: 'Core', time: '50–70 minutes (can be split over lessons)',
    desc: 'Every environment and checkpoint challenge, the key field tasks, all three required practicals (microscopy, osmosis, microbiology) and the core exam sections.',
    stops: null, hotspots: null,
    fieldTasks: ['ft_animal', 'ft_turgor', 'ft_bact', 'ft_adapt', 'ft_osmo', 'ft_active', 'ft_count', 'ft_stem'],
    challenges: true, investigations: ['micro', 'osmo', 'microbio'], exam: ['A. Multiple choice', 'B. Calculations', 'C. Sequencing and matching']
  },
  full: {
    id: 'full', kind: 'length', name: 'Full', time: '90–120 minutes (can be split over lessons)',
    desc: 'Everything: all field tasks, all six investigations (three required practicals, surface area to volume, bacterial growth, and size and resolution) and every exam section including the three 6-mark questions.',
    stops: null, hotspots: null, fieldTasks: ALL_FT, challenges: true, investigations: ['micro', 'osmo', 'microbio', 'sav', 'growth', 'size'], exam: 'all'
  },
  // ---------------- topic missions
  structure: {
    id: 'structure', kind: 'mission', name: 'Mission: Cell structure', time: '20–25 minutes', spec: '4.1.1.1–2',
    desc: 'Animal, plant and bacterial cells: their structures, functions and sizes.',
    stops: ['lab', 'a_tissue', 'a_out', 'a_in', 'a_mito', 'p_tissue', 'p_out', 'p_in', 'p_chloro', 'b_colony', 'b_out', 'b_in'],
    hotspots: null, fieldTasks: ['ft_animal', 'ft_bact', 'ft_size'], challenges: true, investigations: ['size'], exam: ['A. Multiple choice']
  },
  microscopy: {
    id: 'microscopy', kind: 'mission', name: 'Mission: Microscopy', time: '25–30 minutes', spec: '4.1.1.5',
    desc: 'Light and electron microscopes, magnification and resolution, estimating sizes, and the microscopy required practical.',
    stops: ['lab', 'a_tissue', 'a_in', 'p_tissue', 'lab_micro'], hotspots: null, fieldTasks: ['ft_size'], challenges: true, investigations: ['micro', 'size'], exam: ['B. Calculations']
  },
  specialised: {
    id: 'specialised', kind: 'mission', name: 'Mission: Specialised cells', time: '20 minutes', spec: '4.1.1.3',
    desc: 'The specimen gallery: how structure is related to function, ending with the specialised cells 6-mark question.',
    stops: ['lab', 's_sperm', 's_nerve', 's_muscle', 's_roothair', 's_xylem', 's_phloem', 's_extra'], hotspots: null, fieldTasks: ['ft_adapt'], challenges: true, investigations: [], exam: ['D. Six-mark questions'], examOnly: ['x6_spec']
  },
  transport: {
    id: 'transport', kind: 'mission', name: 'Mission: Diffusion, osmosis and active transport', time: '30–40 minutes', spec: '4.1.3',
    desc: 'The membrane simulator, surface area to volume ratio and the osmosis required practical.',
    stops: ['lab', 't_diff', 't_osmo', 't_active', 'p_out', 'lab_osmo'], hotspots: null, fieldTasks: ['ft_diff', 'ft_osmo', 'ft_active', 'ft_turgor'], challenges: true, investigations: ['osmo', 'sav'], exam: ['D. Six-mark questions'], examOnly: ['x6_osmo']
  },
  mitosis: {
    id: 'mitosis', kind: 'mission', name: 'Mission: Chromosomes and mitosis', time: '15–20 minutes', spec: '4.1.2.1–2',
    desc: 'Chromosomes, genes and DNA; the cell cycle and mitosis.',
    stops: ['lab', 'a_in', 'cc_cell', 'cc_dna'], hotspots: null, fieldTasks: ['ft_count'], challenges: true, investigations: [], exam: ['C. Sequencing and matching']
  },
  stem: {
    id: 'stem', kind: 'mission', name: 'Mission: Stem cells', time: '20 minutes', spec: '4.1.2.3',
    desc: 'Embryonic and adult stem cells, meristems, therapeutic cloning and the evidence cards, ending with the stem cells 6-mark question.',
    stops: ['lab', 'sc_lab'], hotspots: null, fieldTasks: ['ft_stem'], challenges: true, investigations: [], exam: ['D. Six-mark questions'], examOnly: ['x6_stem']
  },
  microbiology: {
    id: 'microbiology', kind: 'mission', name: 'Mission: Microbiology', time: '30 minutes', spec: '4.1.1.6',
    desc: 'Bacteria, the virtual antimicrobial required practical and calculating bacterial population growth (Separate Biology; Foundation and Higher Tier).',
    stops: ['lab', 'b_colony', 'b_out', 'b_in', 'lab_microbio'], hotspots: null, fieldTasks: ['ft_bact'], challenges: true, investigations: ['microbio', 'growth'], exam: ['B. Calculations']
  }
};
export const LENGTHS = ['express', 'core', 'full'];
export const MISSIONS = ['structure', 'microscopy', 'specialised', 'transport', 'mitosis', 'stem', 'microbiology'];
export const expeditionOf = (d) => EXPEDITIONS[d && d.expedition] || EXPEDITIONS.core;
