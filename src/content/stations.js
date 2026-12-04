// Specimen stations in the central research laboratory.
// enter: the guided stop to travel to; inv: an investigation opened at this bench.
export const STATIONS = [
  { id: 'animal', name: 'Animal cells', sub: 'Eukaryotic cell structure', icon: '◉', enter: 'a_tissue', spec: '4.1.1.1–2' },
  { id: 'plant', name: 'Plant cells', sub: 'Wall, chloroplasts, vacuole', icon: '▣', enter: 'p_tissue', spec: '4.1.1.2' },
  { id: 'bacteria', name: 'Bacterial cells', sub: 'Prokaryotic cell structure', icon: '⬭', enter: 'b_colony', spec: '4.1.1.1' },
  { id: 'specialised', name: 'Specialised cells', sub: 'Structure and function', icon: '✦', enter: 's_sperm', spec: '4.1.1.3' },
  { id: 'transport', name: 'Cell transport', sub: 'Diffusion · osmosis · active transport', icon: '⇄', enter: 't_diff', spec: '4.1.3' },
  { id: 'division', name: 'Cell division', sub: 'Chromosomes and the cell cycle', icon: '⧉', enter: 'cc_cell', spec: '4.1.2.1–2' },
  { id: 'stem', name: 'Stem cells', sub: 'Differentiation and its uses', icon: '❋', enter: 'sc_lab', spec: '4.1.1.4, 4.1.2.3' },
  { id: 'microscopy', name: 'Microscopy', sub: 'Required practical', icon: '🔬', enter: 'lab_micro', inv: 'micro', spec: '4.1.1.5' },
  { id: 'osmosis', name: 'Osmosis', sub: 'Required practical', icon: '⚗', enter: 'lab_osmo', inv: 'osmo', spec: '4.1.3.2' },
  { id: 'microbiology', name: 'Microbiology', sub: 'Required practical (virtual)', icon: '◍', enter: 'lab_microbio', inv: 'microbio', spec: '4.1.1.6' }
];
export const RING = 11;   // radius of the ring of benches
export const STAND = 7.4; // where a pupil stands to use a bench
export const stationAngle = (i) => Math.PI + (i - (STATIONS.length - 1) / 2) * (Math.PI * 2 * 0.86 / STATIONS.length);
