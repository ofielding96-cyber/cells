// Automated checks for Cellular Expedition.
//   npm run build && npm test
// Part 1 runs in Node: content integrity, calculation marking and the investigation models.
// Part 2 runs the built app in headless Chromium (software WebGL) with Playwright: boot, every location,
// every hotspot anchor, panels, investigations, field tasks, saving, URL parameters and accessibility basics.
// These are automated checks in a headless browser. They are NOT tests on real school hardware or in a classroom.
import { createRequire } from 'node:module';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
let pass = 0, fail = 0; const failures = [];
const ok = (cond, name, extra = '') => { if (cond) { pass++; } else { fail++; failures.push(`${name}${extra ? ' – ' + extra : ''}`); console.log('  ✘', name, extra); } };
const section = (t) => console.log(`\n▶ ${t}`);

// ------------------------------------------------------------------------------------------------ Part 1
section('Content integrity');
const { HOTSPOTS, ORGANELLE_SET } = await import('../src/content/hotspots.js');
const { STOPS, CHECKPOINTS, SCALE_MAP } = await import('../src/content/stops.js');
const { CHALLENGES, EXAM, ALL_QUESTIONS } = await import('../src/content/questions.js');
const { FIELD_TASKS } = await import('../src/content/fieldtasks.js');
const { EXPEDITIONS, LENGTHS, MISSIONS } = await import('../src/content/expeditions.js');
const { VOCAB, SYL, PARTS } = await import('../src/content/vocab.js');
const { BADGES } = await import('../src/core/progress.js');
const { STATIONS } = await import('../src/content/stations.js');
const stopIds = new Set(STOPS.map(s => s.id));
const hsIds = new Set(HOTSPOTS.map(h => h.id));

ok(HOTSPOTS.length >= 45 && HOTSPOTS.length <= 60, `45–60 hotspots (${HOTSPOTS.length})`);
ok(hsIds.size === HOTSPOTS.length, 'hotspot ids unique');
HOTSPOTS.forEach(h => {
  ok(stopIds.has(h.stop), `hotspot ${h.id} stop exists`);
  ok(h.title && h.text && h.sf && h.narr && h.q && Array.isArray(h.vocab) && h.vocab.length, `hotspot ${h.id} has explanation, structure→function, narration, vocabulary and quick check`);
  ok('misconception' in h, `hotspot ${h.id} has a misconception field`);
  h.vocab.forEach(v => ok(VOCAB[v] || VOCAB[v.toLowerCase()], `vocabulary “${v}” (${h.id}) defined`));
});
ok(ORGANELLE_SET.every(id => hsIds.has(id)), 'organelle badge hotspots exist');
CHECKPOINTS.forEach(cp => { ok(cp.stops.every(s => stopIds.has(s)), `checkpoint ${cp.id} stops exist`); ok((CHALLENGES[cp.id] || []).length > 0, `checkpoint ${cp.id} has a challenge`); });
STOPS.forEach(s => ok(CHECKPOINTS.some(c => c.stops.includes(s.id)), `stop ${s.id} belongs to a checkpoint`));
Object.values(SCALE_MAP).forEach(m => Object.values(m).forEach(id => ok(stopIds.has(id), `scale step target ${id} exists`)));
STATIONS.forEach(st => ok(stopIds.has(st.enter), `station ${st.id} enters a real stop`));
const qs = [...ALL_QUESTIONS(), ...FIELD_TASKS.map(t => t.q)];
const qIds = qs.map(q => q.id);
ok(new Set(qIds).size === qIds.length, 'question ids unique', qIds.filter((x, i) => qIds.indexOf(x) !== i).join(','));
qs.forEach(q => {
  ok(['AO1', 'AO2', 'AO3'].includes(q.ao), `question ${q.id} has an AO`);
  if (q.type === 'mcq') ok(q.options.filter(o => o.ok).length === 1, `mcq ${q.id} has exactly one correct option`);
  if (q.type === 'calc') ok(typeof q.answer === 'number' && q.solution?.length, `calc ${q.id} has numeric answer and worked solution`);
  if (q.type === 'extended') ok(q.marks === 6 && q.levels && q.points, `extended ${q.id} is 6 marks with levels and indicative content`);
});
const six = EXAM.flatMap(s => s.questions).filter(q => q.type === 'extended').map(q => q.id);
ok(six.length >= 3 && ['x6_spec', 'x6_osmo', 'x6_stem'].every(x => six.includes(x)), 'three 6-mark questions: specialised cells, osmosis practical, stem cells');
ok(['AO1', 'AO2', 'AO3'].every(a => qs.some(q => q.ao === a)), 'all three AOs assessed');
FIELD_TASKS.forEach(t => ok(t.stops.every(s => stopIds.has(s)) && t.q && ['pick', 'control', 'tool'].includes(t.kind), `field task ${t.id} valid`));
const envsWithTasks = new Set(FIELD_TASKS.flatMap(t => t.stops.map(s => STOPS.find(x => x.id === s).env)));
['animal', 'plant', 'bacteria', 'gallery', 'transport', 'cellcycle', 'stem'].forEach(e => ok(envsWithTasks.has(e), `environment ${e} has a field task`));
[...LENGTHS, ...MISSIONS].forEach(id => {
  const ex = EXPEDITIONS[id];
  ok(!!ex, `expedition ${id} defined`);
  (ex.stops || []).forEach(s => ok(stopIds.has(s), `expedition ${id} stop ${s} exists`));
  (ex.hotspots || []).forEach(x => ok(hsIds.has(x), `expedition ${id} hotspot ${x} exists`));
  ex.fieldTasks.forEach(x => ok(FIELD_TASKS.some(t => t.id === x), `expedition ${id} field task ${x} exists`));
  (ex.exam === 'all' ? [] : ex.exam).forEach(x => ok(EXAM.some(s => s.title === x), `expedition ${id} exam section ${x} exists`));
});
ok(BADGES.length === 8, '8 badges');
['Cellular Explorer', 'Organelle Specialist', 'Microscopy Master', 'Specialisation Scientist', 'Membrane Investigator', 'Cell Cycle Expert', 'Practical Scientist', 'Cell Biology Master'].forEach(n => ok(BADGES.some(b => b.name === n), `badge ${n}`));
ok(Object.keys(SYL).every(k => VOCAB[k] || VOCAB[k.toUpperCase()]), 'every syllable entry is a vocabulary term');
ok(Object.keys(PARTS).every(k => VOCAB[k]), 'every word-part entry is a vocabulary term');

