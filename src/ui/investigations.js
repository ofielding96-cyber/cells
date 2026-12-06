import { h, openModal, toast, autosave } from './dom.js';
import { renderQuestion, parseNumber } from './quiz.js';
import { INV_NAMES } from '../core/progress.js';

// Virtual investigations. All data are SIMULATED by simple models with realistic random variation –
// they are not real measurements. Microscope views are procedurally generated SIMULATED images,
// not micrographs (see docs/SCIENCE_NOTES.md for the image policy and how licensed micrographs could be added).

export const INV_INFO = {
  micro: { title: INV_NAMES.micro, short: 'Microscopy', spec: '4.1.1.5', rp: true },
  osmo: { title: INV_NAMES.osmo, short: 'Osmosis', spec: '4.1.3.2', rp: true },
  microbio: { title: INV_NAMES.microbio, short: 'Antimicrobials', spec: '4.1.1.6', rp: true },
  sav: { title: INV_NAMES.sav, short: 'Surface area : volume', spec: '4.1.3.1' },
  growth: { title: INV_NAMES.growth, short: 'Population growth', spec: '4.1.1.6 (HT)', ht: true }
};

// seeded random (stable per session for each investigation, new data after "new data set")
function mulberry(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gauss = (r) => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const round = (x, dp) => Math.round(x * 10 ** dp) / 10 ** dp;

/** SVG scatter / line chart (keyboard-accessible description in aria-label) */
export function chart({ w = 420, hh = 240, xMin, xMax, yMin, yMax, xLabel, yLabel, series, xTicks, yTicks, zeroLine = false, logY = false }) {
  const L = 52, B = 34, T = 12, R = 12;
  const yT = (y) => logY ? Math.log10(Math.max(1e-9, y)) : y;
  const X = (x) => L + (x - xMin) / (xMax - xMin) * (w - L - R), Y = (y) => hh - B - (yT(y) - yT(yMin)) / (yT(yMax) - yT(yMin)) * (hh - B - T);
  let s = `<svg viewBox="0 0 ${w} ${hh}" class="chart" role="img" aria-label="${yLabel} against ${xLabel}. ${series.map(se => `${se.name || ''}: ${se.pts.map(p => `(${round(p[0], 3)}, ${round(p[1], 3)})`).join(', ')}`).join('. ')}">`;
  s += `<line x1="${L}" y1="${hh - B}" x2="${w - R}" y2="${hh - B}" class="ax"/><line x1="${L}" y1="${T}" x2="${L}" y2="${hh - B}" class="ax"/>`;
  (xTicks || []).forEach(x => { s += `<line x1="${X(x)}" y1="${hh - B}" x2="${X(x)}" y2="${hh - B + 4}" class="ax"/><text x="${X(x)}" y="${hh - B + 16}" class="tk" text-anchor="middle">${x}</text>`; });
  (yTicks || []).forEach(y => { s += `<line x1="${L - 4}" y1="${Y(y)}" x2="${L}" y2="${Y(y)}" class="ax"/><text x="${L - 6}" y="${Y(y) + 4}" class="tk" text-anchor="end">${logY ? fmtSF(y) : y}</text><line x1="${L}" y1="${Y(y)}" x2="${w - R}" y2="${Y(y)}" class="grid"/>`; });
  if (zeroLine && yMin < 0) s += `<line x1="${L}" y1="${Y(0)}" x2="${w - R}" y2="${Y(0)}" class="zero"/>`;
  s += `<text x="${(L + w - R) / 2}" y="${hh - 4}" class="tk" text-anchor="middle">${xLabel}</text><text x="12" y="${(T + hh - B) / 2}" class="tk" text-anchor="middle" transform="rotate(-90 12 ${(T + hh - B) / 2})">${yLabel}</text>`;
  series.forEach(se => {
    const pts = se.pts.filter(p => p[1] != null && isFinite(p[1]));
    if (se.line && pts.length > 1) s += `<polyline points="${pts.map(p => `${X(p[0])},${Y(p[1])}`).join(' ')}" class="ln ${se.cls || ''}"/>`;
    if (se.marks !== false) pts.forEach(p => { s += se.cross ? `<path d="M${X(p[0]) - 4} ${Y(p[1]) - 4}l8 8m0 -8l-8 8" class="pt-x ${se.cls || ''}"/>` : `<rect x="${X(p[0]) - 3.5}" y="${Y(p[1]) - 3.5}" width="7" height="7" class="pt ${se.cls || ''}"/>`; });
  });
  return s + '</svg>';
}
export const fmtSF = (n) => { if (n === 0) return '0'; const e = Math.floor(Math.log10(Math.abs(n))); return Math.abs(e) >= 4 ? `${round(n / 10 ** e, 2)}×10${String(e).replace(/-/, '⁻').replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d])}` : String(round(n, 2)); };

function predictionBox(app, id, prompt) {
  const inv = app.store.inv(id);
  const ta = h('textarea', { rows: 2, 'aria-label': prompt, placeholder: 'Write your prediction before you start…' }); ta.value = inv.prediction || '';
  autosave(ta, v => app.store.setInv(id, { prediction: v }));
  return h('div', { class: 'card' }, h('h4', {}, 'Prediction'), h('p', { class: 'small' }, prompt), ta);
}
function completeBtn(app, id, ready, msg) {
  const b = h('button', { class: 'btn primary', onclick: () => { const r = ready(); if (r !== true) { toast(r, 'warn', 5000); return; } app.store.setInv(id, { done: true }); toast(`Investigation complete: ${INV_INFO[id].short}. ${msg || ''}`, 'badge', 5000); b.textContent = 'Complete ✓'; } }, app.store.inv(id).done ? 'Complete ✓ (update)' : 'Mark investigation complete');
  return b;
}
const step = (n, title, ...body) => h('section', { class: 'inv-step' }, h('h3', {}, h('span', { class: 'step-n' }, n), title), ...body);

export function openInvestigationMenu(app) {
  const items = Object.entries(INV_INFO).map(([k, x]) => h('button', { class: 'mode-card', onclick: () => { m.close(); openInvestigation(app, k); } },
    h('strong', {}, x.title, app.store.inv(k).done ? ' ✓' : ''), h('span', { class: 'small' }, `Spec ${x.spec}${x.rp ? ' · Required practical' : ''}${x.ht ? ' · includes Higher Tier' : ''}`)));
  const m = openModal({ title: 'Investigations', content: h('div', {}, h('p', { class: 'muted small' }, 'All investigations are virtual and use simulated data with realistic variation. Microscope images are simulated, not real micrographs.'), h('div', { class: 'intro-modes col' }, items)) });
}

export function openInvestigation(app, id) {
  app.nav.exitLock();
  ({ micro: invMicro, osmo: invOsmo, microbio: invMicrobio, sav: invSAV, growth: invGrowth })[id](app);
}

// =====================================================================================================
// A. MICROSCOPY (required practical)
// =====================================================================================================
const SPECIMENS = {
  onion: { name: 'Onion epidermis (iodine stain)', stain: 'iodine solution', bg: '#f3e9c8', cell: { l: [180, 300], w: [45, 70] }, kind: 'plant', nucCol: '#8a5a1a', wallCol: '#9a6b2a', cyto: 'rgba(200,150,60,0.25)' },
  cheek: { name: 'Human cheek cells (methylene blue)', stain: 'methylene blue', bg: '#eef3f8', cell: { l: [50, 70], w: [45, 65] }, kind: 'animal', nucCol: '#1d3e8a', wallCol: '#5a7ac0', cyto: 'rgba(80,120,200,0.22)' },
  elodea: { name: 'Pondweed leaf (no stain needed)', stain: 'a drop of water', bg: '#eef6e6', cell: { l: [50, 110], w: [20, 35] }, kind: 'leaf', nucCol: '#4a6a3a', wallCol: '#4e7a3a', cyto: 'rgba(90,160,70,0.15)' },
  root: { name: 'Onion root tip (stained to show chromosomes)', stain: 'a DNA stain (e.g. toluidine blue)', bg: '#f1eaf4', cell: { l: [16, 24], w: [14, 20] }, kind: 'root', nucCol: '#5a2a7a', wallCol: '#8a6aa0', cyto: 'rgba(150,100,180,0.15)' }
};
const OBJECTIVES = [{ id: 4, fov: 4500 }, { id: 10, fov: 1800 }, { id: 40, fov: 450 }]; // field of view diameter (µm) with ×10 eyepiece
const EYEPIECE = 10;

/** procedurally generated cells for a specimen: positions/sizes in µm over a 5000 µm square slide area */
function makeSlide(spec, seed) {
  const r = mulberry(seed), S = SPECIMENS[spec], cells = [];
  const L = (a) => a[0] + r() * (a[1] - a[0]);
  if (spec === 'cheek') {
    for (let i = 0; i < 140; i++) cells.push({ x: (r() - 0.5) * 2600, y: (r() - 0.5) * 2600, l: L(S.cell.l), w: L(S.cell.w), a: r() * Math.PI, seed: r() });
  } else {
    // tissue: a brick-like sheet, rows of cells with varying lengths (not identical rectangles)
    let y = -2500;
    while (y < 2500) {
      const w = L(S.cell.w); let x = -2500 - r() * 200; const tilt = (r() - 0.5) * 0.06;
      while (x < 2500) { const l = L(S.cell.l); cells.push({ x: x + l / 2, y: y + w / 2, l, w, a: tilt, seed: r(), phase: r() }); x += l; }
      y += w;
    }
  }
  return cells;
}

// Resolution: a light microscope resolves ≈ 0.2 µm at best. Only structures well above this are drawn: cell outlines
// and walls, nuclei, chloroplasts (≈ 3–10 µm) and condensed chromosomes. Mitochondria (≈ 0.5–1 µm wide, barely
// resolvable and invisible without special stains), ribosomes (≈ 20–30 nm) and membranes' internal structure are
// deliberately NOT drawn: they need an electron microscope.
function drawView(cv, { spec, cells, obj, focus, light, graticule, offset }) {
  const out = cv.getContext('2d'), W = cv.width, H = cv.height, R = W / 2;
  const S = SPECIMENS[spec], fov = OBJECTIVES.find(o => o.id === obj).fov, pxPerUm = W / fov;
  // draw the specimen sharp on an offscreen canvas, then blur/dim it ONCE (per-shape filters are very slow)
  const off = drawView.off || (drawView.off = document.createElement('canvas'));
  off.width = W; off.height = H;
  const ctx = off.getContext('2d');
  ctx.save(); ctx.fillStyle = S.bg; ctx.fillRect(0, 0, W, H);
  ctx.translate(R - offset.x * pxPerUm, R - offset.y * pxPerUm); ctx.scale(pxPerUm, pxPerUm);
  const lw = 1.6 / pxPerUm;
  cells.forEach(c => {
    if (Math.abs(c.x - offset.x) > fov * 0.7 + c.l || Math.abs(c.y - offset.y) > fov * 0.7 + c.l) return;
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.a);
    if (S.kind === 'animal') {
      ctx.beginPath(); for (let k = 0; k <= 24; k++) { const t = k / 24 * Math.PI * 2, rr = 1 + 0.12 * Math.sin(t * 3 + c.seed * 9) + 0.06 * Math.sin(t * 7 + c.seed * 3); ctx.lineTo(Math.cos(t) * c.l / 2 * rr, Math.sin(t) * c.w / 2 * rr); }
      ctx.closePath(); ctx.fillStyle = S.cyto; ctx.fill(); ctx.strokeStyle = S.wallCol; ctx.lineWidth = lw * 0.8; ctx.stroke();
      ctx.beginPath(); ctx.ellipse((c.seed - 0.5) * c.l * 0.2, 0, c.l * 0.09, c.l * 0.08, 0, 0, Math.PI * 2); ctx.fillStyle = S.nucCol; ctx.fill();
    } else {
      ctx.fillStyle = S.cyto; ctx.fillRect(-c.l / 2, -c.w / 2, c.l, c.w);
      ctx.strokeStyle = S.wallCol; ctx.lineWidth = lw * (S.kind === 'root' ? 0.8 : 1.4); ctx.strokeRect(-c.l / 2, -c.w / 2, c.l, c.w);
      if (S.kind === 'leaf') { // chloroplasts around the edge
        ctx.fillStyle = '#3f8a2f'; const n = Math.round(c.l / 9);
        for (let k = 0; k < n; k++) { const px = -c.l / 2 + 4 + (k + 0.5) / n * (c.l - 8); [-1, 1].forEach(sd => { ctx.beginPath(); ctx.ellipse(px, sd * (c.w / 2 - 3.5), 2.6, 1.7, 0, 0, Math.PI * 2); ctx.fill(); }); }
      } else if (S.kind === 'root') {
        // about 1 in 8 cells is in mitosis: condensed chromosomes; the rest show a nucleus
        ctx.fillStyle = S.nucCol;
        if (c.phase < 0.12) { const sep = c.phase < 0.06 ? 0 : c.l * 0.28; for (let k = 0; k < 6; k++) { [-1, 1].forEach(sd => { if (!sep && sd > 0) return; ctx.fillRect(sd * sep / 2 - 0.6, -c.w * 0.32 + k * c.w * 0.12, sep ? 1.6 : 2, c.w * 0.08); }); } }
        else { ctx.beginPath(); ctx.ellipse(0, 0, c.w * 0.27, c.w * 0.25, 0, 0, Math.PI * 2); ctx.fill(); }
      } else { ctx.beginPath(); ctx.ellipse(c.l * (c.seed - 0.5) * 0.6, (c.seed > 0.5 ? 1 : -1) * c.w * 0.18, c.w * 0.16, c.w * 0.13, 0, 0, Math.PI * 2); ctx.fillStyle = S.nucCol; ctx.fill(); }
    }
    ctx.restore();
  });
  ctx.restore();
  const blur = Math.abs(focus) * (obj === 40 ? 1.6 : obj === 10 ? 1.0 : 0.7);
  out.save(); out.clearRect(0, 0, W, H);
  out.beginPath(); out.arc(R, R, R - 2, 0, Math.PI * 2); out.clip();
  out.filter = `blur(${blur.toFixed(1)}px) brightness(${(0.35 + light * 0.85).toFixed(2)})`;
  out.drawImage(off, 0, 0);
  out.filter = 'none'; out.restore();
  drawOverlay(out, W, H, R, graticule);
}
function drawOverlay(ctx, W, H, R, graticule) {
  // eyepiece graticule: 100 divisions across 80 % of the field-of-view diameter (fixed in the eyepiece)
  if (graticule) {
    ctx.save(); ctx.strokeStyle = 'rgba(10,20,30,0.9)'; ctx.fillStyle = 'rgba(10,20,30,0.9)'; ctx.lineWidth = 1;
    const len = W * 0.8, x0 = (W - len) / 2, y0 = H * 0.5 + 6;
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(x0 - 8, y0 - 15, len + 16, 32); ctx.fillStyle = 'rgba(10,20,30,0.9)';
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + len, y0); ctx.stroke();
    for (let i = 0; i <= 100; i++) { const x = x0 + i / 100 * len, t = i % 10 === 0 ? 12 : i % 5 === 0 ? 8 : 5; ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y0 - t); ctx.stroke(); if (i % 10 === 0) ctx.fillText(String(i), x - 5, y0 + 13); }
    ctx.restore();
  }
  ctx.beginPath(); ctx.arc(R, R, R - 2, 0, Math.PI * 2); ctx.strokeStyle = '#0b1118'; ctx.lineWidth = 4; ctx.stroke();
}
// µm per graticule division: the 100-division scale spans 80 % of the field of view diameter
export const umPerDiv = (obj) => OBJECTIVES.find(o => o.id === obj).fov * 0.8 / 100;

