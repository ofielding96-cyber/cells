import { STOPS, CHECKPOINTS } from '../content/stops.js';
import { HOTSPOTS, ORGANELLE_SET } from '../content/hotspots.js';
import { CHALLENGES, EXAM } from '../content/questions.js';
import { FIELD_TASKS } from '../content/fieldtasks.js';
import { expeditionOf } from '../content/expeditions.js';
import { pathwayOf, hotspotRequired, hotspotOptional, questionCounts } from '../content/curriculum.js';

const done = (d, qid) => !!(d.answers[qid] && d.answers[qid].done);
const correct = (d, qid) => !!(d.answers[qid] && d.answers[qid].correct);
export const stopIdx = (id) => STOPS.findIndex(s => s.id === id);

/** questions that count on the learner's pathway (Higher Tier-only items are optional on Foundation; enrichment never counts) */
export const countedQs = (d, qs) => qs.filter(q => questionCounts(q, pathwayOf(d)));
export function challengeDone(d, cpId) { return countedQs(d, CHALLENGES[cpId] || []).every(q => done(d, q.id)); }
/** hotspots whose GCSE knowledge counts on this pathway; enrichment-only hotspots are optional */
export const requiredHotspot = (d, h) => hotspotRequired(h.id, pathwayOf(d));
export function hotspotsFor(cpId, d) {
  const cp = CHECKPOINTS.find(c => c.id === cpId), ex = expeditionOf(d);
  return HOTSPOTS.filter(h => cp.stops.includes(h.stop) && requiredHotspot(d, h) && (!ex.hotspots || ex.hotspots.includes(h.id)) && (!ex.stops || ex.stops.includes(h.stop)));
}
export function checkpointStatus(d, cpId) {
  const cp = CHECKPOINTS.find(c => c.id === cpId), ex = expeditionOf(d);
  const stops = cp.stops.filter(s => !ex.stops || ex.stops.includes(s));
  const visited = stops.every(s => d.visited[stopIdx(s)]);
  const hs = hotspotsFor(cpId, d);
  const found = hs.filter(h => d.hotspots[h.id]).length;
  const ch = !ex.challenges || challengeDone(d, cpId);
  return { visited, found, total: hs.length, challenge: ch, complete: visited && found === hs.length && ch, inScope: stops.length > 0 };
}
export function fieldTaskComplete(d, t) { return !!(d.fieldTasks && d.fieldTasks[t.id] && d.fieldTasks[t.id].scene && done(d, t.q.id)); }
export function invDone(d, id) { return !!(d.investigations[id] && d.investigations[id].done); }
export function examQuestions(sec, ex) { return ex && ex.examOnly ? sec.questions.filter(q => ex.examOnly.includes(q.id)) : sec.questions; }
export function examSectionDone(d, sec) { return countedQs(d, examQuestions(sec, expeditionOf(d))).every(q => done(d, q.id)); }

/** what the chosen expedition or mission includes */
export function expeditionScope(d) {
  const ex = expeditionOf(d);
  return {
    ex,
    stops: STOPS.map((s, i) => ({ s, i })).filter(({ s }) => !ex.stops || ex.stops.includes(s.id)),
    hotspots: HOTSPOTS.filter(x => requiredHotspot(d, x) && (!ex.hotspots || ex.hotspots.includes(x.id)) && (!ex.stops || ex.stops.includes(x.stop))),
    fieldTasks: FIELD_TASKS.filter(t => ex.fieldTasks.includes(t.id)),
    checkpoints: ex.challenges ? CHECKPOINTS.filter(cp => !ex.stops || cp.stops.some(s => ex.stops.includes(s))) : [],
    investigations: ex.investigations,
    exam: ex.exam === 'all' ? EXAM : EXAM.filter(s => ex.exam.includes(s.title))
  };
}

export function computeProgress(d) {
  const sc = expeditionScope(d);
  const frac = (arr, ok) => (arr.length ? arr.filter(ok).length / arr.length : null);
  const parts = [
    [0.12, frac(sc.stops, ({ i }) => d.visited[i])],
    [0.25, frac(sc.hotspots, x => d.hotspots[x.id])],
    [0.12, frac(sc.fieldTasks, t => fieldTaskComplete(d, t))],
    [0.21, frac(sc.checkpoints, cp => challengeDone(d, cp.id))],
    [0.15, frac(sc.investigations, x => invDone(d, x))],
    [0.15, frac(sc.exam, s => examSectionDone(d, s))]
  ];
  const used = parts.filter(p => p[1] !== null);
  const wsum = used.reduce((a, p) => a + p[0], 0) || 1;
  const pct = Math.round(100 * used.reduce((a, p) => a + p[0] * p[1], 0) / wsum);
  // enrichment is tracked separately and never changes the GCSE percentage
  const enr = HOTSPOTS.filter(x => hotspotOptional(x.id));
  return { pct, mode: sc.ex.id, pathway: pathwayOf(d).id, enrichment: { found: enr.filter(x => d.hotspots[x.id]).length, total: enr.length } };
}