section('Calculation marking (equivalent forms and rounding)');
const { parseNumber, checkCalc } = await import('../src/ui/quiz.js');
const P = [['0.005', 0.005], ['5 × 10^-3', 0.005], ['5x10^-3', 0.005], ['5×10⁻³', 0.005], ['5e-3', 0.005], ['1/200', 0.005], ['1,000', 1000], ['1 000', 1000], ['25 µm', 25], ['-4.7%', -4.7], ['×400', 400], ['x400', 400], ['400:1', 400], ['3 : 1', 3], ['abc', null], ['', null]];
P.forEach(([s, v]) => { const r = parseNumber(s); ok(v === null ? r === null : Math.abs(r - v) < 1e-9, `parseNumber("${s}") = ${v}`, `got ${r}`); });
const cc_ = (q, t) => checkCalc(q, parseNumber(t));
const cq = { answer: 0.025, tol: 0.02, alts: [{ value: 25, wrong: true, note: 'units' }] };
ok(cc_(cq, '0.025').ok, 'calc: exact');
ok(cc_(cq, '0.0251').ok, 'calc: rounding within tolerance');
ok(cc_(cq, '2.5 × 10^-2').ok, 'calc: standard form');
ok(!cc_(cq, '25').ok, 'calc: wrong unit flagged');
ok(!cc_(cq, '0.03').ok, 'calc: wrong value rejected');

section('Investigation models');
const inv = await import('../src/ui/investigations.js');
const d1 = inv.makeOsmoData(1234), d2 = inv.makeOsmoData(1234);
ok(JSON.stringify(d1) === JSON.stringify(d2), 'osmosis data reproducible from seed');
ok(d1.cs >= 0.25 && d1.cs <= 0.35, 'cell sap concentration in realistic range');
ok(inv.osmoModel(0, 0.3) > 0 && inv.osmoModel(1, 0.3) < 0 && Math.abs(inv.osmoModel(0.3, 0.3)) < 1e-9, 'osmosis model: gain in water, loss in 1.0 M, zero at cell sap');
ok(Math.abs(inv.zeroCross([[0, 10], [0.2, 4], [0.4, -4], [0.6, -9]]) - 0.3) < 1e-9, 'zero-crossing interpolation');
ok(inv.umPerDiv(40) === 3.6 && inv.umPerDiv(10) === 14.4, 'graticule calibration (µm per division)');
ok(inv.savStats(1).ratio === 6 && inv.savStats(3).ratio === 2, 'SA:V ratios');
ok(inv.changedFrac(1, 10) === 1 && inv.changedFrac(3, 10) < 1, 'small cube changes completely first');
ok(inv.bacteriaAfter(1, 120, 20) === 64 && inv.bacteriaAfter(500, 300, 30) === 512000, '2ⁿ bacterial growth');