function invMicro(app) {
  const store = app.store, inv = store.inv('micro');
  let spec = inv.spec || 'onion', seed = inv.seed || Math.floor(Math.random() * 1e6);
  const st = { obj: 4, focus: 2.4, light: 0.6, graticule: false, offset: { x: 0, y: 0 }, prepared: !!inv.prepared, coarseWarned: false };
  let cells = makeSlide(spec, seed);
  // ---- step 1: prepare the slide
  const prepSteps = {
    onion: ['Peel a thin layer of epidermis from the inside of an onion layer with forceps', 'Place a drop of water on a clean slide and lay the epidermis flat on it', 'Add a drop of iodine solution to stain the cells', 'Lower a coverslip at an angle with a mounted needle to avoid trapping air bubbles', 'Blot away excess liquid with a paper towel'],
    cheek: ['Gently scrape the inside of your cheek with a clean cotton bud (in a real lab, follow your school’s safety rules)', 'Smear the cotton bud onto the centre of a clean slide', 'Add a drop of methylene blue stain', 'Lower a coverslip at an angle with a mounted needle to avoid air bubbles', 'Dispose of the cotton bud in disinfectant'],
    elodea: ['Remove one small leaf from the pondweed with forceps', 'Place it flat in a drop of water on a clean slide', 'Lower a coverslip at an angle with a mounted needle to avoid air bubbles', 'Blot away excess water'],
    root: ['Cut the tip (≈ 5 mm) from a growing onion root', 'Soften it in warm dilute acid (done by the technician here)', 'Stain it with a DNA stain', 'Place it on a slide, add a coverslip and gently squash it flat (squash technique)']
  };
  const specSel = h('select', { 'aria-label': 'Specimen' }, ...Object.entries(SPECIMENS).map(([k, s]) => h('option', { value: k }, s.name))); specSel.value = spec;
  const prepWrap = h('div', {});
  const drawPrep = () => {
    prepWrap.innerHTML = '';
    const q = { id: 'micro_prep_' + spec, type: 'order', ao: 'AO1', marks: 2, prompt: `Put the steps in order to prepare a slide of ${SPECIMENS[spec].name.toLowerCase()}.`, items: prepSteps[spec], fb: 'Slide prepared. Now view it under the microscope.' };
    prepWrap.append(renderQuestion(q, store, { compact: true, onDone: () => { st.prepared = true; store.setInv('micro', { prepared: true }); scopeWrap.hidden = false; render(); } }));
  };
  specSel.addEventListener('change', () => { spec = specSel.value; seed = Math.floor(Math.random() * 1e6); cells = makeSlide(spec, seed); store.setInv('micro', { spec, seed }); st.offset = { x: 0, y: 0 }; st.focus = 2.4; st.obj = 4; drawPrep(); render(); syncObj(); });

  // ---- step 2: the virtual microscope
  const cv = h('canvas', { width: 420, height: 420, class: 'scope-view', role: 'img', 'aria-label': 'Simulated view down the microscope' });
  const viewLbl = h('div', { class: 'small view-lbl', role: 'status', 'aria-live': 'polite' });
  const objSeg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Objective lens' });
  const syncObj = () => objSeg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.o) === st.obj)));
  OBJECTIVES.forEach(o => objSeg.append(h('button', { 'data-o': o.id, onclick: () => {
    if (o.id > st.obj && Math.abs(st.focus) > 0.6) toast('Focus at lower power first: the higher-power objective has a very small depth of field.', 'warn', 4000);
    // parfocal lenses: changing objective keeps the image nearly in focus, but fine focus is needed
    st.focus = Math.sign(st.focus || 1) * Math.min(2.5, Math.abs(st.focus) + (o.id !== st.obj ? 0.45 : 0)); st.obj = o.id; syncObj(); render();
  } }, `×${o.id} objective`)));
  const coarse = h('input', { type: 'range', min: -3, max: 3, step: 0.25, value: 0, 'aria-label': 'Coarse focus' });
  const fine = h('input', { type: 'range', min: -1, max: 1, step: 0.02, value: 0, 'aria-label': 'Fine focus' });
  let cPrev = 0, fPrev = 0;
  coarse.addEventListener('input', () => {
    const v = Number(coarse.value);
    if (st.obj === 40 && !st.coarseWarned) { st.coarseWarned = true; toast('Careful! Do not use the coarse focus with the high-power objective – you could crash the lens into the slide. Use the fine focus.', 'warn', 6000); }
    st.focus += (v - cPrev) * 1.2; cPrev = v; render();
  });
  fine.addEventListener('input', () => { const v = Number(fine.value); st.focus += (v - fPrev) * 0.5; fPrev = v; render(); });
  const light = h('input', { type: 'range', min: 0.1, max: 1, step: 0.05, value: st.light, 'aria-label': 'Light intensity (diaphragm)' });
  light.addEventListener('input', () => { st.light = Number(light.value); render(); });
  const gr = h('input', { type: 'checkbox' }); gr.addEventListener('change', () => { st.graticule = gr.checked; render(); });
  const move = (dx, dy) => { const f = OBJECTIVES.find(o => o.id === st.obj).fov * 0.12; st.offset.x = Math.max(-2000, Math.min(2000, st.offset.x + dx * f)); st.offset.y = Math.max(-2000, Math.min(2000, st.offset.y + dy * f)); render(); };
  cv.tabIndex = 0;
  cv.addEventListener('keydown', (e) => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (k) { e.preventDefault(); move(...k); } });
  let drag = null; cv.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; }); window.addEventListener('pointerup', () => { drag = null; });
  cv.addEventListener('pointermove', e => { if (!drag) return; const f = OBJECTIVES.find(o => o.id === st.obj).fov / cv.clientWidth; st.offset.x -= (e.clientX - drag[0]) * f; st.offset.y -= (e.clientY - drag[1]) * f; drag = [e.clientX, e.clientY]; render(); });
  const render = () => {
    drawView(cv, { spec, cells, obj: st.obj, focus: st.focus, light: st.light, graticule: st.graticule, offset: st.offset });
    const tot = st.obj * EYEPIECE, inFocus = Math.abs(st.focus) < 0.15;
    viewLbl.textContent = `Total magnification ×${tot} (×${EYEPIECE} eyepiece × ×${st.obj} objective). Field of view ≈ ${fmtUm(OBJECTIVES.find(o => o.id === st.obj).fov)} across. ${inFocus ? 'In focus.' : Math.abs(st.focus) < 0.6 ? 'Nearly in focus – use the fine focus.' : 'Out of focus.'}${st.graticule ? ` Graticule: 1 division = ${umPerDiv(st.obj)} µm at this magnification.` : ''}`;
    if (inFocus && st.obj === 40 && !inv.focused40) { store.setInv('micro', { focused40: true }); toast('Sharp image at ×400. Now measure a cell with the eyepiece graticule.', 'info', 4500); }
  };
  const scopeWrap = h('div', { hidden: !st.prepared },
    h('div', { class: 'scope-grid' },
      h('div', {}, cv, h('p', { class: 'sim-tag' }, 'SIMULATED microscope image – generated by the program, not a real micrograph. Drag or use the arrow keys to move the slide.')),
      h('div', { class: 'scope-ctrls' },
        h('label', { class: 'small' }, 'Objective lens'), objSeg,
        h('label', { class: 'small' }, 'Coarse focus', coarse), h('label', { class: 'small' }, 'Fine focus', fine),
        h('label', { class: 'small' }, 'Light (diaphragm)', light),
        h('label', { class: 'chk small' }, gr, 'Show eyepiece graticule'),
        viewLbl)));

  // ---- step 3: measure + calculate
  const target = () => { const c = cells.slice().sort((a, b) => Math.hypot(a.x - st.offset.x, a.y - st.offset.y) - Math.hypot(b.x - st.offset.x, b.y - st.offset.y))[0]; return c; };
  const measIn = h('input', { type: 'text', class: 'text-in', inputmode: 'decimal', 'aria-label': 'Length of the central cell in graticule divisions' });
  const measOut = h('p', { class: 'feedback', role: 'status', 'aria-live': 'polite' });
  const measBtn = h('button', { class: 'btn primary', onclick: () => {
    if (!st.graticule) { measOut.className = 'feedback'; measOut.textContent = 'Turn on the eyepiece graticule first.'; return; }
    if (Math.abs(st.focus) > 0.3) { measOut.className = 'feedback'; measOut.textContent = 'Focus the image first.'; return; }
    const v = parseNumber(measIn.value), c = target(), trueDiv = c.l / umPerDiv(st.obj);
    if (v == null) { measOut.textContent = 'Type the number of divisions.'; return; }
    const ok = Math.abs(v - trueDiv) <= Math.max(1.5, trueDiv * 0.15);
    measOut.className = 'feedback ' + (ok ? 'good' : 'bad');
    const real = round(v * umPerDiv(st.obj), 1);
    measOut.textContent = ok ? `✔ Good reading. Real length = ${v} divisions × ${umPerDiv(st.obj)} µm per division = ${real} µm.` : `✘ Check again: line the cell up along the graticule (move the slide) and count divisions from one end wall to the other. (Measuring the cell nearest the centre of view.)`;
    if (ok) store.setInv('micro', { measured: { spec, obj: st.obj, divs: v, um: real } });
  } }, 'Check my reading');

  // drawing canvas
  const dcv = h('canvas', { width: 520, height: 320, class: 'draw-cv', 'aria-label': 'Drawing area: draw with the mouse, pen or finger' });
  const dctx = dcv.getContext('2d'); dctx.fillStyle = '#fff'; dctx.fillRect(0, 0, 520, 320);
  if (store.data.drawings.micro) { const im = new Image(); im.onload = () => dctx.drawImage(im, 0, 0); im.src = store.data.drawings.micro; }
  let drawing = false, mode = 'pen';
  const pos = (e) => { const r = dcv.getBoundingClientRect(); return [(e.clientX - r.left) * 520 / r.width, (e.clientY - r.top) * 320 / r.height]; };
  dcv.addEventListener('pointerdown', e => {
    const [x, y] = pos(e);
    if (mode === 'label') { const txt = prompt('Label text (e.g. cell wall, nucleus):'); if (txt) { dctx.fillStyle = '#111'; dctx.font = '14px Arial'; dctx.fillText(txt, x + 4, y + 4); dctx.beginPath(); dctx.arc(x, y, 2, 0, 7); dctx.fill(); saveDraw(); } return; }
    drawing = true; dctx.beginPath(); dctx.moveTo(x, y); dcv.setPointerCapture?.(e.pointerId);
  });
  dcv.addEventListener('pointermove', e => { if (!drawing) return; const [x, y] = pos(e); dctx.lineTo(x, y); dctx.strokeStyle = mode === 'erase' ? '#fff' : '#111'; dctx.lineWidth = mode === 'erase' ? 14 : 1.6; dctx.lineCap = 'round'; dctx.stroke(); });
  dcv.addEventListener('pointerup', () => { if (drawing) { drawing = false; saveDraw(); } });
  const saveDraw = () => { store.data.drawings.micro = dcv.toDataURL('image/png'); store.save(); };
  const toolSeg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Drawing tool' }, ...[['pen', 'Pencil'], ['label', 'Add label'], ['erase', 'Rubber']].map(([m, l]) => h('button', { 'aria-pressed': String(m === mode), onclick: (e) => { mode = m; toolSeg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); } }, l)));
  const drawTips = h('ul', { class: 'small' }, h('li', {}, 'Use a sharp pencil and single, clear lines – no shading or sketchy lines.'), h('li', {}, 'Draw what you see, not what you expect from a textbook.'), h('li', {}, 'Draw a few cells large, filling most of the space; keep proportions correct.'), h('li', {}, 'Add labels with ruled label lines that do not cross, a title and the magnification.'));

  const measured = () => store.inv('micro').measured;
  const calcWrap = h('div', {});
  const drawCalc = () => {
    calcWrap.innerHTML = '';
    const m = measured();
    if (!m) { calcWrap.append(h('p', { class: 'small muted' }, 'Measure a cell first to unlock the calculations.')); return; }
    calcWrap.append(
      renderQuestion({ id: 'micro_calc_real', type: 'calc', ao: 'AO2', marks: 1, prompt: `You measured ${m.divs} divisions at ×${m.obj * 10}. Each division is ${umPerDiv(m.obj)} µm. What is the real length of the cell in mm?`, answer: m.um / 1000, unit: 'mm', tol: 0.03,
        solution: [`${m.divs} × ${umPerDiv(m.obj)} µm = ${m.um} µm`, `${m.um} µm ÷ 1000 = ${round(m.um / 1000, 4)} mm`], alts: [{ value: m.um, wrong: true, note: 'That is in µm – convert to mm by dividing by 1000.' }] }, store, { compact: true }),
      h('p', { class: 'small' }, 'Now measure the length of the same cell on YOUR drawing with a ruler (on screen, the drawing area is about 14 cm wide on a typical laptop – or print it). Enter it below.'),
      (() => {
        const din = h('input', { type: 'text', class: 'text-in', inputmode: 'decimal', 'aria-label': 'Length of the cell in your drawing, in mm', placeholder: 'mm' });
        din.value = store.inv('micro').drawMm || '';
        const out = h('p', { class: 'feedback', role: 'status', 'aria-live': 'polite' });
        const b = h('button', { class: 'btn', onclick: () => { const v = parseNumber(din.value); if (!v) { out.textContent = 'Enter a length in mm.'; return; } store.setInv('micro', { drawMm: v }); const mag = v / (m.um / 1000); out.className = 'feedback good'; out.textContent = `Magnification of your drawing = image size ÷ real size = ${v} mm ÷ ${round(m.um / 1000, 4)} mm = ×${Math.round(mag)}. Write “×${Math.round(mag)}” next to your drawing’s title.`; } }, 'Calculate my drawing’s magnification');
        return h('div', { class: 'row' }, din, b, out);
      })());
  };

  const evalQ = { id: 'micro_eval', type: 'short', ao: 'AO3', marks: 3, cmd: 'Explain', prompt: 'Explain why an electron micrograph of the same cells would show ribosomes and the inside of mitochondria, but your light microscope image does not. (3 marks)',
    points: ['The electron microscope has a much higher resolution (≈ 0.2 nm vs ≈ 200 nm)', 'Ribosomes (≈ 25 nm) and the internal membranes of mitochondria are smaller than the resolution limit of a light microscope', 'So they cannot be distinguished / seen as separate structures with light; the electron microscope also gives higher magnification'] };

  const body = h('div', { class: 'inv' },
    h('p', { class: 'muted small' }, 'Required practical 4.1.1.5: use a light microscope to observe, draw and label a selection of plant and animal cells, and include a magnification scale. ', h('strong', {}, 'Everything here is simulated.')),
    predictionBox(app, 'micro', 'Predict which structures you will be able to see with a light microscope at ×400, and which you will not.'),
    step(1, 'Choose and prepare a specimen', h('label', { class: 'small' }, 'Specimen: ', specSel), prepWrap),
    step(2, 'Focus the microscope: low power first', h('p', { class: 'small' }, 'Start with the ×4 objective and the stage lowered. Use the coarse focus to find the cells, then the fine focus. Move the cells you want to the centre, then change to a higher-power objective and use only the fine focus.'), scopeWrap),
    step(3, 'Measure a cell with the eyepiece graticule', h('p', { class: 'small' }, 'Switch on the graticule. Move the slide so the cell nearest the centre lies along the scale. Count the divisions it covers.'), h('div', { class: 'row' }, measIn, measBtn), measOut),
    step(4, 'Make a scientific drawing', drawTips, toolSeg, dcv, h('div', { class: 'row' }, h('button', { class: 'btn small', onclick: () => { dctx.fillStyle = '#fff'; dctx.fillRect(0, 0, 520, 320); saveDraw(); } }, 'Clear drawing'))),
    step(5, 'Calculate real size and magnification', h('p', { class: 'small' }, h('strong', {}, 'magnification = size of image ÷ size of real object')), calcWrap),
    step(6, 'Evaluate', renderQuestion(evalQ, store, {}), renderQuestion({ id: 'micro_res', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'Why should you not use the coarse focus with the ×40 objective?', options: [{ t: 'The objective is very close to the slide, so it could crash into it and break it', ok: true, fb: 'Correct.' }, { t: 'The coarse focus does not work at high power', ok: false, fb: 'It works, but is too coarse and risky.' }, { t: 'It changes the magnification', ok: false, fb: 'No.' }] }, store, {})),
    h('div', { class: 'row' }, completeBtn(app, 'micro', () => {
      const i = store.inv('micro');
      if (!i.prepared) return 'Prepare a slide first (step 1).';
      if (!i.focused40) return 'Focus a sharp image at ×400 (step 2).';
      if (!i.measured) return 'Measure a cell with the graticule (step 3).';
      if (!store.data.drawings.micro) return 'Make a labelled drawing (step 4).';
      if (!store.answer('micro_calc_real')?.done) return 'Complete the real-size calculation (step 5).';
      return true;
    })));
  body.querySelector('.inv-step:nth-of-type(3)')?.addEventListener('focusin', drawCalc);
  drawPrep(); render(); syncObj(); drawCalc();
  measBtn.addEventListener('click', () => setTimeout(drawCalc, 10));
  openModal({ title: 'Investigation A: Microscopy (required practical)', wide: true, content: body });
}
const fmtUm = (um) => um >= 1000 ? `${um / 1000} mm` : `${um} µm`;

