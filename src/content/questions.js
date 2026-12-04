// Original assessment items for AQA GCSE Biology 8461, section 4.1 Cell biology.
// ao: AO1 knowledge, AO2 application, AO3 analysis/evaluation. cmd = command word. ht = Higher Tier only.
// Objective items (mcq, order, match, calc) are marked automatically; calc accepts equivalent forms and
// sensible rounding. Short and extended answers are SELF-ASSESSED against a mark scheme (no keyword marking).
const o = (t, ok, fb) => ({ t, ok: !!ok, fb });

export const CHALLENGES = {
  lab: [
    { id: 'lab_q1', type: 'order', ao: 'AO1', marks: 2, prompt: 'Put these in order of size, largest first.', items: ['Plant cell (≈ 100 µm)', 'Animal cell (≈ 20 µm)', 'Bacterium (≈ 2 µm)', 'Mitochondrion (≈ 1 µm)', 'Ribosome (≈ 25 nm)'], fb: 'Correct.' },
    { id: 'lab_q2', type: 'calc', ao: 'AO2', marks: 1, cmd: 'Calculate', prompt: 'A ribosome is 25 nm across. Give its size in micrometres (µm).', answer: 0.025, unit: 'µm',
      solution: ['1 µm = 1000 nm, so divide by 1000.', '25 ÷ 1000 = 0.025 µm (= 2.5 × 10⁻² µm).'], fb: '0.025 µm = 2.5 × 10⁻² µm.' }
  ],
  animal: [
    { id: 'an_q1', type: 'match', ao: 'AO1', marks: 4, prompt: 'Match each animal cell structure to its function.',
      pairs: [{ left: 'Nucleus', answer: 'Contains genetic material that controls the cell' }, { left: 'Mitochondria', answer: 'Site of aerobic respiration' }, { left: 'Ribosomes', answer: 'Site of protein synthesis' }, { left: 'Cell membrane', answer: 'Controls movement of substances in and out' }],
      choices: ['Contains genetic material that controls the cell', 'Site of aerobic respiration', 'Site of protein synthesis', 'Controls movement of substances in and out', 'Absorbs light for photosynthesis'] },
    { id: 'an_q2', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'A cell from the lining of the small intestine has very many mitochondria. Suggest why.',
      options: [o('It needs a lot of energy, for example for active transport', 1, 'Correct.'), o('It photosynthesises', 0, 'Animal cells cannot.'), o('It stores genetic material in them', 0, 'Genetic material is in the nucleus.'), o('It needs to make cellulose', 0, 'Animal cells make no cellulose.')] },
    { id: 'an_q3', type: 'short', ao: 'AO1', marks: 2, cmd: 'Describe', prompt: 'Describe the function of the cytoplasm and of ribosomes. (2 marks)',
      points: ['Cytoplasm: where most chemical reactions happen (controlled by enzymes)', 'Ribosomes: where protein synthesis happens / proteins are made'] }
  ],
  plant: [
    { id: 'pl_q1', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'Which structure is found in plant cells but never in animal cells?', options: [o('Cellulose cell wall', 1, 'Correct.'), o('Mitochondria', 0, 'Both have them.'), o('Nucleus', 0, 'Both have one.'), o('Ribosomes', 0, 'Both have them.')] },
    { id: 'pl_q2', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'A cell has a cell wall and a large permanent vacuole but no chloroplasts. It has a nucleus. What could it be?',
      options: [o('A plant root cell', 1, 'Correct – root cells have no chloroplasts.'), o('A bacterium', 0, 'Bacteria have no nucleus or permanent vacuole.'), o('A muscle cell', 0, 'Animal cells have no wall.'), o('A palisade cell', 0, 'Palisade cells have many chloroplasts.')] },
    { id: 'pl_q3', type: 'short', ao: 'AO2', marks: 3, cmd: 'Compare', prompt: 'Compare the structure of a palisade leaf cell with a cheek (animal) cell. (3 marks)',
      points: ['Both have a nucleus, cytoplasm, cell membrane, mitochondria and ribosomes', 'Only the plant cell has a cellulose cell wall', 'Only the plant cell has chloroplasts', 'Only the plant cell has a large permanent vacuole'] }
  ],
  bacteria: [
    { id: 'ba_q1', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'Which is a prokaryotic cell?', options: [o('A bacterium', 1, 'Correct.'), o('A yeast cell', 0, 'Yeast is eukaryotic (it has a nucleus).'), o('A root hair cell', 0, 'Plant cells are eukaryotic.'), o('A red blood cell', 0, 'Animal cells are eukaryotic.')] },
    { id: 'ba_q2', type: 'short', ao: 'AO1', marks: 3, cmd: 'Compare', prompt: 'Give three differences between a bacterial cell and an animal cell. (3 marks)',
      points: ['Bacteria have no nucleus / DNA free in cytoplasm (animal DNA in a nucleus)', 'Bacteria have a single loop of DNA / plasmids', 'Bacteria have a cell wall (not cellulose); animal cells have none', 'Bacteria have no mitochondria', 'Bacteria are much smaller'] },
    { id: 'ba_q3', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', prompt: 'A plant cell is 80 µm long. A bacterium is 2 µm long. How many times longer is the plant cell?', answer: 40, unit: 'times',
      solution: ['80 ÷ 2 = 40', 'The plant cell is 40 times longer – between one and two orders of magnitude.'] }
  ],
  micro: [
    { id: 'mi_q1', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', prompt: 'An image of a cell is 30 mm long. The real cell is 0.1 mm long. Calculate the magnification.', answer: 300, unit: '×',
      solution: ['magnification = size of image ÷ size of real object', '= 30 mm ÷ 0.1 mm = ×300 (no units – it is a ratio)'], wrong: [{ value: 3, hint: 'You divided the wrong way or forgot units match. Image ÷ real.' }] },
    { id: 'mi_q2', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', prompt: 'A mitochondrion in an electron micrograph is 20 mm long. The magnification is ×10 000. Calculate its real length in µm.', answer: 2, unit: 'µm',
      solution: ['real size = image size ÷ magnification = 20 mm ÷ 10 000 = 0.002 mm', '0.002 mm × 1000 = 2 µm'], alts: [{ value: 0.002, wrong: true, note: 'That is the answer in mm – convert to µm (× 1000).' }] },
    { id: 'mi_q3', type: 'order', ao: 'AO1', marks: 2, prompt: 'Order these steps for viewing a slide with a light microscope.', items: ['Put the slide on the stage and secure it with clips', 'Select the lowest-power objective lens', 'Use the coarse focus to bring the cells into focus', 'Use the fine focus to make the image sharp', 'Change to a higher-power objective and refocus with the fine focus'] },
    { id: 'mi_q4', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'What is resolution?', options: [o('The ability to distinguish between two points that are close together', 1, 'Correct.'), o('How many times bigger the image is', 0, 'That is magnification.'), o('The brightness of the image', 0, 'No.'), o('The size of the field of view', 0, 'No.')] }
  ],
  spec: [
    { id: 'sp_q1', type: 'match', ao: 'AO1', marks: 4, prompt: 'Match each specialised cell to one adaptation.',
      pairs: [{ left: 'Sperm cell', answer: 'Many mitochondria in the midpiece' }, { left: 'Root hair cell', answer: 'Large surface area projection' }, { left: 'Xylem', answer: 'Lignin-strengthened hollow tubes' }, { left: 'Phloem', answer: 'Sieve plates with pores' }],
      choices: ['Many mitochondria in the midpiece', 'Large surface area projection', 'Lignin-strengthened hollow tubes', 'Sieve plates with pores', 'Chloroplasts near the surface'] },
    { id: 'sp_q2', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'What is differentiation?', options: [o('The process by which a cell becomes specialised', 1, 'Correct.'), o('Cell division to make two identical cells', 0, 'That is mitosis.'), o('Movement of water into a cell', 0, 'That is osmosis.'), o('Making an exact copy of a cell', 0, 'No.')] },
    { id: 'sp_q3', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'Most animal cells differentiate at an early stage. What does this mean for repairing damaged nerve tissue in adults?', options: [o('It is difficult, because few cells can still differentiate into nerve cells', 1, 'Correct.'), o('It is easy – any cell can become a nerve cell', 0, 'Most adult animal cells cannot.'), o('Nerve cells do not need repairing', 0, 'They can be damaged.'), o('Meristems repair nerves', 0, 'Meristems are in plants.')] }
  ],
  transport: [
    { id: 'tr_q1', type: 'match', ao: 'AO1', marks: 3, prompt: 'Match each process to its description.',
      pairs: [{ left: 'Diffusion', answer: 'Net movement of particles from higher to lower concentration' }, { left: 'Osmosis', answer: 'Net movement of water from a dilute to a more concentrated solution through a partially permeable membrane' }, { left: 'Active transport', answer: 'Movement against a concentration gradient using energy from respiration' }],
      choices: ['Net movement of particles from higher to lower concentration', 'Net movement of water from a dilute to a more concentrated solution through a partially permeable membrane', 'Movement against a concentration gradient using energy from respiration', 'Movement of sugar through a membrane using energy from light'] },
    { id: 'tr_q2', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'Why do gas exchange surfaces have a thin wall?', options: [o('A shorter diffusion distance increases the rate of diffusion', 1, 'Correct.'), o('Thin walls use less energy for active transport', 0, 'Gas exchange is by diffusion.'), o('So gases can be pumped', 0, 'No.'), o('To reduce surface area', 0, 'No.')] },
    { id: 'tr_q3', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', prompt: 'A cube-shaped cell has sides of 2 µm. Calculate its surface area to volume ratio (give the number x in x : 1).', answer: 3, unit: ': 1',
      solution: ['Surface area = 6 × 2 × 2 = 24 µm²', 'Volume = 2 × 2 × 2 = 8 µm³', 'Ratio = 24 : 8 = 3 : 1'] }
  ],
  osmo: [
    { id: 'os_q1', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', prompt: 'A potato cylinder had a mass of 2.50 g before and 2.80 g after. Calculate the percentage change in mass.', answer: 12, abs: 0.06, unit: '%',
      solution: ['change = 2.80 − 2.50 = 0.30 g', '% change = 0.30 ÷ 2.50 × 100 = +12 %'] },
    { id: 'os_q2', type: 'mcq', ao: 'AO3', marks: 1, prompt: 'Why is percentage change in mass used instead of change in mass?', options: [o('The cylinders started with different masses, so % change allows a fair comparison', 1, 'Correct.'), o('It is always a positive number', 0, 'It can be negative.'), o('It is more accurate than a balance', 0, 'No.'), o('It removes the need for repeats', 0, 'No.')] },
    { id: 'os_q3', type: 'mcq', ao: 'AO3', marks: 1, prompt: 'Why are the cylinders blotted dry before reweighing?', options: [o('To remove surface solution that would add mass, which is not water taken in by the cells', 1, 'Correct – it controls a source of error.'), o('To stop osmosis', 0, 'It is done after osmosis.'), o('To kill the cells', 0, 'No.'), o('To make the cylinders lighter so they are easier to measure', 0, 'No.')] }
  ],
  cycle: [
    { id: 'cy_q1', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'When is DNA copied in the cell cycle?', options: [o('Before mitosis', 1, 'Correct.'), o('During cytokinesis', 0, 'No.'), o('After the cell divides', 0, 'No.'), o('DNA is never copied', 0, 'It must be copied so each cell gets a full set.')] },
    { id: 'cy_q2', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'A cell with 46 chromosomes divides by mitosis. How many chromosomes does each new cell have?', options: [o('46', 1, 'Correct.'), o('23', 0, 'Mitosis keeps the number the same.'), o('92', 0, 'No.'), o('4', 0, 'That was the model cell.')] },
    { id: 'cy_q3', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', prompt: 'In an onion root tip slide, 24 of 400 cells were in mitosis. The cell cycle takes 20 hours. Estimate the time spent in mitosis, in hours. (The proportion of cells in mitosis ≈ proportion of time.)', answer: 1.2, unit: 'hours',
      solution: ['Proportion in mitosis = 24 ÷ 400 = 0.06', 'Time = 0.06 × 20 h = 1.2 hours (72 minutes)'], alts: [{ value: 72, wrong: true, note: '72 is minutes – give your answer in hours.' }] }
  ],
  stem: [
    { id: 'st_q1', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'What is a stem cell?', options: [o('An undifferentiated cell that can produce more cells of the same type and differentiate into other types', 1, 'Correct.'), o('Any cell in a plant stem', 0, 'No.'), o('A specialised cell in the brain', 0, 'No.'), o('A cell that cannot divide', 0, 'No.')] },
    { id: 'st_q2', type: 'short', ao: 'AO3', marks: 2, cmd: 'Suggest', prompt: 'Suggest two reasons why some people object to using embryonic stem cells. (2 marks)',
      points: ['The embryo is destroyed / embryos could become a person (ethical or religious objection)', 'Risk of transfer of viral infection / tumours (safety)', 'Belief that money should go to other treatments'] }
  ],
  microbio: [
    { id: 'mb_q1', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', prompt: 'A clear zone around an antibiotic disc has a diameter of 14 mm. Calculate its area using πr². Give your answer to 3 significant figures.', answer: 154, abs: 1, unit: 'mm²',
      solution: ['r = 14 ÷ 2 = 7 mm', 'area = π × 7² = 153.9… = 154 mm² (3 s.f.)'], wrong: [{ value: 615.75, hint: 'Use the radius (half the diameter), not the diameter.' }] },
    { id: 'mb_q2', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', ht: true, prompt: 'A bacterium divides every 20 minutes. Starting from 1 cell, how many cells are there after 3 hours (assuming no deaths)?', answer: 512, unit: 'cells',
      solution: ['3 hours = 180 min, 180 ÷ 20 = 9 divisions', '2⁹ = 512 cells'] },
    { id: 'mb_q3', type: 'order', ao: 'AO1', marks: 2, prompt: 'Order the aseptic technique steps for preparing a plate.', items: ['Sterilise the inoculating loop by heating it in a flame until red hot', 'Let the loop cool, then dip it in the culture', 'Lift the lid of the agar plate only slightly and streak the culture', 'Tape the lid with a few pieces of tape (not all the way round)', 'Incubate upside down at 25 °C'] }
  ]
};