section('V1.2 curriculum classification');
const CUR = await import('../src/content/curriculum.js');
const PROG = await import('../src/core/progress.js');
const invSrc = fs.readFileSync(path.join(root, 'src/ui/investigations.js'), 'utf8');
const invIds = new Set([...invSrc.matchAll(/id: '([A-Za-z0-9_]+)', type: '/g)].map(m => m[1]));
if (invSrc.includes('id: `sav_r${s}`')) [1, 2, 3].forEach(n => invIds.add(`sav_r${n}`));
const allIds = new Set([...ALL_QUESTIONS().map(q => q.id), ...invIds]);
ALL_QUESTIONS().forEach(q => ok(CUR.QUESTION_META[q.id], `question ${q.id} has curriculum metadata`));
invIds.forEach(id => ok(CUR.QUESTION_META[id], `investigation question ${id} has curriculum metadata`));
Object.keys(CUR.QUESTION_META).forEach(id => ok(allIds.has(id), `metadata entry ${id} refers to a real question`));
Object.entries(CUR.QUESTION_META).forEach(([id, m]) => ok(['FH', 'H'].includes(m.tier) && CUR.CLS[m.cls] && /^4\.1/.test(m.spec), `metadata ${id} is well formed`));
HOTSPOTS.forEach(h => ok(CUR.HOTSPOT_CLASS[h.id] && CUR.HOTSPOT_CLASS[h.id].obj.length > 0, `hotspot ${h.id} is classified`));
Object.keys(CUR.HOTSPOT_CLASS).forEach(id => ok(hsIds.has(id), `classification ${id} refers to a real hotspot`));
ok(ALL_QUESTIONS().every(q => q.ht === undefined), 'no legacy ht flags on questions');
ok(!/ht: true/.test(invSrc), 'no legacy ht flags in investigations');
// only standard-form items are Higher Tier
const htIds = Object.entries(CUR.QUESTION_META).filter(([, m]) => m.tier === 'H').map(([id]) => id);
const byId = Object.fromEntries(ALL_QUESTIONS().map(q => [q.id, q]));
ok(htIds.length >= 4 && htIds.every(id => /4\.1\.1\.6/.test(CUR.QUESTION_META[id].spec)), 'Higher Tier items are all 4.1.1.6', htIds.join(','));
htIds.filter(id => byId[id]).forEach(id => ok(byId[id].form === 'sf', `HT item ${id} requires standard form`));
// bacterial population calculations are for BOTH tiers
['mb_q2', 'mb_q5', 'xb4', 'gr_q1', 'gr_q2', 'gr_q4', 'gr_q5'].forEach(id => ok(CUR.QUESTION_META[id].tier === 'FH', `bacterial calculation ${id} is Foundation and Higher`));
['mb_q1', 'mb_area_C', 'mb_area_C_clear', 'xb8'].forEach(id => ok(CUR.QUESTION_META[id].tier === 'FH', `πr² item ${id} is Foundation and Higher`));
ok(['mb_q2', 'xb4', 'gr_q1', 'mb_area_C'].every(id => CUR.QUESTION_META[id].bio), 'culturing items flagged Biology only');
ok(!CUR.QUESTION_META.mi_q1.bio && !CUR.QUESTION_META.os_q1.bio, 'combined-science items not flagged Biology only');
const F = CUR.PATHWAYS.foundation, Hh = CUR.PATHWAYS.higher, A = CUR.PATHWAYS.advanced;
ok(CUR.questionCounts({ id: 'gr_q1' }, F) && CUR.questionCounts({ id: 'mb_q2' }, F) && CUR.questionCounts({ id: 'xb4' }, F), 'Foundation counts the bacterial calculations');
ok(!CUR.questionCounts({ id: 'gr_q2h' }, F) && !CUR.questionCounts({ id: 'xb4h' }, F) && !CUR.questionCounts({ id: 'mb_q4' }, F), 'Foundation excludes only HT standard-form items');
ok(CUR.questionCounts({ id: 'gr_q2h' }, Hh) && CUR.questionCounts({ id: 'xb4h' }, A), 'Higher and Advanced count HT items');
ok(ALL_QUESTIONS().filter(q => !CUR.questionCounts(q, F)).every(q => CUR.qMeta(q).tier === 'H'), 'nothing but HT is excluded from Foundation');
ok(CUR.hotspotOptional('h_dna_helix') && CUR.hotspotOptional('h_b_flagellum') && !CUR.hotspotOptional('h_a_chromatin') && !CUR.hotspotOptional('h_sc_adult'), 'optional hotspots are those without core content');
HOTSPOTS.filter(h => CUR.hotspotOptional(h.id)).forEach(h => ok(!CUR.HOTSPOT_CLASS[h.id].obj.some(o => o[0] === 'core' || o[0] === 'ht'), `optional hotspot ${h.id} has no compulsory content`));
ok(PROG.INV_NAMES.size && inv.INV_INFO.size && !inv.INV_INFO.growth.ht, 'size investigation exists; growth not marked HT');
ok(EXPEDITIONS.core.investigations.includes('microbio') && EXPEDITIONS.core.investigations.includes('micro') && EXPEDITIONS.core.investigations.includes('osmo'), 'core route includes all three required practicals');

section('V1.2 completion criteria');
const fresh = (pw, ex = 'full') => ({ version: 1, expedition: ex, pathway: pw, visited: {}, unlocked: { 0: true }, hotspots: {}, answers: {}, fieldTasks: {}, observations: {}, predictions: {}, investigations: {}, badges: {}, drawings: {}, comparisons: {}, flags: {} });
['foundation', 'higher', 'advanced'].forEach(pw => {
  const d = fresh(pw), p0 = PROG.computeProgress(d).pct;
  HOTSPOTS.filter(h => CUR.hotspotOptional(h.id)).forEach(h => { d.hotspots[h.id] = true; });
  ok(PROG.computeProgress(d).pct === p0, `${pw}: discovering enrichment hotspots does not change the percentage`);
  const d2 = fresh(pw); HOTSPOTS.filter(h => !CUR.hotspotOptional(h.id)).forEach(h => { d2.hotspots[h.id] = true; });
  ok(PROG.computeProgress(d2).pct > p0, `${pw}: required hotspots raise the percentage`);
});
const dF = fresh('foundation'), dH = fresh('higher');
CHALLENGES.microbio.filter(q => CUR.qMeta(q).tier === 'FH').forEach(q => { dF.answers[q.id] = { done: true }; dH.answers[q.id] = { done: true }; });
ok(PROG.challengeDone(dF, 'microbio'), 'Foundation: microbiology checkpoint complete without the HT item');
ok(!PROG.challengeDone(dH, 'microbio'), 'Higher: microbiology checkpoint needs the HT standard-form item');
const dx = fresh('foundation'); dx.answers.xb4h = { done: true, score: 3 };
ok(!PROG.countedQs(dx, EXAM[1].questions).some(q => q.id === 'xb4h'), 'Foundation exam score excludes xb4h');
ok(PROG.countedQs(fresh('higher'), EXAM[1].questions).some(q => q.id === 'xb4h'), 'Higher exam score includes xb4h');
ok(ORGANELLE_SET.every(id => !CUR.hotspotOptional(id)), 'badges never require an optional (enrichment) hotspot');
ok(PROG.computeProgress(fresh('advanced')).enrichment.total > 0, 'advanced pathway tracks enrichment separately');
ok(CUR.pathwayOf({}).id === 'higher' && CUR.pathwayOf({ pathway: 'nonsense' }).id === 'higher', 'unknown pathway falls back to Higher');

section('V1.2 calculations and conventions');
const { isStandardForm } = await import('../src/ui/quiz.js');
[['8.19 × 10^5', true], ['8.19x10^5', true], ['8.19×10⁵', true], ['8.19e5', true], ['819200', false], ['81.9 × 10^4', false], ['0.5 × 10^6', false], ['2 × 10^-6', true]].forEach(([t, v]) => ok(isStandardForm(t) === v, `isStandardForm("${t}") = ${v}`));
const sfQ = byId.mb_q4;
ok(!checkCalc(sfQ, parseNumber('819200'), '819200').ok, 'HT standard-form item rejects ordinary notation');
ok(checkCalc(sfQ, parseNumber('8.192 × 10^5'), '8.192 × 10^5').ok, 'HT standard-form item accepts standard form');
ok(checkCalc(byId.xb4, parseNumber('256000'), '256000').ok && checkCalc(byId.xb4, parseNumber('2.56 × 10^5'), '2.56 × 10^5').ok, 'Foundation bacterial item accepts any correct form');
ok(checkCalc(byId.mb_q5, 1600).ok && !checkCalc(byId.mb_q5, 500).ok, 'varied starting number and division time (50 × 2⁵)');
ok(inv.bacteriaAfter(50, 150, 30) === 1600 && inv.bacteriaAfter(1, 480, 20) === 16777216, 'growth model with unit conversion');
// inhibition zones
const Z = inv.zoneAreas(20);
ok(Math.abs(Z.total - Math.PI * 100) < 1e-9 && Math.abs(Z.clear - Math.PI * 91) < 1e-9, 'zone areas: total includes disc, clear excludes disc');
ok(inv.zoneAreas(6).clear === 0 && inv.zoneAreas(0).clear === 0, 'control disc: no inhibition, clear area 0');
ok(checkCalc(byId.xb8, 286).ok && !checkCalc(byId.xb8, Math.PI * 100).ok, 'xb8 marks the clear area excluding the disc');
ok(EXAM.flatMap(s => s.questions).concat(CHALLENGES.microbio).filter(q => /zone/.test(q.prompt || '') && q.type === 'calc').every(q => /includ|EXCLUD|exclud|total/i.test(q.prompt)), 'every zone calculation states its convention');
ok(/zoneAreas\(z\.control/.test(invSrc) && /no inhibition/.test(invSrc), 'investigation treats the water control as no inhibition');
// water uptake and percentiles
ok(Math.abs(inv.uptakeRate(0.6, 4) - 0.15) < 1e-12 && checkCalc(byId.xb6, 0.15).ok && !checkCalc(byId.xb6, 2.4).ok, 'water uptake rate = mass ÷ time');
ok(inv.percentile(inv.PCTILE_DATA, 90) === 7.8 && inv.percentile(inv.PCTILE_DATA, 25) === 4.2 && inv.percentile(inv.PCTILE_DATA, 100) === 11.2, 'nearest-rank percentiles');
ok(checkCalc(byId.xb7, 5).ok && !checkCalc(byId.xb7, 5.09).ok, 'xb7 50th percentile is the median, not the mean');
// size, conversions, drawing scale
ok(inv.convertLen(0.15, 'mm', 'µm') === 150 && Math.abs(inv.convertLen(25, 'nm', 'µm') - 0.025) < 1e-12 && inv.convertLen(1, 'cm', 'mm') === 10, 'unit conversions');
ok(inv.ordersOfMagnitude(20, 2) === 1 && inv.ordersOfMagnitude(100000, 25) === 4, 'orders of magnitude');
const ea = inv.estAreas(), pctN = ea.nuc / ea.cell * 100; ok(pctN > 5 && pctN < 13, 'estimation answer is in the sensible range');
ok(checkCalc(byId.xb9, 10).ok && !checkCalc(byId.xb9, 10000).ok, 'image size = real size × magnification, units converted');
ok(/drawLabel\(dctx, anchor/.test(invSrc) && typeof inv.drawLabel === 'function', 'drawing labels use ruled straight lines');
ok(/Screens resize images/.test(invSrc), 'drawing magnification vs microscope magnification is explained');
ok(inv.diffusedDist(1, 5) === inv.diffusedDist(3, 5) && inv.changedFrac(1, 5) > inv.changedFrac(3, 5), 'SA:V: same distance diffused, larger proportion in small cube');
ok(inv.EXCHANGE_SURFACES.length === 5 && ['Digestive', 'Respiratory', 'Botanical'].every(x => inv.EXCHANGE_SURFACES.some(e => e.home.startsWith(x))), 'exchange-surface comparison with cross-expedition allocation');

// ------------------------------------------------------------------------------------------------ Part 2
section('Browser (headless Chromium, software WebGL)');
if (!fs.existsSync(path.join(root, 'dist/app.js'))) { console.log('  dist/app.js missing – run npm run build first'); process.exit(1); }
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.map': 'application/json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!f.startsWith(root)) { r.writeHead(403); return r.end(); } fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
await new Promise(r => srv.listen(0, r));
const base = `http://localhost:${srv.address().port}/`;
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

async function page(q = '', vp = { width: 1366, height: 768 }, opts = {}) {
  const ctx = await browser.newContext({ viewport: vp, ...opts });
  const pg = await ctx.newPage();
  pg.errors = []; pg.warnings = [];
  pg.on('pageerror', e => pg.errors.push(e.message));
  pg.on('console', m => { if (m.type() === 'error') pg.errors.push(m.text()); if (m.type() === 'warning' && !/GPU stall|GL Driver/.test(m.text())) pg.warnings.push(m.text()); });
  await pg.goto(base + q);
  await pg.waitForFunction(() => window.__expedition, null, { timeout: 60000 });
  await pg.waitForTimeout(600);
  return pg;
}

// --- boot + intro
let pg = await page();
ok(await pg.evaluate(() => document.title.includes('Cellular Expedition')), 'page title');
ok(await pg.locator('.modal').count() === 1, 'mission briefing shown on first visit');
const keys = await pg.evaluate(() => Object.keys(localStorage));
ok(keys.length > 0 && keys.every(k => k.startsWith('cellularExpedition.')), 'localStorage uses only the cellularExpedition.* namespace', keys.join(','));
await pg.getByRole('button', { name: /Guided route/ }).click();
await pg.waitForTimeout(400);
ok(await pg.locator('.modal').count() === 0, 'briefing closes when a mode is chosen');

// --- every location: environment builds, all hotspot anchors exist
section('Every location and hotspot anchor');
const visits = await pg.evaluate(async (ids) => {
  const app = window.__expedition, out = [];
  for (let i = 0; i < ids.length; i++) {
    app.nav.teleportToStop(i);
    await new Promise(r => setTimeout(r, 60));
    app.hotspots.ensureEnv(app.world.current);
    out.push({ id: ids[i], env: app.world.current.id, ok: app.currentStopDef().id === ids[i] });
  }
  return out;
}, STOPS.map(s => s.id));
visits.forEach(v => ok(v.ok, `travel to ${v.id} (${v.env})`));
ok(!pg.warnings.some(w => /Missing anchor/.test(w)), 'every hotspot has a 3D anchor', pg.warnings.filter(w => /Missing anchor/.test(w)).join('; '));
const markerCount = await pg.evaluate(() => window.__expedition.hotspots.items.length);
ok(markerCount === HOTSPOTS.length, `all ${HOTSPOTS.length} hotspot markers created`, `got ${markerCount}`);
ok(pg.errors.length === 0, 'no errors while visiting every location', pg.errors.slice(0, 3).join(' | '));

// hotspot markers are real focusable buttons and open an information card
await pg.evaluate(() => window.__expedition.nav.teleportToStop(3)); // inside the animal cell
await pg.waitForTimeout(1200);
const visibleMarkers = await pg.locator('#hotspot-layer .hs:not([hidden])').count();
ok(visibleMarkers > 0, 'hotspot markers visible inside the animal cell', `visible ${visibleMarkers}`);
if (visibleMarkers) {
  // keyboard route: focus the marker button and press Enter
  await pg.locator('#hotspot-layer .hs:not([hidden])').first().focus();
  await pg.keyboard.press('Enter');
  await pg.waitForTimeout(300);
  ok(await pg.locator('#card:not([hidden]) h2').count() === 1, 'hotspot opens an information card');
  ok(await pg.locator('#card .card-sec.sf').count() === 1, 'card shows structure → function');
  ok(await pg.evaluate(() => Object.keys(window.__expedition.store.data.hotspots).length) > 0, 'discovery recorded');
  await pg.keyboard.press('Escape');
}

// --- scale system
section('Scale system');
ok(await pg.locator('#scale-hud').count() === 1, 'scale HUD present');
ok(await pg.evaluate(() => !document.querySelector('.scale-bar-wrap').hidden), 'calibrated scale bar shown in a calibrated view');
await pg.evaluate(() => window.__expedition.nav.teleportToStop(20)); // membrane model (illustrative)
await pg.waitForTimeout(300);
ok(await pg.evaluate(() => document.querySelector('.scale-bar-wrap').hidden), 'no scale bar in an illustrative (uncalibrated) view');
ok(/ILLUSTRATIVE/.test(await pg.locator('#scale-hud').innerText()), 'illustrative view is labelled');
ok(await pg.evaluate(() => document.querySelector('#scale-hud [aria-live]') !== null), 'scale changes are announced (aria-live)');
await pg.evaluate(() => window.__expedition.nav.teleportToStop(3));
await pg.waitForTimeout(200);
await pg.locator('.scale-step', { hasText: 'Organelle' }).click();
await pg.waitForFunction(() => window.__expedition.currentStopDef().id === 'a_mito', null, { timeout: 15000 }).catch(() => {});
ok(await pg.evaluate(() => window.__expedition.currentStopDef().id) === 'a_mito', 'scale step travels to the organelle level');
await pg.locator('#btn-compare').click();
ok(await pg.locator('.compare-svg svg').count() === 1, 'compare sizes tool opens');
await pg.getByRole('button', { name: 'Equal display size' }).click();
ok(/NOT TO SCALE/.test(await pg.locator('.compare-cap').innerText()), 'equal-size mode is labelled not to scale');
await pg.keyboard.press('Escape');
await pg.locator('#btn-specimen').click();
ok(await pg.locator('.modal').count() === 1, 'specimen inspector opens');
await pg.keyboard.press('Escape');

// --- field task: pick + keyboard alternative
section('Field tasks');
await pg.evaluate(() => window.__expedition.nav.teleportToStop(3));
await pg.waitForTimeout(300);
const ftPick = await pg.evaluate(() => { const ft = window.__expedition.fieldTasks; ['nucleus', 'cell membrane', 'mitochondrion', 'ribosome', 'cytoplasm'].forEach(x => ft.onPick(x)); return !!window.__expedition.store.data.fieldTasks.ft_animal?.scene; });
ok(ftPick, 'animal cell identification task completes from scene picks');
await pg.evaluate(() => window.__expedition.renderPanel());
ok(await pg.locator('#panel-left .ft .question').count() > 0, 'follow-up question appears after the scene task');
const realPick = await pg.evaluate(() => { const app = window.__expedition; const env = app.world.current; return env.pickables.some(o => o.userData.pick || o.parent?.userData.pick); });
ok(realPick, 'structures in the animal cell are clickable (pick ids)');
// control task: plant turgor
await pg.evaluate(async () => { const app = window.__expedition; app.nav.teleportToStop(6); });
await pg.waitForTimeout(300);
await pg.locator('#env-ctrl').getByRole('button', { name: 'Concentrated sugar' }).click();
await pg.waitForTimeout(300);
await pg.locator('#env-ctrl').getByRole('button', { name: 'Pure water' }).click();
await pg.waitForTimeout(400);
ok(await pg.evaluate(() => !!window.__expedition.store.data.fieldTasks.ft_turgor?.scene), 'turgor task completes from the environment controls');

// --- transport simulation responds to controls
section('Membrane simulator');
await pg.evaluate(() => window.__expedition.nav.teleportToStop(21));
await pg.waitForTimeout(300);
await pg.locator('#env-ctrl').getByRole('button', { name: 'Concentrated' }).click();
await pg.waitForFunction(() => window.__expedition.world.current.sim.membraneY < -0.5, null, { timeout: 30000 }).catch(() => {});
const my = await pg.evaluate(() => window.__expedition.world.current.sim.membraneY);
ok(my < -0.5, 'osmosis: water leaves the cell in a concentrated solution (inside shrinks)', `membraneY ${my}`);

// --- V1.1 scientific geometry (regression checks for the visual refinement release)
section('Scientific geometry (V1.1)');
const stopIx = (id) => STOPS.findIndex(s => s.id === id);
const geo = await pg.evaluate(async (ix) => {
  const app = window.__expedition, W = app.world, out = {};
  const go = async (i) => { app.nav.teleportToStop(i); await new Promise(r => setTimeout(r, 120)); };
  // plant cell: every organelle in the cytoplasm layer, sap only in the vacuole, in every turgor state
  await go(ix.p_out); const plant = W.current;
  out.plant = []; for (const v of [1, 0.5, 0, 1]) { plant.set('turgor', v); out.plant.push(plant.checkCompartments()); }
  plant.set('cutaway', true); out.plantCut = W.clip.constant; plant.set('cutaway', false); out.plantCutOff = W.clip.constant;
  // chloroplasts: grana made of separate thylakoid discs
  out.chloro = []; plant.group.traverse(o => { if (o.userData.kind === 'chloroplast' && o.userData.grana) out.chloro.push([o.userData.grana, o.userData.discs]); });
  // leaf section: chloroplasts only inside mesophyll and guard cells
  await go(ix.p_tissue); out.leaf = W.current.checkLeaf();
  // animal cut-away
  await go(ix.a_out); const an = W.current; an.set('cutaway', true); out.animalCut = W.clip.constant; an.set('cutaway', false); out.animalCutOff = W.clip.constant;
  // bacterium: distinct chromosome and plasmids; no ribosome right at the inside viewpoint
  await go(ix.b_in); const b = W.current; let bact = null; b.group.traverse(o => { if (o.userData.parts && o.userData.parts.ribosomes) bact = o; });
  const P = bact.userData.parts, cam = b.vps.b_in.pos, M = new (cam.constructor)(), mat = P.ribosomes.matrixWorld.clone(); let near = 1e9;
  const m4 = P.ribosomes.instanceMatrix.array;
  for (let i = 0; i < P.ribosomes.count; i++) { M.set(m4[i * 16 + 12], m4[i * 16 + 13], m4[i * 16 + 14]).applyMatrix4(mat); near = Math.min(near, M.distanceTo(cam)); }
  const colOf = (g) => { let c = null; g.traverse(o => { if (!c && o.material && o.material.color) c = o.material.color.getHex(); }); return c; };
  out.bact = { near, plasmids: P.plasmids.length, dna: colOf(P.dna), plasmid: colOf(P.plasmids[0]) };
  return out;
}, { p_out: stopIx('p_out'), p_tissue: stopIx('p_tissue'), a_out: stopIx('a_out'), b_in: stopIx('b_in') });
geo.plant.forEach(r => ok(r.violations.length === 0, `plant cell compartments correct (${r.state})`, r.violations.slice(0, 3).join('; ')));
ok(geo.plantCut < 1000 && geo.plantCutOff >= 1000, 'plant cut-away slice switches on and off');
ok(geo.chloro.length > 0 && geo.chloro.every(([g, d]) => g >= 5 && d >= 3 * g), 'chloroplasts have grana made of separate thylakoid discs', JSON.stringify(geo.chloro.slice(0, 3)));
ok(geo.leaf.total > 200 && geo.leaf.outside === 0, 'leaf: every chloroplast is inside a mesophyll or guard cell', JSON.stringify(geo.leaf));
ok(geo.leaf.inEpidermis === 0, 'leaf: no chloroplasts in epidermis cells');
ok(geo.leaf.stomata >= 3 && geo.leaf.spongy >= 20, 'leaf: stomata and spongy mesophyll present');
ok(geo.animalCut < 1000 && geo.animalCutOff >= 1000, 'animal cut-away switches on and off');
ok(geo.bact.near > 2.5, 'bacterium: no ribosome directly in front of the inside viewpoint', `nearest ${geo.bact.near.toFixed(2)}`);
ok(geo.bact.plasmids >= 1 && geo.bact.dna !== geo.bact.plasmid, 'bacterium: plasmids drawn in a different colour from the chromosome');
for (const id of ['t_diff', 't_osmo', 't_active']) {
  await pg.evaluate((i) => window.__expedition.nav.teleportToStop(i), stopIx(id));
  await pg.waitForTimeout(1200);
  const txt = await pg.locator('#env-ctrl').innerText();
  ok(!/\bnull\b|undefined|NaN/.test(txt), `membrane panel (${id}) shows no null/undefined/NaN`);
  ok(/channel protein/i.test(txt) && /carrier protein/i.test(txt), `membrane panel (${id}) distinguishes channel and carrier proteins`);
}
ok(pg.errors.length === 0, 'no errors in the scientific geometry checks', pg.errors.slice(0, 3).join(' | '));

// --- cell cycle
section('Cell cycle');
await pg.evaluate(() => window.__expedition.nav.teleportToStop(24));
await pg.waitForTimeout(300);
await pg.locator('#env-ctrl').getByRole('button', { name: 'Mitosis' }).click();
await pg.waitForTimeout(300);
const cc = await pg.evaluate(() => { const c = window.__expedition.world.current.cc; return { stage: c.stage, chrom: c.chromCount, dna: c.dna }; });
ok(cc.stage === 'mitosis' && cc.chrom === 4 && cc.dna === 2, 'jump to mitosis: DNA doubled, chromosome number unchanged', JSON.stringify(cc));
await pg.locator('#env-ctrl').getByRole('button', { name: 'Cytokinesis' }).click();
await pg.waitForTimeout(300);
const cc2 = await pg.evaluate(() => window.__expedition.world.current.cc.cells);
ok(cc2 === 2, 'cytokinesis produces two cells');

// --- investigations
section('Investigations');
for (const id of ['micro', 'osmo', 'microbio', 'sav', 'growth', 'size']) {
  await pg.evaluate((x) => window.__expedition.openInv(x), id);
  await pg.waitForTimeout(400);
  ok(await pg.locator('.modal .inv').count() === 1, `investigation ${id} opens`);
  await pg.keyboard.press('Escape');
}
await pg.evaluate(() => window.__expedition.openInv('micro'));
ok(/simulated/i.test(await pg.locator('.modal').innerText()), 'microscopy practical labelled as simulated');
ok(await pg.evaluate(() => /SIMULATED microscope image/.test(document.querySelector('.modal').textContent)), 'microscope view carries a SIMULATED label');
await pg.keyboard.press('Escape');
// a calculation question accepts an equivalent form
await pg.evaluate(() => window.__expedition.openInv('growth'));
const q1 = pg.locator('.question').filter({ hasText: 'One bacterium divides every 20 minutes. Assuming exponential growth' });
await q1.locator('input').first().fill('6.4 × 10^1');
await q1.getByRole('button', { name: 'Check' }).click();
ok(await pg.evaluate(() => !!window.__expedition.store.data.answers.gr_q1?.correct), 'calculation accepts standard form (6.4 × 10^1 = 64)');
ok(!/Calculate \(Higher Tier\)/.test(await pg.locator('.modal').innerText()), 'growth calculations are no longer headed Higher Tier');
const qh = pg.locator('.question').filter({ hasText: 'Write your answer to the 500-bacteria question' });
await qh.locator('input').first().fill('512000'); await qh.getByRole('button', { name: 'Check' }).click();
ok(/standard form/.test(await qh.locator('.feedback').innerText()) && !(await pg.evaluate(() => window.__expedition.store.data.answers.gr_q2h?.correct)), 'HT item asks for standard form when the value is right');
await qh.locator('input').first().fill('5.12 × 10^5'); await qh.getByRole('button', { name: 'Check' }).click();
ok(await pg.evaluate(() => !!window.__expedition.store.data.answers.gr_q2h?.correct), 'HT item accepts standard form');
await pg.keyboard.press('Escape');
await pg.evaluate(() => window.__expedition.openInv('microbio'));
const mbTxt = await pg.locator('.modal').innerText();
ok(/Total area, including disc/.test(mbTxt) && /Clear area, excluding disc/.test(mbTxt), 'antimicrobial table shows both area conventions');
await pg.keyboard.press('Escape');
await pg.evaluate(() => window.__expedition.openInv('size'));
ok(await pg.locator('.modal .img-label.sim').count() >= 4 && await pg.locator('.modal .sim-thumbs canvas').count() === 4, 'size investigation shows labelled SIMULATED images');
await pg.keyboard.press('Escape');

// --- journal (10 tabs) and report
section('Journal, exam and report');
await pg.locator('#btn-journal').click();
const tabs = await pg.locator('.modal [role=tab]').allInnerTexts();
ok(tabs.length === 10, '10 journal tabs', tabs.join(', '));
for (let i = 0; i < tabs.length; i++) { await pg.locator('.modal [role=tab]').nth(i).click(); await pg.waitForTimeout(80); }
ok(pg.errors.length === 0, 'every journal tab renders without errors', pg.errors.slice(0, 3).join(' | '));
await pg.locator('.modal [role=tab]', { hasText: 'Exam practice' }).click();
ok(await pg.locator('.modal .q-extended').count() >= 3, '6-mark questions present in exam practice');
ok(await pg.locator('.modal .tag.self').count() > 0, 'extended answers are self-assessed (no keyword marking)');
await pg.locator('.modal [role=tab]', { hasText: 'Summary' }).click();
ok(await pg.getByRole('button', { name: /Download report/ }).count() === 1, 'report export available');
await pg.keyboard.press('Escape');

// --- stations menu, return to lab keeps progress
section('Laboratory hub');
const before = await pg.evaluate(() => JSON.stringify(window.__expedition.store.data.hotspots));
await pg.keyboard.press('KeyT');
ok(await pg.locator('.station-btn').count() === STATIONS.length, 'stations menu lists every bench');
await pg.locator('.station-btn').first().click();
await pg.waitForTimeout(1800);
ok(await pg.evaluate(() => window.__expedition.currentStopDef().id) === STATIONS[0].enter, 'choosing a station travels there');
await pg.keyboard.press('KeyQ');
await pg.waitForTimeout(1800);
ok(await pg.evaluate(() => window.__expedition.currentStopDef().id) === 'lab', 'return to lab');
ok(await pg.evaluate(() => JSON.stringify(window.__expedition.store.data.hotspots)) === before, 'progress kept after returning to the lab');
await pg.waitForTimeout(400);
await pg.reload(); await pg.waitForFunction(() => window.__expedition); await pg.waitForTimeout(500);
ok(await pg.evaluate(() => Object.keys(window.__expedition.store.data.hotspots).length) > 0, 'progress persists after reload');

// --- accessibility basics
section('Accessibility');
const unnamed = await pg.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.offsetParent && !(b.getAttribute('aria-label') || b.textContent.trim() || b.title)).length);
ok(unnamed === 0, 'every visible button has an accessible name', `${unnamed} unnamed`);
await pg.locator('#btn-settings').click();
await pg.locator('#set-highContrast').check();
ok(await pg.evaluate(() => document.documentElement.classList.contains('high-contrast')), 'high contrast setting applies');
await pg.locator('#set-reducedMotion').check();
ok(await pg.evaluate(() => document.documentElement.classList.contains('reduce-motion')), 'reduced motion setting applies');
await pg.keyboard.press('Escape');
await pg.locator('#btn-journal').click();
await pg.locator('.modal [role=tab]', { hasText: 'Vocabulary' }).click();
await pg.locator('.modal label', { hasText: 'Show syllable' }).locator('input').check();
ok(await pg.locator('.modal .syl').count() > 10, 'vocabulary list shows syllables');
ok(await pg.locator('.modal .wp').count() > 5, 'vocabulary list shows word parts');
await pg.keyboard.press('Escape');
ok(pg.errors.length === 0, 'no errors during the main walkthrough', pg.errors.slice(0, 3).join(' | '));
await pg.context().close();

// --- URL parameters
section('URL parameters and modes');
pg = await page('?mission=microscopy');
ok(await pg.evaluate(() => window.__expedition.expedition().id) === 'microscopy', '?mission=microscopy selects the mission');
await pg.context().close();
pg = await page('?quality=low&stop=t_diff&intro=0');
ok(await pg.evaluate(() => window.__expedition.world.qualityName) === 'low', '?quality=low uses low graphics');
ok(await pg.evaluate(() => window.__expedition.currentStopDef().id) === 't_diff', '?stop= opens a location');
ok(pg.errors.length === 0, 'low quality boots without errors', pg.errors.join(' | '));
await pg.context().close();
pg = await page('?stop=a_in&intro=0', { width: 390, height: 844 }, { isMobile: true, hasTouch: true });
ok(pg.errors.length === 0, 'small touch screen boots without errors');
await pg.context().close();

pg = await page('?pathway=foundation&stop=a_in&intro=0');
ok(await pg.evaluate(() => window.__expedition.store.data.pathway) === 'foundation', '?pathway=foundation selects the Foundation pathway');
ok(/Foundation/.test(await pg.evaluate(() => document.querySelector('.progress')?.getAttribute('aria-label') || '')), 'progress bar names the pathway');
await pg.evaluate(() => window.__expedition.openInv('growth'));
ok(/Foundation and Higher Tier/.test(await pg.locator('.modal').innerText()), 'Foundation pathway sees bacterial calculations as both tiers');
await pg.keyboard.press('Escape');
await pg.locator('#btn-journal').click(); await pg.waitForTimeout(200);
ok(pg.errors.length === 0, 'Foundation pathway runs without errors', pg.errors.join(' | '));
await pg.context().close();

// --- performance indication (software rendering, so only a rough sanity check)
pg = await page('?stop=t_diff&intro=0');
const fps = await pg.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else r(n / 3); }; requestAnimationFrame(f); }));
console.log(`  (info) frames per second with SOFTWARE WebGL in headless Chromium: ${fps.toFixed(1)} – not representative of real hardware`);
ok(fps > 1, 'render loop runs');
await pg.context().close();

await browser.close(); srv.close();
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) { console.log('Failures:\n - ' + failures.join('\n - ')); process.exit(1); }