const has = (d, ids) => ids.every(id => d.hotspots[id]);
const ft = (d, id) => fieldTaskComplete(d, FIELD_TASKS.find(t => t.id === id));
const visitedAll = (d, ids) => ids.every(id => d.visited[stopIdx(id)]);

// Badges reward demonstrated understanding (correct answers, completed tasks), not just clicking.
export const BADGES = [
  { id: 'explorer', name: 'Cellular Explorer', icon: '🧭', desc: 'Visit an animal cell, a plant cell and a bacterium, and use the scale steps to zoom from tissue to organelle at least once.',
    check: d => visitedAll(d, ['a_in', 'p_out', 'b_out']) && !!d.flags.scaleStepped },
  { id: 'organelle', name: 'Organelle Specialist', icon: '🔬', desc: 'Discover every GCSE cell structure hotspot (membrane, nucleus, cytoplasm, ribosomes, mitochondria, cell wall, vacuole, chloroplast, DNA loop, plasmids) and complete the animal-cell identification task.',
    check: d => has(d, ORGANELLE_SET) && ft(d, 'ft_animal') },
  { id: 'microscopy', name: 'Microscopy Master', icon: '🔭', desc: 'Complete the microscopy required practical, including a calibrated drawing and a correct magnification calculation.',
    check: d => invDone(d, 'micro') && (correct(d, 'mi_q1') || correct(d, 'mi_q2') || correct(d, 'xb1')) },
  { id: 'specialist', name: 'Specialisation Scientist', icon: '🧬', desc: 'Complete the adaptation hunt and the specialised cells challenge, and self-assess the specialised cells 6-mark question.',
    check: d => ft(d, 'ft_adapt') && challengeDone(d, 'spec') && done(d, 'x6_spec') },
  { id: 'membrane', name: 'Membrane Investigator', icon: '💧', desc: 'Complete the diffusion, osmosis and active transport field tasks and the surface area to volume investigation.',
    check: d => ft(d, 'ft_diff') && ft(d, 'ft_osmo') && ft(d, 'ft_active') && invDone(d, 'sav') },
  { id: 'cycle', name: 'Cell Cycle Expert', icon: '♻', desc: 'Pause and count chromosomes in mitosis, and answer the cell cycle challenge correctly.',
    check: d => ft(d, 'ft_count') && challengeDone(d, 'cycle') && correct(d, 'cy_q2') },
  { id: 'practical', name: 'Practical Scientist', icon: '⚗', desc: 'Complete all three required practicals (microscopy, osmosis and microbiology) and correctly calculate a bacterial population from a mean division time. Open to Foundation and Higher Tier.',
    check: d => invDone(d, 'micro') && invDone(d, 'osmo') && invDone(d, 'microbio') && (correct(d, 'gr_q1') || correct(d, 'gr_q2') || correct(d, 'mb_q2')) },
  { id: 'master', name: 'Cell Biology Master', icon: '★', desc: 'Complete every checkpoint challenge, every exam question on your pathway (including all three 6-mark questions) and all six investigations.',
    check: d => CHECKPOINTS.every(cp => challengeDone(d, cp.id)) && EXAM.every(s => countedQs(d, s.questions).every(q => done(d, q.id))) && ['micro', 'osmo', 'microbio', 'sav', 'growth', 'size'].every(x => invDone(d, x)) }
];

export function evaluateBadges(store) {
  const d = store.data, fresh = [];
  BADGES.forEach(b => { if (!d.badges[b.id] && b.check(d)) { d.badges[b.id] = Date.now(); fresh.push(b); } });
  if (fresh.length) store.save();
  return fresh;
}

export function certificateReady(d) {
  const sc = expeditionScope(d), missing = [];
  sc.stops.forEach(({ s, i }) => { if (!d.visited[i]) missing.push(`Visit: ${s.name}`); });
  sc.fieldTasks.forEach(t => { if (!fieldTaskComplete(d, t)) missing.push(`Field task: ${t.title}`); });
  sc.checkpoints.forEach(cp => { if (!challengeDone(d, cp.id)) missing.push(`Checkpoint ${cp.n} challenge: ${cp.title}`); });
  sc.investigations.forEach(x => { if (!invDone(d, x)) missing.push(`Investigation: ${INV_NAMES[x]}`); });
  sc.exam.forEach(s => { if (!examSectionDone(d, s)) missing.push(`Exam practice: ${s.title}`); });
  return { ready: missing.length === 0, missing, mode: sc.ex };
}
export const INV_NAMES = { micro: 'A. Microscopy (required practical)', osmo: 'B. Osmosis in potato (required practical)', microbio: 'C. Antimicrobials (required practical)', sav: 'D. Surface area to volume ratio and exchange surfaces', growth: 'E. Bacterial population growth', size: 'F. Cell size, estimation and resolution' };