// =====================================================================================================
// B. OSMOSIS IN POTATO (required practical)
// =====================================================================================================
const CONCS = [0, 0.2, 0.4, 0.6, 0.8, 1.0];
/** model: % change in mass falls with concentration and crosses 0 at the cell sap concentration (≈ 0.25–0.35 mol/dm³) */
export function osmoModel(c, cs) { return 22 * (cs - c) / (cs + 0.55 * c); }
export function makeOsmoData(seed) {
  const r = mulberry(seed), cs = round(0.25 + r() * 0.1, 3), rows = [];
  const anom = { c: CONCS[1 + Math.floor(r() * 4)], k: Math.floor(r() * 3) };
  CONCS.forEach(c => {
    const reps = [0, 1, 2].map(k => {
      const m0 = round(2 + r() * 1.2, 2);
      let pct = osmoModel(c, cs) + gauss(r) * 1.3;
      if (c === anom.c && k === anom.k) pct += (r() > 0.5 ? 1 : -1) * (7 + r() * 4); // e.g. a cylinder that was not blotted or was damaged
      const m1 = round(m0 * (1 + pct / 100), 2);
      return { m0, m1 };
    });
    rows.push({ c, reps });
  });
  return { cs, rows, anom };
}
const pctChange = (m0, m1) => (m1 - m0) / m0 * 100;
/** where the line through the means crosses 0 (linear interpolation between neighbouring points) */
export function zeroCross(pts) {
  const s = pts.slice().sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < s.length - 1; i++) { const [x0, y0] = s[i], [x1, y1] = s[i + 1]; if (y0 >= 0 && y1 <= 0 || y0 <= 0 && y1 >= 0) return y0 === y1 ? x0 : x0 + (0 - y0) * (x1 - x0) / (y1 - y0); }
  return null;
}