// ---------------------------------------------------------------- end-of-expedition exam practice
const SIX_MARK_SPEC = {
  id: 'x6_spec', type: 'extended', ao: 'AO2', marks: 6, cmd: 'Explain',
  prompt: 'Explain how the structures of a sperm cell, a root hair cell and a xylem vessel are related to their functions. (6 marks)',
  points: [
    'Sperm: tail lets it swim to the egg', 'Sperm: many mitochondria release energy for swimming (respiration)', 'Sperm: enzymes in the head digest a way into the egg',
    'Root hair: long projection → large surface area for absorbing water (osmosis) and mineral ions', 'Root hair: many mitochondria → energy for active transport of mineral ions', 'Root hair: no chloroplasts (underground, no light)',
    'Xylem: dead cells with no end walls → continuous hollow tube for water and mineral ions', 'Xylem: lignin strengthens walls / withstands pressure / supports plant'
  ],
  levels: [
    { level: 3, marks: '5–6', desc: 'Detailed, linked explanations for all three cells: each feature is linked to how it helps the cell do its job. Correct scientific terms.' },
    { level: 2, marks: '3–4', desc: 'Features described for at least two cells, with some linked to function. Some use of scientific terms.' },
    { level: 1, marks: '1–2', desc: 'Some relevant features named, with little or no link to function.' },
    { level: 0, marks: '0', desc: 'No relevant content.' }
  ],
  chains: [['Root hair cells have a long hair.', 'Root hair cells have a long projection, which gives a large surface area, so water is absorbed faster by osmosis.'],
    ['Sperm have mitochondria.', 'Sperm have many mitochondria, which release energy by respiration, so the tail can beat to swim to the egg.']],
  tip: 'Structure your answer cell by cell: feature → so → function.'
};
const SIX_MARK_OSMO = {
  id: 'x6_osmo', type: 'extended', ao: 'AO3', marks: 6, cmd: 'Plan',
  prompt: 'Plan an investigation to find the concentration of sugar solution that causes no change in the mass of potato tissue. (6 marks)',
  points: [
    'Use a cork borer / knife to cut potato cylinders of the same size/length (from the same potato)', 'Blot dry and record the starting mass of each cylinder on a balance',
    'Place cylinders in a range of sugar concentrations, e.g. 0, 0.2, 0.4, 0.6, 0.8, 1.0 mol/dm³', 'Same volume of solution, same temperature and same time (e.g. 24 h / overnight)',
    'Remove, blot dry, reweigh', 'Calculate percentage change in mass', 'Repeat at each concentration and calculate a mean (identify anomalies)',
    'Plot % change in mass against concentration; read where the line crosses 0 %'
  ],
  levels: [
    { level: 3, marks: '5–6', desc: 'A coherent, logically ordered method that would give valid results: dependent and independent variables, at least two control variables, repeats, % change, and use of a graph to find the point of no change.' },
    { level: 2, marks: '3–4', desc: 'A method that could give results, with some control variables and measurements; some steps missing or out of order.' },
    { level: 1, marks: '1–2', desc: 'Some relevant steps; would not produce valid results.' },
    { level: 0, marks: '0', desc: 'No relevant content.' }
  ],
  tip: 'A good plan says what you change, what you measure, what you keep the same and how you process the results.'
};
const SIX_MARK_STEM = {
  id: 'x6_stem', type: 'extended', ao: 'AO3', marks: 6, cmd: 'Evaluate',
  prompt: 'A patient has a disease in which some nerve cells are damaged. Doctors suggest a treatment using stem cells. Evaluate the use of embryonic stem cells and adult stem cells for this treatment. Use the evidence cards in the Differentiation lab. (6 marks)',
  points: [
    'Embryonic stem cells can differentiate into most cell types, including nerve cells', 'Adult (bone marrow) stem cells can form only some cell types – less likely to form nerve cells',
    'Therapeutic cloning: embryo with patient’s own genes → not rejected', 'Adult stem cells from the patient → not rejected; no embryo destroyed',
    'Risks: transfer of viral infection; cells may divide uncontrollably / tumours', 'Ethical: embryos destroyed / some religious objections; some feel money should be spent elsewhere',
    'Treatment is experimental / expensive / evidence limited', 'Reaches a justified conclusion'
  ],
  levels: [
    { level: 3, marks: '5–6', desc: 'Balanced evaluation of both types of stem cell, including benefits, risks and ethical issues, with a justified conclusion.' },
    { level: 2, marks: '3–4', desc: 'Some benefits and drawbacks of at least one type; conclusion may be missing or unsupported.' },
    { level: 1, marks: '1–2', desc: 'Simple statements about stem cells with little evaluation.' },
    { level: 0, marks: '0', desc: 'No relevant content.' }
  ],
  tip: 'Evaluate = give points for AND against, then a conclusion that follows from them.'
};

