// Guided expedition route: every stop is a viewpoint in an environment.
// level: the biological scale shown (lab / tissue / cell / organelle / molecular).
// subject: which cell type the scale steps move between (animal, plant, bacteria, or none).
export const STOPS = [
  { id: 'lab', env: 'lab', name: 'Research laboratory', level: 'lab', subject: null },
  { id: 'a_tissue', env: 'tissue_animal', name: 'Animal tissue: cheek epithelium', level: 'tissue', subject: 'animal' },
  { id: 'a_out', env: 'animal', name: 'Animal cell: outside view', level: 'cell', subject: 'animal' },
  { id: 'a_in', env: 'animal', name: 'Inside the animal cell', level: 'cell', subject: 'animal' },
  { id: 'a_mito', env: 'animal', name: 'Mitochondrion close-up', level: 'organelle', subject: 'animal' },
  { id: 'p_tissue', env: 'tissue_plant', name: 'Plant tissue: inside a leaf', level: 'tissue', subject: 'plant' },
  { id: 'p_out', env: 'plant', name: 'Plant cell: cutaway view', level: 'cell', subject: 'plant' },
  { id: 'p_in', env: 'plant', name: 'Inside the plant cell', level: 'cell', subject: 'plant' },
  { id: 'p_chloro', env: 'plant', name: 'Chloroplast close-up', level: 'organelle', subject: 'plant' },
  { id: 'b_colony', env: 'colony', name: 'Bacterial colony on agar', level: 'tissue', subject: 'bacteria' },
  { id: 'b_out', env: 'bacteria', name: 'Bacterial cell: outside view', level: 'cell', subject: 'bacteria' },
  { id: 'b_in', env: 'bacteria', name: 'Inside the bacterial cell', level: 'organelle', subject: 'bacteria' },
  { id: 'lab_micro', env: 'lab', name: 'Microscopy bench', level: 'lab', subject: null },
  { id: 's_sperm', env: 'gallery', name: 'Specimen gallery: sperm cell', level: 'cell', subject: null },
  { id: 's_nerve', env: 'gallery', name: 'Specimen gallery: nerve cell', level: 'cell', subject: null },
  { id: 's_muscle', env: 'gallery', name: 'Specimen gallery: muscle cell', level: 'cell', subject: null },
  { id: 's_roothair', env: 'gallery', name: 'Specimen gallery: root hair cell', level: 'cell', subject: null },
  { id: 's_xylem', env: 'gallery', name: 'Specimen gallery: xylem', level: 'tissue', subject: null },
  { id: 's_phloem', env: 'gallery', name: 'Specimen gallery: phloem', level: 'tissue', subject: null },
  { id: 's_extra', env: 'gallery', name: 'Gallery: more specialised cells', level: 'cell', subject: null },
  { id: 't_diff', env: 'transport', name: 'Cell membrane: diffusion', level: 'molecular', subject: null },
  { id: 't_osmo', env: 'transport', name: 'Cell membrane: osmosis', level: 'molecular', subject: null },
  { id: 't_active', env: 'transport', name: 'Cell membrane: active transport', level: 'molecular', subject: null },
  { id: 'lab_osmo', env: 'lab', name: 'Osmosis bench', level: 'lab', subject: null },
  { id: 'cc_cell', env: 'cellcycle', name: 'The cell cycle', level: 'cell', subject: null },
  { id: 'cc_dna', env: 'cellcycle', name: 'Chromosomes and DNA', level: 'molecular', subject: null },
  { id: 'sc_lab', env: 'stem', name: 'Differentiation laboratory', level: 'cell', subject: null },
  { id: 'lab_microbio', env: 'lab', name: 'Microbiology bench', level: 'lab', subject: null }
];