function invOsmo(app) {
  const store = app.store; let inv = store.inv('osmo');
  if (!inv.seed) store.setInv('osmo', { seed: Math.floor(Math.random() * 1e6) }), inv = store.inv('osmo');
  let data = makeOsmoData(inv.seed);
  const method = { id: 'osmo_method', type: 'order', ao: 'AO1', marks: 3, prompt: 'Put the method in order.', items: [
    'Use a cork borer to cut potato cylinders of the same diameter, and trim them to the same length', 'Blot each cylinder dry and measure its starting mass on a balance',
    'Place each cylinder in a labelled tube with the same volume of sugar solution', 'Leave all tubes at the same temperature for the same time (e.g. overnight)', 'Remove the cylinders, blot them dry gently and reweigh them'] };
  const vars = { id: 'osmo_vars', type: 'match', ao: 'AO1', marks: 3, prompt: 'Identify the variables.', pairs: [{ left: 'Independent variable', answer: 'Concentration of sugar solution' }, { left: 'Dependent variable', answer: 'Percentage change in mass' }, { left: 'Control variable', answer: 'Volume of solution, time, temperature, cylinder size' }],
    choices: ['Concentration of sugar solution', 'Percentage change in mass', 'Volume of solution, time, temperature, cylinder size', 'The colour of the potato'] };
  const tableWrap = h('div', { class: 'tbl-wrap' }), graphWrap = h('div', {}), analysisWrap = h('div', {});
  const marked = () => store.inv('osmo').anomalies || {};
  const means = () => data.rows.map(row => { const ps = row.reps.map((r, k) => ({ p: pctChange(r.m0, r.m1), k })).filter(x => !marked()[`${row.c}:${x.k}`]); return [row.c, ps.length ? ps.reduce((a, x) => a + x.p, 0) / ps.length : null]; });
  const drawTable = () => {
    const t = h('table', { class: 'data' }, h('caption', {}, 'Simulated results: mass of potato cylinders before and after 24 hours. Tick any result you think is anomalous to leave it out of the mean.'),
      h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Concentration / mol/dm³'), ...[1, 2, 3].map(k => h('th', { scope: 'col' }, `Repeat ${k}: start → end mass / g`)), ...[1, 2, 3].map(k => h('th', { scope: 'col' }, `% change ${k}`)), h('th', { scope: 'col' }, 'Mean % change'))));
    const tb = h('tbody', {}); const mm = means();
    data.rows.forEach((row, i) => {
      tb.append(h('tr', {}, h('th', { scope: 'row' }, row.c.toFixed(1)),
        ...row.reps.map(r => h('td', {}, `${r.m0.toFixed(2)} → ${r.m1.toFixed(2)}`)),
        ...row.reps.map((r, k) => { const key = `${row.c}:${k}`; const cb = h('input', { type: 'checkbox', 'aria-label': `Mark repeat ${k + 1} at ${row.c} mol/dm³ as anomalous` }); cb.checked = !!marked()[key];
          cb.addEventListener('change', () => { const a = { ...marked() }; if (cb.checked) a[key] = true; else delete a[key]; store.setInv('osmo', { anomalies: a }); drawTable(); drawGraph(); });
          return h('td', { class: marked()[key] ? 'anom' : '' }, (i === 2 && k === 0 && !store.answer('osmo_pct')?.done) ? '?' : round(pctChange(r.m0, r.m1), 1).toFixed(1), ' ', cb); }),
        h('td', {}, (i === 2 && !store.answer('osmo_pct')?.done) ? '?' : mm[i][1] == null ? '–' : round(mm[i][1], 1).toFixed(1))));
    });
    t.append(tb); tableWrap.innerHTML = ''; tableWrap.append(t);
  };
  const drawGraph = () => {
    const mm = means().filter(p => p[1] != null);
    graphWrap.innerHTML = chart({ xMin: 0, xMax: 1, yMin: -30, yMax: 30, xLabel: 'Sugar concentration (mol/dm³)', yLabel: '% change in mass', xTicks: CONCS, yTicks: [-30, -20, -10, 0, 10, 20, 30], zeroLine: true,
      series: [{ name: 'Mean', pts: mm, line: true }, { name: 'Individual results', pts: data.rows.flatMap(row => row.reps.map((r, k) => [row.c, pctChange(r.m0, r.m1), marked()[`${row.c}:${k}`]])).filter(p => p[2]).map(p => [p[0], p[1]]), cross: true, cls: 'anom' }] });
  };
  const r3 = data.rows[2].reps[0];
  const pctQ = { id: 'osmo_pct', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', prompt: `Calculate the % change in mass for repeat 1 at 0.4 mol/dm³ (${r3.m0.toFixed(2)} g → ${r3.m1.toFixed(2)} g). Include the sign.`, answer: pctChange(r3.m0, r3.m1), abs: 0.15, unit: '%',
    solution: [`change in mass = ${r3.m1.toFixed(2)} − ${r3.m0.toFixed(2)} = ${(r3.m1 - r3.m0).toFixed(2)} g`, `% change = change ÷ starting mass × 100 = ${round(pctChange(r3.m0, r3.m1), 1)} %`] };
  const drawAnalysis = () => {
    analysisWrap.innerHTML = '';
    const z = zeroCross(means().filter(p => p[1] != null));
    analysisWrap.append(
      renderQuestion({ id: 'osmo_anom', type: 'mcq', ao: 'AO3', marks: 1, prompt: 'Which result is most likely to be anomalous?', options: [
        { t: `Repeat ${data.anom.k + 1} at ${data.anom.c.toFixed(1)} mol/dm³`, ok: true, fb: 'Correct – it is far from the other repeats. Leave it out of the mean (tick it in the table).' },
        ...data.rows.filter(r => r.c !== data.anom.c).slice(0, 2).map(r => ({ t: `Repeat ${((data.anom.k + 1) % 3) + 1} at ${r.c.toFixed(1)} mol/dm³`, ok: false, fb: 'This result is close to the other repeats.' }))] }, store, { compact: true }),
      z != null ? renderQuestion({ id: 'osmo_zero_' + inv.seed, type: 'calc', ao: 'AO3', marks: 2, prompt: 'Use your graph: estimate the concentration of sugar solution that causes no change in mass (where the line crosses 0 %). Give it to 2 decimal places.', answer: z, abs: 0.04, unit: 'mol/dm³',
        solution: [`Read across where the mean line crosses 0 % on the y-axis: ≈ ${round(z, 2)} mol/dm³.`, 'At this concentration there is no net movement of water: the solution has the same concentration as the potato cell sap.'] }, store, { compact: true }) : h('p', { class: 'small' }, 'Plot your means to estimate the crossing point.'),
      renderQuestion({ id: 'osmo_explain', type: 'short', ao: 'AO2', marks: 3, cmd: 'Explain', prompt: 'Explain why the potato cylinders in 0.0 mol/dm³ gained mass and those in 1.0 mol/dm³ lost mass. (3 marks)', points: ['In 0.0 (water) the solution outside is more dilute than the cell sap, so water moves into the cells by osmosis', 'In 1.0 the solution outside is more concentrated than the cell sap, so water moves out of the cells by osmosis', 'Through a partially permeable membrane / cell membrane'] }, store, {}),
      renderQuestion({ id: 'osmo_improve', type: 'short', ao: 'AO3', marks: 2, cmd: 'Suggest', prompt: 'Suggest two ways to improve the investigation to find the concentration of no change more precisely. (2 marks)', points: ['Use more concentrations between 0.2 and 0.4 mol/dm³ (smaller intervals near the crossing point)', 'Do more repeats and calculate a mean', 'Use a more precise balance / blot consistently / control temperature with a water bath'] }, store, {}));
  };
  const body = h('div', { class: 'inv' },
    h('p', { class: 'muted small' }, 'Required practical 4.1.3.2: investigate the effect of a range of concentrations of sugar solution on the mass of plant tissue. The results are simulated by a model with realistic random variation and one anomaly; ', h('button', { class: 'linklike', onclick: () => { store.setInv('osmo', { seed: Math.floor(Math.random() * 1e6), anomalies: {} }); m.close(); invOsmo(app); } }, 'generate a new data set'), '.'),
    predictionBox(app, 'osmo', 'Predict how the change in mass of the potato will depend on the sugar concentration. Explain your prediction using the word osmosis.'),
    step(1, 'Method and variables', renderQuestion(method, store, { compact: true }), renderQuestion(vars, store, { compact: true }),
      h('p', { class: 'small' }, h('strong', {}, 'Why % change in mass? '), 'Cylinders do not start with exactly the same mass, so percentage change lets you compare them fairly. ', h('strong', {}, 'Why blot? '), 'Solution on the surface would add mass that is not water taken in by the cells.')),
    step(2, 'Results', tableWrap, renderQuestion(pctQ, store, { compact: true, onDone: () => drawTable() })),
    step(3, 'Graph', h('p', { class: 'small' }, 'The graph plots your mean % change in mass (squares). Results you mark as anomalous are shown as crosses and are left out of the mean.'), graphWrap),
    step(4, 'Analyse and evaluate', analysisWrap),
    h('div', { class: 'row' }, completeBtn(app, 'osmo', () => {
      if (!store.answer('osmo_method')?.done) return 'Order the method (step 1).';
      if (!store.answer('osmo_pct')?.done) return 'Calculate the % change (step 2).';
      if (!Object.keys(marked()).length) return 'Identify and exclude the anomalous result in the table (step 2).';
      if (!Object.keys(store.data.answers).some(k => k.startsWith('osmo_zero_') && store.data.answers[k].done)) return 'Estimate the concentration of no change from the graph (step 4).';
      return true;
    }, 'Remember: the line crosses 0 % where the solution matches the cell sap.')));
  const m = openModal({ title: 'Investigation B: Osmosis in potato (required practical)', wide: true, content: body });
  drawTable(); drawGraph(); drawAnalysis();
}

// =====================================================================================================
// C. ANTIMICROBIAL SUBSTANCES (required practical) – entirely virtual, fictional harmless strain
// =====================================================================================================
const DISCS = [
  { id: 'A', name: 'Antibiotic A', d: 18 }, { id: 'B', name: 'Antibiotic B', d: 12 }, { id: 'C', name: 'Antiseptic C', d: 24 }, { id: 'W', name: 'Control: sterile water', d: 6 }
];
function plateSVG(seed) {
  const r = mulberry(seed), pos = [[-22, -18], [22, -18], [-22, 20], [22, 20]];
  const zones = DISCS.map((dsc, i) => ({ ...dsc, x: pos[i][0], y: pos[i][1], dd: dsc.d + (dsc.id === 'W' ? 0 : round(gauss(r) * 0.6, 0)) }));
  // 1 unit = 1 mm. A continuous cloudy "lawn" of bacteria over clear agar, with clear zones where growth was inhibited.
  let s = `<svg viewBox="-60 -60 120 135" class="plate" role="img" aria-label="Simulated agar plate with four discs and clear zones, and a millimetre ruler. Use the ruler to measure each zone diameter.">`;
  s += `<defs><filter id="lawnTex"><feTurbulence type="fractalNoise" baseFrequency="0.35" numOctaves="2" seed="${Math.floor(r() * 99)}"/><feColorMatrix values="0 0 0 0 0.62  0 0 0 0 0.52  0 0 0 0 0.25  0 0 0 0.55 0"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs>`;
  s += `<circle r="50" fill="#d9d4c4" stroke="#9aa" stroke-width="1"/><circle r="47.5" fill="#f1ead0"/>`;
  s += `<circle r="46" fill="#d6bf72"/><circle r="46" fill="#000" filter="url(#lawnTex)"/>`;
  zones.forEach(z => {
    const R = z.dd / 2, pts = Array.from({ length: 28 }, (_, k) => { const a = k / 28 * 6.283, rr = R * (1 + (r() - 0.5) * 0.05); return `${(z.x + Math.cos(a) * rr).toFixed(2)},${(z.y + Math.sin(a) * rr).toFixed(2)}`; });
    s += `<polygon points="${pts.join(' ')}" fill="#f3edd6" stroke="#cdb87a" stroke-width=".35"/>`;
  });
  zones.forEach(z => { s += `<circle cx="${z.x}" cy="${z.y}" r="3" fill="#fff" stroke="#888" stroke-width=".4"/><text x="${z.x}" y="${z.y + 1.1}" font-size="3" text-anchor="middle">${z.id}</text>`; });
  // ruler under the plate (mm)
  s += `<g transform="translate(-50 58)"><rect width="100" height="10" fill="#f8f8f0" stroke="#555" stroke-width=".3"/>`;
  for (let i = 0; i <= 100; i++) s += `<line x1="${i}" y1="0" x2="${i}" y2="${i % 10 === 0 ? 4 : i % 5 === 0 ? 3 : 1.8}" stroke="#333" stroke-width=".25"/>${i % 10 === 0 ? `<text x="${i}" y="8.4" font-size="2.6" text-anchor="middle">${i / 10}</text>` : ''}`;
  s += `<text x="101" y="8.4" font-size="2.6">cm</text></g>`;
  return { svg: s + '</svg>', zones };
}

function invMicrobio(app) {
  const store = app.store; let inv = store.inv('microbio');
  if (!inv.seed) { store.setInv('microbio', { seed: Math.floor(Math.random() * 1e6) }); inv = store.inv('microbio'); }
  const { svg, zones } = plateSVG(inv.seed);
  const aseptic = { id: 'mb_aseptic', type: 'order', ao: 'AO1', marks: 3, prompt: 'Put the aseptic technique steps in order for spreading the culture and adding discs.', items: [
    'Wipe the bench with disinfectant', 'Sterilise the spreader / loop by passing it through a Bunsen flame (or use a sterile disposable one)', 'Lift the lid of the agar plate slightly and spread the culture evenly over the agar',
    'Use sterile forceps to place the paper discs soaked in each substance onto the agar', 'Secure the lid with a few strips of tape (not sealed all the way round) and label the base', 'Incubate upside down at 25 °C for 48 hours'] };
  const why = { id: 'mb_why', type: 'match', ao: 'AO1', marks: 3, prompt: 'Match each precaution to its reason.', pairs: [
    { left: 'Flame the loop / use sterile equipment', answer: 'Kill microorganisms that could contaminate the culture' },
    { left: 'Tape the lid but do not seal it all round', answer: 'Lets oxygen in so harmful anaerobic bacteria do not grow' },
    { left: 'Incubate at 25 °C maximum in schools', answer: 'Reduces the chance of growing pathogens harmful to humans' }],
    choices: ['Kill microorganisms that could contaminate the culture', 'Lets oxygen in so harmful anaerobic bacteria do not grow', 'Reduces the chance of growing pathogens harmful to humans', 'Makes the bacteria grow faster'] };
  const zoom = h('div', { class: 'plate-wrap', html: svg });
  const rows = h('tbody', {});
  const res = inv.zones || {};
  zones.forEach(z => {
    const din = h('input', { type: 'text', class: 'text-in short', inputmode: 'decimal', 'aria-label': `Diameter of the clear zone around disc ${z.id} in mm`, value: res[z.id]?.d ?? '' });
    const area = h('td', {}, res[z.id]?.ok ? `${round(Math.PI * (res[z.id].d / 2) ** 2, 0)} mm²` : '–');
    const fb = h('td', { class: 'small' });
    din.addEventListener('change', () => {
      const v = parseNumber(din.value); if (v == null) return;
      const ok = Math.abs(v - z.dd) <= 1.5;
      const cur = { ...(store.inv('microbio').zones || {}) }; cur[z.id] = { d: v, ok }; store.setInv('microbio', { zones: cur });
      fb.textContent = ok ? '✔' : '✘ Measure across the widest part of the clear zone, through the centre of the disc (the ruler is in cm and mm).';
      area.textContent = ok ? `${round(Math.PI * (v / 2) ** 2, 0)} mm²` : '–';
    });
    rows.append(h('tr', {}, h('th', { scope: 'row' }, `${z.id}: ${z.name}`), h('td', {}, din), area, fb));
  });
  const table = h('table', { class: 'data' }, h('caption', {}, 'Your measurements (the area is calculated once your diameter is accurate to ± 1.5 mm).'),
    h('thead', {}, h('tr', {}, h('th', {}, 'Disc'), h('th', {}, 'Zone diameter / mm'), h('th', {}, 'Area = πr²'), h('th', {}, ''))), rows);
  const zC = zones.find(z => z.id === 'C').dd;
  const body = h('div', { class: 'inv' },
    h('p', { class: 'muted small' }, 'Required practical 4.1.1.6: investigate the effect of antiseptics or antibiotics on bacterial growth using agar plates and measuring zones of inhibition. ', h('strong', {}, 'This practical is entirely virtual. '), 'The plates show a fictional, harmless strain. Never culture bacteria outside a properly supervised school laboratory.'),
    predictionBox(app, 'microbio', 'Predict which disc will have the largest clear zone, and what you expect around the control disc.'),
    step(1, 'Aseptic technique', renderQuestion(aseptic, store, { compact: true }), renderQuestion(why, store, { compact: true })),
    step(2, 'Measure the zones of inhibition', h('p', { class: 'small' }, 'After incubation, bacteria have grown as an even, cloudy “lawn” except where a substance killed them or stopped their growth: the clear zones. Use the ruler to measure the diameter of each clear zone.'), zoom,
      h('p', { class: 'small note' }, h('strong', {}, 'Three different measurements – do not mix them up: '),
        '(1) the ', h('em', {}, 'disc diameter'), ' is the paper disc itself, 6 mm for every disc; ',
        '(2) the ', h('em', {}, 'zone of inhibition diameter'), ' is measured across the whole clear circle, through the centre of the disc, so it includes the disc (if there is no clear zone, as for the control, it equals the disc diameter, 6 mm); ',
        '(3) the ', h('em', {}, 'area'), ' = πr², where r is HALF the zone diameter. This is the area of the whole clear circle, including the ≈ 28 mm² under the disc. Because every disc is the same size, comparing these areas is fair. Some schools subtract the disc area to give the area of inhibited lawn only: say which method you used.'),
      table),
    step(3, 'Calculate and compare', renderQuestion({ id: 'mb_area_C', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', prompt: `The zone around disc C has a diameter of ${zC} mm. Calculate its area in mm² using πr² (to 3 significant figures).`, answer: Math.PI * (zC / 2) ** 2, tol: 0.01, unit: 'mm²',
      solution: [`r = ${zC} ÷ 2 = ${zC / 2} mm`, `area = π × ${zC / 2}² = ${round(Math.PI * (zC / 2) ** 2, 1)} mm²`], wrong: [{ value: Math.PI * zC ** 2, hint: 'You used the diameter – halve it to get the radius.' }] }, store, { compact: true }),
      renderQuestion({ id: 'mb_ctrl', type: 'mcq', ao: 'AO3', marks: 1, prompt: 'What is the purpose of the sterile water disc?', options: [{ t: 'It is a control: shows that the paper disc alone does not stop bacterial growth', ok: true, fb: 'Correct.' }, { t: 'It provides water for the bacteria', ok: false, fb: 'The agar already contains water.' }, { t: 'It kills the bacteria', ok: false, fb: 'There is no clear zone around it.' }] }, store, { compact: true }),
      renderQuestion({ id: 'mb_concl', type: 'short', ao: 'AO3', marks: 3, cmd: 'Evaluate', prompt: 'Which substance was most effective against this strain? Use your areas, and suggest one reason why the result might not apply to other bacteria or to treating an infection. (3 marks)',
        points: ['C (the antiseptic) had the largest clear zone/area, so it was most effective', 'Comparison using the calculated areas (e.g. C ≈ 450 mm² vs A ≈ 250 mm²)', 'Different bacteria differ in their sensitivity/resistance; antiseptics are not used inside the body; diffusion through agar is not the same as the body'] }, store, {})),
    h('div', { class: 'row' }, completeBtn(app, 'microbio', () => {
      const i = store.inv('microbio');
      if (!store.answer('mb_aseptic')?.done) return 'Order the aseptic technique steps (step 1).';
      if (DISCS.filter(d => i.zones?.[d.id]?.ok).length < 3) return 'Measure at least three zones accurately (step 2).';
      if (!store.answer('mb_area_C')?.done) return 'Complete the area calculation (step 3).';
      return true;
    })));
  openModal({ title: 'Investigation C: Antimicrobial substances (required practical)', wide: true, content: body });
}

// =====================================================================================================
// D. SURFACE AREA TO VOLUME RATIO – agar cubes and diffusion
// =====================================================================================================
const SIDES = [1, 2, 3];
const RATE = 0.05; // cm per minute that the acid front moves into pink indicator agar (model)
export const savStats = (s) => ({ sa: 6 * s * s, v: s ** 3, ratio: 6 / s });
/** fraction of the cube's volume reached by the diffusing acid after t minutes */
export const changedFrac = (s, t) => { const d = Math.min(s / 2, RATE * t), inner = s - 2 * d; return 1 - inner ** 3 / s ** 3; };
function invSAV(app) {
  const store = app.store; let t = 0;
  const cubes = h('div', { class: 'cubes' });
  const timeIn = h('input', { type: 'range', min: 0, max: 30, step: 1, value: 0, 'aria-label': 'Time in acid (minutes)' });
  const tLbl = h('span', { class: 'small', role: 'status', 'aria-live': 'polite' });
  const draw = () => {
    cubes.innerHTML = '';
    SIDES.forEach(s => {
      const px = s * 60, d = Math.min(s / 2, RATE * t) * 60, f = changedFrac(s, t);
      cubes.append(h('figure', { class: 'cube' },
        h('div', { class: 'cube-face', style: { width: px + 'px', height: px + 'px' } }, h('div', { class: 'cube-core', style: { inset: d + 'px' } })),
        h('figcaption', { class: 'small' }, `${s} cm cube: ${Math.round(f * 100)}% colourless`)));
    });
    tLbl.textContent = `Time: ${t} min. Cut-through views: pink = indicator still alkaline; pale = acid has diffused in.`;
  };
  timeIn.addEventListener('input', () => { t = Number(timeIn.value); draw(); });
  const qs = SIDES.map(s => renderQuestion({ id: `sav_r${s}`, type: 'calc', ao: 'AO2', marks: 1, cmd: 'Calculate', prompt: `Cube with ${s} cm sides: surface area = ${6 * s * s} cm², volume = ${s ** 3} cm³. Calculate the SA:V ratio (x in x : 1).`, answer: 6 / s, tol: 0.01, unit: ': 1', solution: [`${6 * s * s} ÷ ${s ** 3} = ${round(6 / s, 2)}, so ${round(6 / s, 2)} : 1`] }, store, { compact: true }));
  const pts = SIDES.map(s => [s, (() => { let tt = 0; while (changedFrac(s, tt) < 0.999 && tt < 60) tt += 0.5; return tt; })()]);
  const body = h('div', { class: 'inv' },
    h('p', { class: 'muted small' }, 'Spec 4.1.3.1: calculate and compare surface area to volume ratios, and explain why larger organisms need exchange surfaces. Model: cubes of pink indicator agar in acid (simulated; the acid diffuses in at a constant rate).'),
    predictionBox(app, 'sav', 'Predict which cube will become completely colourless first. Explain why.'),
    step(1, 'Watch diffusion into the cubes', h('label', { class: 'small' }, 'Time in acid ', timeIn), tLbl, cubes),
    step(2, 'Calculate SA:V', ...qs),
    step(3, 'Analyse', h('div', { html: chart({ xMin: 0, xMax: 3.5, yMin: 0, yMax: 35, xLabel: 'Cube side length (cm)', yLabel: 'Time to change completely (min)', xTicks: [0, 1, 2, 3], yTicks: [0, 10, 20, 30], series: [{ pts, line: true }] }) }),
      renderQuestion({ id: 'sav_concl', type: 'short', ao: 'AO3', marks: 3, cmd: 'Explain', prompt: 'Use the results to explain why a single-celled organism can rely on diffusion across its surface, but a large multicellular organism needs exchange surfaces and a transport system. (3 marks)',
        points: ['Small objects/organisms have a large SA:V ratio', 'So substances diffuse to the centre quickly / short diffusion distance', 'Large organisms have a small SA:V ratio and long distances, so diffusion across the surface is too slow; they need exchange surfaces (e.g. alveoli, villi) and transport systems'] }, store, {})),
    h('div', { class: 'row' }, completeBtn(app, 'sav', () => SIDES.every(s => store.answer(`sav_r${s}`)?.done) ? true : 'Calculate all three SA:V ratios (step 2).')));
  openModal({ title: 'Investigation D: Surface area to volume ratio', wide: true, content: body });
  draw();
}

// =====================================================================================================
// E. BACTERIAL POPULATION GROWTH (2ⁿ; Higher Tier calculation)
// =====================================================================================================
export const bacteriaAfter = (n0, mins, gen) => n0 * 2 ** Math.floor(mins / gen);
function invGrowth(app) {
  const store = app.store; let gen = 20, n0 = 1, hours = 6, logScale = false, limits = false;
  const out = h('div', {}), tbl = h('div', { class: 'tbl-wrap' });
  const genIn = h('input', { type: 'range', min: 15, max: 60, step: 5, value: gen, 'aria-label': 'Mean division time (minutes)' });
  const n0In = h('select', { 'aria-label': 'Starting number of bacteria' }, ...[1, 10, 100, 1000].map(n => h('option', { value: n }, n)));
  const logIn = h('input', { type: 'checkbox' }), limIn = h('input', { type: 'checkbox' });
  const genLbl = h('span', { class: 'small' });
  const capped = (n, mins) => { if (!limits) return n; const K = 1e9; return K / (1 + (K / n0 - 1) * Math.exp(-Math.log(2) / gen * mins)); };
  const draw = () => {
    genLbl.textContent = `${gen} min`;
    const pts = []; for (let m = 0; m <= hours * 60; m += gen) pts.push([m / 60, limits ? capped(0, m) : bacteriaAfter(n0, m, gen)]);
    const yMax = Math.max(...pts.map(p => p[1]));
    const lg = logScale;
    const ticks = lg ? Array.from({ length: Math.ceil(Math.log10(yMax)) + 1 }, (_, i) => 10 ** i).filter(v => v >= Math.max(1, n0)) : [0, yMax / 4, yMax / 2, 3 * yMax / 4, yMax].map(v => Number(v.toPrecision(2)));
    out.innerHTML = chart({ xMin: 0, xMax: hours, yMin: lg ? Math.max(1, n0) : 0, yMax: lg ? 10 ** Math.ceil(Math.log10(yMax)) : yMax, xLabel: 'Time (hours)', yLabel: lg ? 'Number of bacteria (log scale)' : 'Number of bacteria', xTicks: [0, 1, 2, 3, 4, 5, 6], yTicks: ticks, logY: lg, series: [{ pts, line: true }] });
    tbl.innerHTML = '';
    tbl.append(h('table', { class: 'data small' }, h('thead', {}, h('tr', {}, h('th', {}, 'Time / h'), h('th', {}, 'Divisions'), h('th', {}, 'Number of bacteria'), h('th', {}, 'Standard form'))),
      h('tbody', {}, [0, 1, 2, 3, 4, 5, 6].map(hh => { const m = hh * 60, n = limits ? capped(0, m) : bacteriaAfter(n0, m, gen); return h('tr', {}, h('td', {}, hh), h('td', {}, Math.floor(m / gen)), h('td', {}, Math.round(n).toLocaleString('en-GB')), h('td', {}, fmtSF(Math.round(n)))); }))));
  };
  genIn.addEventListener('input', () => { gen = Number(genIn.value); draw(); });
  n0In.addEventListener('change', () => { n0 = Number(n0In.value); draw(); });
  logIn.addEventListener('change', () => { logScale = logIn.checked; draw(); });
  limIn.addEventListener('change', () => { limits = limIn.checked; draw(); });
  const body = h('div', { class: 'inv' },
    h('p', { class: 'muted small' }, 'Spec 4.1.1.6: bacteria multiply by simple cell division (binary fission) as often as once every 20 minutes if they have enough nutrients and a suitable temperature. ', h('span', { class: 'tag ht' }, 'Higher Tier'), ' Calculate the number of bacteria using 2ⁿ, where n is the number of divisions, and express the answer in standard form. Model data – not real measurements.'),
    predictionBox(app, 'growth', 'Predict how many bacteria there will be after 2 hours if one bacterium divides every 20 minutes.'),
    step(1, 'Model the population', h('div', { class: 'row' }, h('label', { class: 'small' }, 'Mean division time ', genIn, genLbl), h('label', { class: 'small' }, 'Starting number ', n0In),
      h('label', { class: 'chk small' }, logIn, 'Logarithmic y-axis'), h('label', { class: 'chk small' }, limIn, 'Include limiting factors (beyond GCSE)')), out, tbl,
      h('p', { class: 'small muted' }, 'With limiting factors on, growth slows as nutrients run out and waste builds up (the population levels off). The 2ⁿ model only applies while conditions are ideal.')),
    step(2, 'Calculate (Higher Tier)',
      renderQuestion({ id: 'gr_q1', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', ht: true, prompt: 'One bacterium divides every 20 minutes. How many bacteria after 2 hours?', answer: 64, abs: 0, unit: 'bacteria', solution: ['2 h = 120 min; 120 ÷ 20 = 6 divisions', '2⁶ = 64'] }, store, { compact: true }),
      renderQuestion({ id: 'gr_q2', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', ht: true, prompt: 'A culture starts with 500 bacteria, which divide every 30 minutes. Calculate the number after 5 hours. Give your answer in standard form (e.g. 5.1 × 10^5).', answer: 512000, tol: 0.01, unit: 'bacteria', solution: ['5 h = 300 min; 300 ÷ 30 = 10 divisions', '500 × 2¹⁰ = 500 × 1024 = 512 000 = 5.12 × 10⁵'] }, store, { compact: true }),
      renderQuestion({ id: 'gr_q3', type: 'short', ao: 'AO3', marks: 2, cmd: 'Suggest', prompt: 'Suggest two reasons why a real bacterial population does not keep doubling for days. (2 marks)', points: ['Nutrients / food run out', 'Toxic waste products build up', 'Lack of space / oxygen; competition'] }, store, {})),
    h('div', { class: 'row' }, completeBtn(app, 'growth', () => (store.answer('gr_q1')?.done && store.answer('gr_q2')?.done) ? true : 'Complete both calculations (step 2).')));
  openModal({ title: 'Investigation E: Bacterial population growth', wide: true, content: body });
  draw();
}