export const EXAM = [
  { title: 'A. Multiple choice', questions: [
    { id: 'xa1', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'Which of these cells is a prokaryote?', options: [o('A bacterial cell', 1, 'Correct.'), o('A palisade cell', 0, 'Eukaryotic.'), o('A white blood cell', 0, 'Eukaryotic.'), o('A sperm cell', 0, 'Eukaryotic.')] },
    { id: 'xa2', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'Where is the genetic material of a plant cell?', options: [o('In the nucleus', 1, 'Correct.'), o('In the cell wall', 0, 'No.'), o('In plasmids', 0, 'Bacteria have plasmids.'), o('In the vacuole', 0, 'No.')] },
    { id: 'xa3', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'Potato cylinders gained mass in 0.1 mol/dm³ sugar and lost mass in 0.5 mol/dm³ sugar. The cell sap concentration is most likely:', options: [o('Between 0.1 and 0.5 mol/dm³', 1, 'Correct.'), o('Below 0.1 mol/dm³', 0, 'Then they would lose mass in 0.1.'), o('Above 0.5 mol/dm³', 0, 'Then they would gain mass in 0.5.'), o('Exactly 0 mol/dm³', 0, 'No.')] },
    { id: 'xa4', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'Which process requires energy from respiration?', options: [o('Uptake of mineral ions by root hair cells', 1, 'Correct – active transport.'), o('Oxygen moving into the blood in the lungs', 0, 'Diffusion.'), o('Water entering a root hair cell', 0, 'Osmosis.'), o('Carbon dioxide entering a leaf', 0, 'Diffusion.')] },
    { id: 'xa5', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'Which organism has the smallest surface area to volume ratio?', options: [o('An elephant', 1, 'Correct – large organisms have a small SA:V and need exchange surfaces and transport systems.'), o('A bacterium', 0, 'Largest SA:V.'), o('An amoeba', 0, 'Single cells have a large SA:V.'), o('A small insect', 0, 'Smaller than an elephant, so larger SA:V.')] }
  ] },
  { title: 'B. Calculations', questions: [
    { id: 'xb1', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', prompt: 'A cell is 0.04 mm wide. Its image in a textbook is 20 mm wide. Calculate the magnification.', answer: 500, unit: '×', solution: ['magnification = image ÷ real = 20 ÷ 0.04 = ×500'] },
    { id: 'xb2', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', prompt: 'Write 0.000 025 m in standard form, in metres. (Type it as e.g. 2.5 × 10^-5.)', answer: 2.5e-5, unit: 'm', solution: ['0.000 025 = 2.5 × 10⁻⁵ m (that is 25 µm)'] },
    { id: 'xb3', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', prompt: 'Calculate the surface area to volume ratio of a 3 cm × 3 cm × 3 cm agar cube. Give x in x : 1.', answer: 2, unit: ': 1', solution: ['SA = 6 × 9 = 54 cm²; V = 27 cm³', '54 : 27 = 2 : 1'] },
    { id: 'xb4', type: 'calc', ao: 'AO2', marks: 3, cmd: 'Calculate', ht: true, prompt: 'Higher Tier: a population of 1000 bacteria divides every 30 minutes. How many bacteria after 4 hours? Give your answer in standard form.', answer: 256000, unit: 'bacteria', solution: ['4 h = 240 min; 240 ÷ 30 = 8 divisions', '1000 × 2⁸ = 1000 × 256 = 256 000 = 2.56 × 10⁵'] },
    { id: 'xb5', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', prompt: 'A potato cylinder went from 3.20 g to 2.88 g. Calculate the percentage change in mass (include the sign).', answer: -10, abs: 0.06, unit: '%', solution: ['change = 2.88 − 3.20 = −0.32 g', '−0.32 ÷ 3.20 × 100 = −10 %'], alts: [{ value: 10, wrong: true, note: 'The mass went down, so the change is negative: −10 %.' }] }
  ] },
  { title: 'C. Sequencing and matching', questions: [
    { id: 'xc1', type: 'order', ao: 'AO1', marks: 2, prompt: 'Order the events of the cell cycle, starting with a newly formed cell.', items: ['The cell grows and makes more ribosomes and mitochondria', 'The DNA replicates to form two copies of each chromosome', 'One set of chromosomes is pulled to each end of the cell', 'The nucleus divides', 'The cytoplasm and cell membrane divide to form two identical cells'] },
    { id: 'xc2', type: 'match', ao: 'AO1', marks: 3, prompt: 'Match each microscope to a correct statement.',
      pairs: [{ left: 'Light microscope', answer: 'Can be used to view living cells, resolution about 200 nm' }, { left: 'Electron microscope', answer: 'Resolution about 0.2 nm; shows ribosomes' }, { left: 'Both', answer: 'Produce a magnified image' }],
      choices: ['Can be used to view living cells, resolution about 200 nm', 'Resolution about 0.2 nm; shows ribosomes', 'Produce a magnified image', 'Use light to view the inside of mitochondria in detail'] }
  ] },
  { title: 'D. Six-mark questions', questions: [SIX_MARK_SPEC, SIX_MARK_OSMO, SIX_MARK_STEM] }
];

export const ALL_QUESTIONS = () => [...Object.values(CHALLENGES).flat(), ...EXAM.flatMap(s => s.questions)];