export const CHECKPOINTS = [
  { id: 'lab', n: 1, title: 'The research laboratory', area: 'Hub', stops: ['lab'], spec: '4.1', brief: 'Your base. Each bench leads to a different part of cell biology. Walk to a bench, or use the Stations menu, to enter its environment. You can always return here without losing progress.', focus: 'Orders of magnitude: from metres to nanometres.' },
  { id: 'animal', n: 2, title: 'Animal cells', area: 'Eukaryotic cell', stops: ['a_tissue', 'a_out', 'a_in', 'a_mito'], spec: '4.1.1.1–2', brief: 'Zoom from a tissue into a single animal cell. Find the cell membrane, cytoplasm, nucleus, mitochondria and ribosomes, and work out what each one does.', focus: 'Structure → function of the five animal cell structures.' },
  { id: 'plant', n: 3, title: 'Plant cells', area: 'Eukaryotic cell', stops: ['p_tissue', 'p_out', 'p_in', 'p_chloro'], spec: '4.1.1.2', brief: 'A leaf cell has everything an animal cell has, plus a cellulose cell wall, chloroplasts and a large permanent vacuole. Change the solution outside it and watch it become turgid or flaccid.', focus: 'Compare plant and animal cells; not every plant cell has chloroplasts.' },
  { id: 'bacteria', n: 4, title: 'Bacterial cells', area: 'Prokaryotic cell', stops: ['b_colony', 'b_out', 'b_in'], spec: '4.1.1.1', brief: 'Bacteria are prokaryotes: much smaller cells with no nucleus. Find the single main circular DNA molecule and the small rings of DNA called plasmids.', focus: 'Eukaryotes vs prokaryotes; relative cell sizes.' },
  { id: 'micro', n: 5, title: 'Microscopy (required practical)', area: 'Lab bench', stops: ['lab_micro'], spec: '4.1.1.5', investigation: 'micro', brief: 'Prepare slides, focus a light microscope from low to high power, make a scientific drawing and calculate magnification and real size.', focus: 'Magnification = image size ÷ actual size; resolution.' },
  { id: 'spec', n: 6, title: 'Specialised cells', area: 'Specimen gallery', stops: ['s_sperm', 's_nerve', 's_muscle', 's_roothair', 's_xylem', 's_phloem', 's_extra'], spec: '4.1.1.3', brief: 'Cells become specialised to carry out particular functions. Walk the gallery and find the adaptation in each model that matches its job.', focus: 'Use observations as evidence for structure → function.' },
  { id: 'transport', n: 7, title: 'Transport in cells', area: 'Membrane', stops: ['t_diff', 't_osmo', 't_active'], spec: '4.1.3', brief: 'Shrink to the molecular level at a cell membrane. Change the conditions and see diffusion, osmosis and active transport happen.', focus: 'Net movement; partially permeable membranes; energy from respiration.' },
  { id: 'osmo', n: 8, title: 'Osmosis (required practical)', area: 'Lab bench', stops: ['lab_osmo'], spec: '4.1.3.2', investigation: 'osmo', brief: 'Put potato cylinders into sugar solutions of different concentrations, calculate percentage change in mass and estimate where there is no net change.', focus: 'Variables, repeats, anomalies, percentage change and graphs.' },
  { id: 'cycle', n: 9, title: 'Chromosomes and the cell cycle', area: 'Dividing cell', stops: ['cc_cell', 'cc_dna'], spec: '4.1.2.1–2', brief: 'Watch a cell grow, copy its DNA and divide by mitosis into two genetically identical cells. Pause at any point and count the chromosomes.', focus: 'DNA is copied BEFORE mitosis; mitosis keeps the chromosome number the same.' },
  { id: 'stem', n: 10, title: 'Stem cells and differentiation', area: 'Differentiation lab', stops: ['sc_lab'], spec: '4.1.1.4, 4.1.2.3', brief: 'Compare embryonic stem cells, adult stem cells and plant meristems. Then weigh up the evidence on a proposed stem cell treatment.', focus: 'Differentiation potential; benefits, risks and ethics.' },
  { id: 'microbio', n: 11, title: 'Microbiology (required practical)', area: 'Lab bench', stops: ['lab_microbio'], spec: '4.1.1.6', investigation: 'microbio', brief: 'A safe, entirely virtual practical: compare antimicrobial substances by measuring zones of inhibition on pre-prepared plates, then model bacterial population growth.', focus: 'Aseptic technique; area = πr²; 2ⁿ growth.' }
];
export const checkpointOf = (stopId) => CHECKPOINTS.find(c => c.stops.includes(stopId));
export const stopIndex = (id) => STOPS.findIndex(s => s.id === id);

// where each scale step goes for each subject (flagship scale system)
export const SCALE_MAP = {
  animal: { tissue: 'a_tissue', cell: 'a_in', organelle: 'a_mito', molecular: 't_diff' },
  plant: { tissue: 'p_tissue', cell: 'p_in', organelle: 'p_chloro', molecular: 't_osmo' },
  bacteria: { tissue: 'b_colony', cell: 'b_out', organelle: 'b_in', molecular: 'cc_dna' }
};
