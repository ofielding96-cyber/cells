import { h, openModal, toast, autosave } from './dom.js';
import { renderQuestion, parseNumber } from './quiz.js';
import { INV_NAMES } from '../core/progress.js';
import { pathwayOf } from '../content/curriculum.js';

// Virtual investigations. All data are SIMULATED by simple models with realistic random variation –
// they are not real measurements. Microscope views are procedurally generated SIMULATED images,
// not micrographs (see docs/SCIENCE_NOTES.md for the image policy and how licensed micrographs could be added).

export const INV_INFO = {
  micro: { title: INV_NAMES.micro, short: 'Microscopy', spec: '4.1.1.2 (RP1), 4.1.1.5', rp: true },
  osmo: { title: INV_NAMES.osmo, short: 'Osmosis', spec: '4.1.3.2', rp: true },
  microbio: { title: INV_NAMES.microbio, short: 'Antimicrobials', spec: '4.1.1.6', rp: true, bio: true },
  sav: { title: INV_NAMES.sav, short: 'Surface area : volume', spec: '4.1.3.1' },
  growth: { title: INV_NAMES.growth, short: 'Population growth', spec: '4.1.1.6', bio: true },
  size: { title: INV_NAMES.size, short: 'Size and estimation', spec: '4.1.1.1, 4.1.1.2, 4.1.1.5' }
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
    h('strong', {}, x.title, app.store.inv(k).done ? ' ✓' : ''), h('span', { class: 'small' }, `Spec ${x.spec}${x.rp ? ' · Required practical' : ''}${x.bio ? ' · Biology only' : ''}`)));
  const m = openModal({ title: 'Investigations', content: h('div', {}, h('p', { class: 'muted small' }, 'All investigations are virtual and use simulated data with realistic variation. Microscope images are simulated, not real micrographs.'), h('div', { class: 'intro-modes col' }, items)) });
}

export function openInvestigation(app, id) {
  app.nav.exitLock();
  ({ micro: invMicro, osmo: invOsmo, microbio: invMicrobio, sav: invSAV, growth: invGrowth, size: invSize })[id](app);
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
  let drawing = false, mode = 'pen', anchor = null;
  const pos = (e) => { const r = dcv.getBoundingClientRect(); return [(e.clientX - r.left) * 520 / r.width, (e.clientY - r.top) * 320 / r.height]; };
  dcv.addEventListener('pointerdown', e => {
    const [x, y] = pos(e);
    if (mode === 'label') {
      // label lines are always straight (ruled): click the structure first, then where the label text goes
      if (!anchor) { anchor = [x, y]; labelHint.textContent = 'Now click where the label text should go (to the side of the drawing). A straight label line will be ruled for you.'; return; }
      const txt = prompt('Label text (e.g. cell wall, nucleus):');
      if (txt) { drawLabel(dctx, anchor, [x, y], txt); saveDraw(); }
      anchor = null; labelHint.textContent = labelHintText; return;
    }
    drawing = true; dctx.beginPath(); dctx.moveTo(x, y); dcv.setPointerCapture?.(e.pointerId);
  });
  dcv.addEventListener('pointermove', e => { if (!drawing) return; const [x, y] = pos(e); dctx.lineTo(x, y); dctx.strokeStyle = mode === 'erase' ? '#fff' : '#111'; dctx.lineWidth = mode === 'erase' ? 14 : 1.6; dctx.lineCap = 'round'; dctx.stroke(); });
  dcv.addEventListener('pointerup', () => { if (drawing) { drawing = false; saveDraw(); } });
  const saveDraw = () => { store.data.drawings.micro = dcv.toDataURL('image/png'); store.save(); };
  const labelHintText = 'Add label: click the structure, then click where the label goes. The label line is ruled straight and ends on the structure.';
  const labelHint = h('p', { class: 'small muted', role: 'status', 'aria-live': 'polite' }, labelHintText);
  const toolSeg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Drawing tool' }, ...[['pen', 'Pencil'], ['label', 'Add label'], ['erase', 'Rubber']].map(([m, l]) => h('button', { 'aria-pressed': String(m === mode), onclick: (e) => { mode = m; anchor = null; labelHint.textContent = labelHintText; toolSeg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); } }, l)));
  const drawTips = h('div', { class: 'callout small' }, h('strong', {}, 'Scientific drawing checklist (RP1)'), h('ul', {},
    h('li', {}, 'Clear, continuous outlines drawn with a sharp pencil – no sketchy or broken lines.'),
    h('li', {}, 'No shading or colouring.'),
    h('li', {}, 'Correct proportions: structures the right size relative to each other (e.g. the nucleus compared with the cell).'),
    h('li', {}, 'Draw what you see, not what you expect from a textbook; draw a few cells large.'),
    h('li', {}, 'Straight, ruled label lines that touch the structure, do not cross, and have no arrowheads; labels to the side.'),
    h('li', {}, 'A title, and the magnification of the drawing or a scale bar.')));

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
      })(),
      h('p', { class: 'small callout' }, h('strong', {}, 'Two different magnifications. '), `The microscope’s total magnification was ×${m.obj * 10} (eyepiece × objective). Your drawing has its own magnification = drawing size ÷ real size, which is usually different. Screens resize images: the same drawing is bigger on a projector than on a phone, so its magnification changes. That is why a scale bar (which grows and shrinks with the image) is often more useful than a stated magnification on screen.`));
  };

  const fixedQs = [
    { id: 'micro_calc_image', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', prompt: 'A cheek cell is 40 µm across. A pupil draws it at a magnification of ×250. How wide should the drawing be, in mm?', answer: 10, unit: 'mm',
      solution: ['image size = real size × magnification', '= 40 µm × 250 = 10 000 µm', '10 000 µm ÷ 1000 = 10 mm'], alts: [{ value: 10000, wrong: true, note: 'That is in µm – divide by 1000 to give mm.' }], wrong: [{ value: 0.16, hint: 'Image size = real size × magnification (not ÷).' }] },
    { id: 'micro_mag_screen', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'A micrograph taken at a total microscope magnification of ×400 is shown on a classroom projector, where the image is 5 times larger than on the original print. Which statement is correct?', options: [
      { t: 'The image on the projector has a magnification of about ×2000, but no extra detail is visible', ok: true, fb: 'Correct – the displayed magnification depends on display size; resolution is unchanged.' },
      { t: 'The image is still ×400, because the microscope set the magnification', ok: false, fb: '×400 was the microscope’s magnification. The displayed image has been enlarged again.' },
      { t: 'The projector shows ribosomes because it is 5 times bigger', ok: false, fb: 'Enlarging does not improve resolution.' },
      { t: 'The real cell is now 5 times bigger', ok: false, fb: 'The real cell has not changed size.' }] },
    { id: 'micro_draw_check', type: 'mcq', ao: 'AO3', marks: 1, prompt: 'A pupil’s drawing of onion cells is shaded, its label lines have arrowheads and cross each other, and it has no magnification. Which improvement is most important for meeting the required practical?', options: [
      { t: 'Remove the shading, use straight label lines that do not cross, and add the magnification or a scale bar', ok: true, fb: 'Correct – these are the drawing conventions for RP1.' },
      { t: 'Colour the cells green so they look realistic', ok: false, fb: 'Scientific drawings are not coloured – and onion epidermis cells have no chloroplasts.' },
      { t: 'Copy a textbook diagram instead', ok: false, fb: 'Draw what you see.' },
      { t: 'Add arrowheads to every label line', ok: false, fb: 'Label lines have no arrowheads.' }] }
  ];
  const evalQ = { id: 'micro_eval', type: 'short', ao: 'AO2', marks: 3, cmd: 'Explain', prompt: 'Explain why an electron micrograph of the same cells would show ribosomes and the inside of mitochondria, but your light microscope image does not. (3 marks)',
    points: ['The electron microscope has a much higher resolution (≈ 0.2 nm vs ≈ 200 nm)', 'Ribosomes (≈ 25 nm) and the internal membranes of mitochondria are smaller than the resolution limit of a light microscope', 'So they cannot be distinguished / seen as separate structures with light; the electron microscope also gives higher magnification'] };

  const body = h('div', { class: 'inv' },
    h('p', { class: 'muted small' }, 'Required practical 1 (spec 4.1.1.2, with calculations from 4.1.1.5): use a light microscope to observe, draw and label a selection of plant and animal cells. A magnification scale must be included. ', h('strong', {}, 'Everything here is simulated.')),
    predictionBox(app, 'micro', 'Predict which structures you will be able to see with a light microscope at ×400, and which you will not.'),
    step(1, 'Choose and prepare a specimen', h('label', { class: 'small' }, 'Specimen: ', specSel), prepWrap),
    step(2, 'Focus the microscope: low power first', h('p', { class: 'small' }, 'Clip the slide to the stage. Start with the lowest-power (×4) objective. Looking from the side, raise the stage until the objective is close to the coverslip without touching it; then, looking through the eyepiece, focus by moving the stage AWAY from the lens with the coarse focus, then the fine focus. Move the cells you want to the centre, then change to a higher-power objective and use only the fine focus.'), scopeWrap),
    step(3, 'Measure a cell with the eyepiece graticule', h('p', { class: 'small' }, 'Switch on the graticule. Move the slide so the cell nearest the centre lies along the scale. Count the divisions it covers.'), h('div', { class: 'row' }, measIn, measBtn), measOut),
    step(4, 'Make a scientific drawing', drawTips, toolSeg, labelHint, dcv, renderQuestion(fixedQs[2], store, { compact: true }), h('div', { class: 'row' }, h('button', { class: 'btn small', onclick: () => { dctx.fillStyle = '#fff'; dctx.fillRect(0, 0, 520, 320); saveDraw(); } }, 'Clear drawing'))),
    step(5, 'Calculate real size and magnification', h('p', { class: 'small' }, h('strong', {}, 'magnification = size of image ÷ size of real object'), ' · image size = real size × magnification · real size = image size ÷ magnification. Use the same units for both sizes.'), calcWrap, ...fixedQs.slice(0, 2).map(q => renderQuestion(q, store, { compact: true }))),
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
/** ruled label line from the structure (a) to the label position (b), text placed beyond the line end */
export function drawLabel(ctx, a, b, txt) {
  ctx.strokeStyle = '#111'; ctx.fillStyle = '#111'; ctx.lineWidth = 1; ctx.lineCap = 'butt';
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  ctx.font = '14px Arial'; ctx.textBaseline = 'middle';
  const left = b[0] < a[0]; ctx.textAlign = left ? 'right' : 'left'; ctx.fillText(txt, b[0] + (left ? -4 : 4), b[1]);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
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
/** mean rate of water uptake = change in mass ÷ time (g per hour) */
export const uptakeRate = (dm, hours) => dm / hours;
/** nearest-rank percentile of ORDERED data: position = p/100 × n, rounded up (1-based) */
export const percentile = (sorted, p) => sorted[Math.max(1, Math.ceil(p / 100 * sorted.length)) - 1];
// fictional class data set used for the percentile questions (not real measurements)
export const PCTILE_DATA = [2.1, 3.0, 3.4, 3.9, 4.2, 4.4, 4.8, 5.0, 5.1, 5.3, 5.6, 5.9, 6.0, 6.2, 6.5, 6.9, 7.3, 7.8, 8.6, 11.2];
/** simple diagram: animal and plant cells in a more dilute, equal and more concentrated solution */
export function osmoCellsSVG() {
  const col = (x, title, sub, animal, plant, aOut, pOut) => `<g transform="translate(${x},0)"><text x="80" y="16" text-anchor="middle" font-weight="700" font-size="13">${title}</text><text x="80" y="31" text-anchor="middle" font-size="11">${sub}</text>${animal}${plant}
    <text x="40" y="150" text-anchor="middle" font-size="11">animal cell</text><text x="121" y="150" text-anchor="middle" font-size="11">plant cell</text>
    <text x="40" y="166" text-anchor="middle" font-size="10.5" font-style="italic">${aOut}</text><text x="121" y="166" text-anchor="middle" font-size="10.5" font-style="italic">${pOut}</text></g>`;
  // burst: swollen membrane with a gap and escaping contents
  const burst = `<path d="M ${40 + 27 * Math.cos(0.5)} ${95 + 27 * Math.sin(0.5)} A 27 27 0 1 1 ${40 + 27 * Math.cos(-0.15)} ${95 + 27 * Math.sin(-0.15)}" fill="#f4a3a3" stroke="#a33" stroke-width="2" stroke-dasharray="7 3"/><circle cx="74" cy="112" r="2.5" fill="#d66"/><circle cx="80" cy="104" r="2" fill="#d66"/><circle cx="78" cy="120" r="1.8" fill="#d66"/>`;
  const normal = `<circle cx="40" cy="95" r="21" fill="#f4a3a3" stroke="#a33" stroke-width="2"/>`;
  const crenated = `<path d="${Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2, rr = i % 2 ? 13 : 17; return `${i ? 'L' : 'M'}${(40 + rr * Math.cos(a)).toFixed(1)} ${(95 + rr * Math.sin(a)).toFixed(1)}`; }).join(' ')}Z" fill="#f4a3a3" stroke="#a33" stroke-width="2"/>`;
  const plantCell = (inset, shrunk) => `<rect x="90" y="62" width="62" height="66" fill="none" stroke="#5a7d2a" stroke-width="4"/>${shrunk ? `<rect x="104" y="78" width="34" height="34" rx="12" fill="#cfe8a8" stroke="#3b6a1a" stroke-width="1.5"/>` : `<rect x="${92 + inset}" y="${64 + inset}" width="${58 - 2 * inset}" height="${62 - 2 * inset}" rx="4" fill="#cfe8a8" stroke="#3b6a1a" stroke-width="1.5"/>`}`;
  return `<svg viewBox="-14 0 548 176" role="img" aria-label="Diagram comparing animal and plant cells in three solutions. More dilute outside: the animal cell swells and may burst; the plant cell becomes firm because the wall resists expansion. Same concentration: no net movement; both normal. More concentrated outside: the animal cell shrinks; the plant cell membrane pulls away from the wall." class="osmo-cells-svg" font-family="Arial, sans-serif">
    ${col(0, 'More dilute outside', '(e.g. pure water)', burst, plantCell(0, false), 'swells, may burst', 'firm (turgid)')}
    ${col(175, 'Same concentration', '(no net movement)', normal, plantCell(1, false), 'no change', 'no change')}
    ${col(350, 'More concentrated outside', '(e.g. strong salt)', crenated, plantCell(0, true), 'shrinks', 'membrane pulls away')}</svg>`;
}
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
      renderQuestion({ id: 'osmo_anom_why', type: 'mcq', ao: 'AO3', marks: 1, prompt: 'When is it acceptable to leave a result out of the mean?', options: [
        { t: 'When there is a justified reason: it is far from the other repeats (or a known error happened) – and you record it and say why it was excluded', ok: true, fb: 'Correct. Never delete a result just because it does not fit your prediction; repeat the measurement if you can.' },
        { t: 'Whenever it does not agree with your prediction', ok: false, fb: 'That would bias the results.' },
        { t: 'Never – every result must always be included', ok: false, fb: 'A clearly anomalous result can be excluded if you justify it and record it.' },
        { t: 'When it is the largest value', ok: false, fb: 'Being largest is not a reason – it must not fit the pattern of the repeats.' }] }, store, { compact: true }),
      renderQuestion({ id: 'osmo_explain', type: 'short', ao: 'AO2', marks: 3, cmd: 'Explain', prompt: 'Explain why the potato cylinders in 0.0 mol/dm³ gained mass and those in 1.0 mol/dm³ lost mass. (3 marks)', points: ['In 0.0 (water) the solution outside is more dilute than the cell sap, so water moves into the cells by osmosis', 'In 1.0 the solution outside is more concentrated than the cell sap, so water moves out of the cells by osmosis', 'Through a partially permeable membrane / cell membrane'] }, store, {}),
      renderQuestion({ id: 'osmo_improve', type: 'short', ao: 'AO3', marks: 2, cmd: 'Suggest', prompt: 'Suggest two ways to improve the investigation to find the concentration of no change more precisely. (2 marks)', points: ['Use more concentrations between 0.2 and 0.4 mol/dm³ (smaller intervals near the crossing point)', 'Do more repeats and calculate a mean', 'Use a more precise balance / blot consistently / control temperature with a water bath'] }, store, {}));
  };
  const body = h('div', { class: 'inv' },
    h('p', { class: 'muted small' }, 'Required practical 3 (spec 4.1.3.2): investigate the effect of a range of concentrations of salt or sugar solutions on the mass of plant tissue. ', h('strong', {}, 'All data here are SIMULATED.'), ' The results come by a model with realistic random variation and one anomaly; ', h('button', { class: 'linklike', onclick: () => { store.setInv('osmo', { seed: Math.floor(Math.random() * 1e6), anomalies: {} }); m.close(); invOsmo(app); } }, 'generate a new data set'), '.'),
    predictionBox(app, 'osmo', 'Predict how the change in mass of the potato will depend on the sugar concentration. Explain your prediction using the word osmosis.'),
    step(1, 'Method and variables', renderQuestion(method, store, { compact: true }), renderQuestion(vars, store, { compact: true }),
      h('p', { class: 'small' }, h('strong', {}, 'Why % change in mass? '), 'Cylinders do not start with exactly the same mass, so the same osmosis gives different changes in grams. Percentage change scales each change by its starting mass, so results can be compared fairly. ', h('strong', {}, 'Why blot? '), 'Solution on the surface would add mass that is not water taken in by the cells.')),
    step(2, 'Results', tableWrap, renderQuestion(pctQ, store, { compact: true, onDone: () => drawTable() })),
    step(3, 'Graph', h('p', { class: 'small' }, 'The graph plots your mean % change in mass (squares). Results you mark as anomalous are shown as crosses and are left out of the mean.'), graphWrap),
    step(4, 'Analyse and evaluate', analysisWrap),
    step(5, 'Rate of water uptake', (() => {
      const r0 = data.rows[0].reps[1], dm = round(r0.m1 - r0.m0, 2);
      return h('div', {},
        h('p', { class: 'small' }, h('strong', {}, 'rate of water uptake = change in mass ÷ time'), ' (a simple compound measure, e.g. g per hour). We assume the mass gained is water.'),
        renderQuestion({ id: 'osmo_rate', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', prompt: `Repeat 2 at 0.0 mol/dm³ gained ${dm.toFixed(2)} g in 24 hours. Calculate the mean rate of water uptake in g per hour. Give 3 decimal places.`, answer: uptakeRate(dm, 24), abs: 0.0015, unit: 'g/h',
          solution: [`rate = ${dm.toFixed(2)} g ÷ 24 h = ${round(uptakeRate(dm, 24), 3)} g/h`], wrong: [{ value: dm * 24, hint: 'Rate = mass ÷ time, not mass × time.' }] }, store, { compact: true }),
        renderQuestion({ id: 'osmo_rate_type', type: 'mcq', ao: 'AO3', marks: 1, prompt: 'Why is your answer a MEAN rate rather than the rate at any moment?', options: [
          { t: 'Only the start and end masses were measured, and uptake was probably fastest at the start and slowed as the concentrations got closer', ok: true, fb: 'Correct – a mean rate over 24 h hides changes; measuring the mass every few hours would show the rate at different times.' },
          { t: 'Because the balance is not accurate', ok: false, fb: 'Accuracy is a separate issue.' },
          { t: 'Because the rate is always constant', ok: false, fb: 'It is unlikely to be constant.' },
          { t: 'Because we used percentage change', ok: false, fb: 'This rate uses mass, not % change.' }] }, store, { compact: true }));
    })()),
    step(6, 'Percentiles (fictional class data)',
      h('p', { class: 'small' }, 'Fictional data – % change in mass at 0.2 mol/dm³ from 20 groups, in order: ', h('strong', {}, PCTILE_DATA.join(', ')), '.'),
      h('p', { class: 'small' }, 'A percentile is a position in ordered data: the p-th percentile is the value that p % of the results are at or below. It is NOT a percentage change. Method used here: position = p/100 × number of values (round up), then read that value.'),
      renderQuestion({ id: 'osmo_pctile', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Determine', prompt: 'Find the 90th percentile of the class data.', answer: percentile(PCTILE_DATA, 90), abs: 0.01, unit: '%', solution: ['position = 90/100 × 20 = 18', 'The 18th value in order is 7.8 %', 'So 90 % of groups (18 of 20) had a change of 7.8 % or less.'], wrong: [{ value: 5.6, hint: 'That is near the mean. Find the 18th value in the ordered list.' }] }, store, { compact: true }),
      renderQuestion({ id: 'osmo_pctile_mean', type: 'mcq', ao: 'AO3', marks: 1, prompt: 'A pupil says: “The 90th percentile is 7.8, so the potatoes gained 90 % of their mass.” What is wrong?', options: [
        { t: 'The 90th percentile means 90 % of the groups’ results were at or below 7.8 % – it says nothing about 90 % of mass', ok: true, fb: 'Correct – percentiles describe positions in a data set, not percentage changes.' },
        { t: 'Nothing – that is what a percentile means', ok: false, fb: 'Percentile ≠ percentage change.' },
        { t: 'The 90th percentile is the mean of the top 90 % of results', ok: false, fb: 'No.' },
        { t: 'Percentiles can only be used for heights', ok: false, fb: 'Percentiles can be used for any ordered data.' }] }, store, { compact: true })),
    step(7, 'Animal and plant cells compared', (() => {
      const d = h('div', { class: 'osmo-cells' }); d.innerHTML = osmoCellsSVG();
      return h('div', {}, d,
        h('p', { class: 'small' }, 'Water molecules cross the membrane in BOTH directions all the time; the sugar or salt (solute) molecules are too big to cross the partially permeable membrane. Osmosis is the NET movement of water from the more dilute solution to the more concentrated solution. When the concentrations are equal, water still moves both ways but there is no net movement. Water does not “seek out” solute – the net flow happens because more water molecules hit the membrane from the dilute side.'),
        h('p', { class: 'small muted' }, 'Water potential is an A-level idea and is not needed for GCSE.'),
        renderQuestion({ id: 'osmo_cells', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'Why does a plant cell in pure water not burst, when an animal cell does?', options: [
          { t: 'The cellulose cell wall is strong and resists expansion, so the cell becomes firm (turgid) instead of bursting', ok: true, fb: 'Correct.' },
          { t: 'Plant cells do not take in water by osmosis', ok: false, fb: 'They do – the wall limits how much they swell.' },
          { t: 'The vacuole pumps the water out', ok: false, fb: 'No.' },
          { t: 'Water does not cross the plant cell membrane', ok: false, fb: 'It does.' }] }, store, { compact: true }));
    })()),
    h('div', { class: 'row' }, completeBtn(app, 'osmo', () => {
      if (!store.answer('osmo_method')?.done) return 'Order the method (step 1).';
      if (!store.answer('osmo_pct')?.done) return 'Calculate the % change (step 2).';
      if (!Object.keys(marked()).length) return 'Identify and exclude the anomalous result in the table (step 2).';
      if (!store.answer('osmo_anom_why')?.done) return 'Justify excluding the anomaly (step 4).';
      if (!store.answer('osmo_rate')?.done) return 'Calculate the rate of water uptake (step 5).';
      if (!store.answer('osmo_pctile')?.done) return 'Find the percentile (step 6).';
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
  { id: 'A', name: 'Antibiotic A', d: 18 }, { id: 'B', name: 'Antibiotic B', d: 12 }, { id: 'C', name: 'Antiseptic C', d: 24 }, { id: 'W', name: 'Control: sterile water', d: 6, control: true }
];
export const DISC_D = 6; // every paper disc is 6 mm across
/** Measurement convention used throughout: D = TOTAL clear-zone diameter measured through the disc centre, INCLUDING the disc.
 *  total = area of the whole clear circle (includes the disc); clear = inhibited area only (excludes the disc). No zone → clear = 0. */
export function zoneAreas(D, disc = DISC_D) {
  const total = Math.PI * (Math.max(D, disc) / 2) ** 2, discA = Math.PI * (disc / 2) ** 2;
  return { total, disc: discA, clear: Math.max(0, total - discA) };
}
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
    'Use Petri dishes and nutrient agar that have been sterilised before use (e.g. in an autoclave)', 'Wipe the bench with disinfectant', 'Sterilise the spreader / loop by passing it through a Bunsen flame (or use a sterile disposable one)', 'Lift the lid of the agar plate slightly and spread the culture evenly over the agar',
    'Use sterile forceps to place the paper discs soaked in each substance onto the agar', 'Secure the lid with a few strips of tape (not sealed all the way round) and label the base', 'Incubate upside down at 25 °C for 48 hours'] };
  const why = { id: 'mb_why', type: 'match', ao: 'AO1', marks: 3, prompt: 'Match each precaution to its reason.', pairs: [
    { left: 'Flame the loop / use sterile equipment', answer: 'Kill microorganisms that could contaminate the culture' },
    { left: 'Tape the lid but do not seal it all round', answer: 'Lets oxygen in so harmful anaerobic bacteria do not grow' },
    { left: 'Incubate at 25 °C maximum in schools', answer: 'Reduces the chance of growing pathogens harmful to humans' },
    { left: 'Sterilise Petri dishes and culture media before use', answer: 'Kills microorganisms already present, so the culture is not contaminated' },
    { left: 'Store the plate upside down', answer: 'Stops condensation dripping onto the agar and disturbing the culture' }],
    choices: ['Kill microorganisms that could contaminate the culture', 'Lets oxygen in so harmful anaerobic bacteria do not grow', 'Reduces the chance of growing pathogens harmful to humans', 'Kills microorganisms already present, so the culture is not contaminated', 'Stops condensation dripping onto the agar and disturbing the culture', 'Makes the bacteria grow faster'] };
  const zoom = h('div', { class: 'plate-wrap', html: svg });
  const rows = h('tbody', {});
  const res = inv.zones || {};
  const fmtA = (v) => `${round(v, 0)} mm²`;
  zones.forEach(z => {
    const din = h('input', { type: 'text', class: 'text-in short', inputmode: 'decimal', 'aria-label': `Total diameter of the clear zone around disc ${z.id}, including the disc, in mm`, value: res[z.id]?.d ?? '' });
    const tot = h('td', {}), clr = h('td', {}), fb = h('td', { class: 'small' });
    const show = (r) => { if (r?.ok) { const A = zoneAreas(z.control ? DISC_D : r.d); tot.textContent = z.control ? 'no clear zone' : fmtA(A.total); clr.textContent = z.control ? '0 mm² (no inhibition)' : fmtA(A.clear); } else { tot.textContent = '–'; clr.textContent = '–'; } };
    show(res[z.id]);
    din.addEventListener('change', () => {
      const v = parseNumber(din.value); if (v == null) return;
      const ok = z.control ? (Math.abs(v - DISC_D) <= 1.5 || Math.abs(v) < 0.5) : Math.abs(v - z.dd) <= 1.5;
      const cur = { ...(store.inv('microbio').zones || {}) }; cur[z.id] = { d: v, ok }; store.setInv('microbio', { zones: cur });
      fb.textContent = ok ? (z.control ? '✔ No clear zone: bacteria grew right up to the disc, so there was no inhibition. The 6 mm is just the paper disc, not inhibited growth.' : '✔') : '✘ Measure across the widest part of the clear zone, through the centre of the disc, including the disc (the ruler is in cm and mm).';
      show(cur[z.id]);
    });
    rows.append(h('tr', {}, h('th', { scope: 'row' }, `${z.id}: ${z.name}`), h('td', {}, din), tot, clr, fb));
  });
  const table = h('table', { class: 'data' }, h('caption', {}, 'Your measurements. Areas appear once your diameter is accurate to ± 1.5 mm. Disc diameter = 6 mm (disc area ≈ 28 mm²).'),
    h('thead', {}, h('tr', {}, h('th', {}, 'Disc'), h('th', {}, 'Total zone diameter, including disc / mm'), h('th', {}, 'Total area, including disc = π(D/2)²'), h('th', {}, 'Clear area, excluding disc = total − disc area'), h('th', {}, ''))), rows);
  const zC = zones.find(z => z.id === 'C').dd, AC = zoneAreas(zC);
  const body = h('div', { class: 'inv' },
    h('p', { class: 'muted small' }, 'Required practical 2 (spec 4.1.1.6, Biology only): investigate the effect of antiseptics or antibiotics on bacterial growth using agar plates and measuring zones of inhibition. ', h('strong', {}, 'This practical is entirely virtual. '), 'The plates show a fictional, harmless strain. Never culture bacteria outside a properly supervised school laboratory.'),
    predictionBox(app, 'microbio', 'Predict which disc will have the largest clear zone, and what you expect around the control disc.'),
    step(1, 'Aseptic technique', h('p', { class: 'small' }, 'Bacteria can be grown in a nutrient broth (a liquid culture) or as colonies on agar gel. Here, a culture grown in sterile nutrient broth is spread over sterile nutrient agar to give an even “lawn”. Uncontaminated cultures are needed so that any effect is caused by the antimicrobial substance, not by other microorganisms.'),
      renderQuestion(aseptic, store, { compact: true }), renderQuestion(why, store, { compact: true })),
    step(2, 'Measure the zones of inhibition', h('p', { class: 'small' }, 'After incubation, bacteria have grown as an even, cloudy “lawn” except where a substance killed them or stopped their growth: the clear zones. Use the ruler to measure the diameter of each clear zone.'), zoom,
      h('p', { class: 'small note' }, h('strong', {}, 'Measurement convention used in this app – do not mix these up: '),
        '(1) the ', h('em', {}, 'disc diameter'), ' is the paper disc itself: 6 mm for every disc. The disc is NOT inhibited growth. ',
        '(2) the ', h('em', {}, 'total zone diameter (D)'), ' is measured across the whole clear circle, through the centre of the disc, INCLUDING the disc. ',
        '(3) the ', h('em', {}, 'total area, including the disc'), ' = π(D/2)². ',
        '(4) the ', h('em', {}, 'clear area, excluding the disc'), ' = total area − disc area (π × 3² ≈ 28 mm²): the area of inhibited growth only. ',
        'The water control has no clear zone: there is no inhibition, so its clear area is 0. Every question states which area it wants.'),
      table),
    step(3, 'Calculate and compare', renderQuestion({ id: 'mb_area_C', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', prompt: `Convention: total diameter INCLUDING the disc. The clear zone around disc C has a total diameter of ${zC} mm. Calculate the TOTAL area of the clear zone, including the disc, in mm² using πr² (to 3 significant figures).`, answer: AC.total, tol: 0.01, unit: 'mm²',
      solution: [`r = ${zC} ÷ 2 = ${zC / 2} mm`, `total area = π × ${zC / 2}² = ${round(AC.total, 1)} mm²`], wrong: [{ value: Math.PI * zC ** 2, hint: 'You used the diameter – halve it to get the radius.' }, { value: AC.clear, hint: 'That is the clear area excluding the disc. This question asks for the total area including the disc.' }] }, store, { compact: true }),
      renderQuestion({ id: 'mb_area_C_clear', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', prompt: `Now calculate the CLEAR area around disc C EXCLUDING the 6 mm disc (the area where growth was inhibited), to 3 significant figures.`, answer: AC.clear, tol: 0.01, unit: 'mm²',
      solution: [`disc area = π × 3² = ${round(AC.disc, 1)} mm²`, `clear area = ${round(AC.total, 1)} − ${round(AC.disc, 1)} = ${round(AC.clear, 1)} mm²`], wrong: [{ value: AC.total, hint: 'Subtract the area of the disc (π × 3²).' }, { value: Math.PI * ((zC - DISC_D) / 2) ** 2, hint: 'Subtract the AREAS, not the diameters.' }] }, store, { compact: true }),
      renderQuestion({ id: 'mb_ctrl', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'What is the purpose of the sterile water disc, and what does it show?', options: [{ t: 'It is a control: there is no clear zone around it, so the paper disc alone does not inhibit growth', ok: true, fb: 'Correct – no inhibition; its clear area is 0.' }, { t: 'It shows a 6 mm zone of inhibition caused by water', ok: false, fb: 'The 6 mm is just the paper disc. There is no inhibition around it.' }, { t: 'It provides water for the bacteria', ok: false, fb: 'The agar already contains water.' }, { t: 'It kills the bacteria', ok: false, fb: 'There is no clear zone around it.' }] }, store, { compact: true }),
      renderQuestion({ id: 'mb_factors', type: 'mcq', ao: 'AO3', marks: 1, prompt: 'Antiseptic C gave the largest clear zone. Which conclusion is valid?', options: [
        { t: 'C was most effective against this strain on agar – but zone size also depends on concentration and how fast the substance diffuses through agar, so it does not prove C is a better treatment for patients', ok: true, fb: 'Correct. Zone size depends on effectiveness, concentration and diffusion through the agar. Antiseptics are not used inside the body, and the body is not an agar plate.' },
        { t: 'C should be given to patients instead of antibiotics', ok: false, fb: 'A larger zone on agar does not show that a substance is safe or effective inside the body.' },
        { t: 'C works against all bacteria', ok: false, fb: 'Only one strain was tested.' },
        { t: 'Zone size depends only on how effective the substance is', ok: false, fb: 'Concentration and diffusion through agar also affect zone size.' }] }, store, { compact: true }),
      renderQuestion({ id: 'mb_concl', type: 'short', ao: 'AO3', marks: 3, cmd: 'Evaluate', prompt: 'Which substance was most effective against this strain? Use your areas, and suggest one reason why the result might not apply to other bacteria or to treating an infection. (3 marks)',
        points: ['C (the antiseptic) had the largest clear zone/area, so it was most effective against this strain', 'Comparison using the calculated areas, stating which convention (e.g. total area C ≈ 450 mm² vs A ≈ 250 mm²)', 'Different bacteria differ in their sensitivity/resistance; antiseptics are not used inside the body; zone size also depends on concentration and diffusion through agar'] }, store, {})),
    h('div', { class: 'row' }, completeBtn(app, 'microbio', () => {
      const i = store.inv('microbio');
      if (!store.answer('mb_aseptic')?.done) return 'Order the aseptic technique steps (step 1).';
      if (DISCS.filter(d => i.zones?.[d.id]?.ok).length < 3) return 'Measure at least three zones accurately (step 2).';
      if (!store.answer('mb_area_C')?.done || !store.answer('mb_area_C_clear')?.done) return 'Complete both area calculations (step 3).';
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
/** distance the acid has moved in from each face (the same for every cube: diffusion is not faster in small cubes) */
export const diffusedDist = (s, t) => Math.min(s / 2, RATE * t);
// Compact comparison of exchange surfaces (4.1.3.1). Detailed treatment belongs to other expeditions – see docs/CURRICULUM_AUDIT.md.
export const EXCHANGE_SURFACES = [
  { organ: 'Lungs (alveoli)', organism: 'Mammals', exchanged: 'O₂ in, CO₂ out', area: 'Millions of alveoli', thin: 'Alveolus and capillary walls one cell thick', blood: 'Dense capillary network', vent: 'Breathing ventilates the alveoli', home: 'Respiratory expedition' },
  { organ: 'Small intestine (villi)', organism: 'Mammals', exchanged: 'Digested food molecules in', area: 'Villi and microvilli', thin: 'Single layer of surface cells', blood: 'Network of capillaries in each villus', vent: '–', home: 'Digestive expedition' },
  { organ: 'Gills (filaments, lamellae)', organism: 'Fish', exchanged: 'O₂ in, CO₂ out', area: 'Many filaments and lamellae', thin: 'Thin lamellae', blood: 'Capillaries in each lamella', vent: 'Water is pumped over the gills', home: 'Respiratory expedition' },
  { organ: 'Roots (root hairs)', organism: 'Plants', exchanged: 'Water and mineral ions in', area: 'Many root hair cells', thin: 'Thin cell walls', blood: '– (no blood)', vent: '–', home: 'Botanical expedition' },
  { organ: 'Leaves', organism: 'Plants', exchanged: 'CO₂ in, O₂ and water vapour out', area: 'Flat, thin leaves; air spaces inside', thin: 'Short distance from stomata to cells', blood: '– (no blood)', vent: '–', home: 'Botanical expedition' }
];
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
        h('figcaption', { class: 'small' }, `${s} cm cube: acid moved ${round(diffusedDist(s, t) * 10, 1)} mm in from each face; ${Math.round(f * 100)}% of the volume colourless`)));
    });
    tLbl.textContent = `Time: ${t} min. Cut-through views: pink = indicator still alkaline; pale = acid has diffused in. The acid moves the SAME distance into every cube – diffusion is not faster in the small cube; a bigger PROPORTION of the small cube is reached.`;
  };
  timeIn.addEventListener('input', () => { t = Number(timeIn.value); draw(); });
  const qs = SIDES.map(s => renderQuestion({ id: `sav_r${s}`, type: 'calc', ao: 'AO2', marks: 1, cmd: 'Calculate', prompt: `Cube with ${s} cm sides: surface area = ${6 * s * s} cm², volume = ${s ** 3} cm³. Calculate the SA:V ratio (x in x : 1).`, answer: 6 / s, tol: 0.01, unit: ': 1', solution: [`${6 * s * s} ÷ ${s ** 3} = ${round(6 / s, 2)}, so ${round(6 / s, 2)} : 1`] }, store, { compact: true }));
  const pts = SIDES.map(s => [s, (() => { let tt = 0; while (changedFrac(s, tt) < 0.999 && tt < 60) tt += 0.5; return tt; })()]);
  const body = h('div', { class: 'inv' },
    h('p', { class: 'muted small' }, 'Spec 4.1.3.1: calculate and compare surface area to volume ratios, and explain why larger organisms need exchange surfaces and transport systems. Model: cubes of pink indicator agar in acid (simulated; the acid diffuses in at a constant rate).'),
    predictionBox(app, 'sav', 'Predict which cube will become completely colourless first. Explain why.'),
    step(1, 'Watch diffusion into the cubes', h('label', { class: 'small' }, 'Time in acid ', timeIn), tLbl, cubes),
    step(2, 'Calculate SA:V', ...qs),
    step(3, 'Proportion, not speed',
      renderQuestion({ id: 'sav_sa', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', prompt: 'A cuboid cell model is 4 cm × 2 cm × 1 cm. Calculate its surface area to volume ratio (x in x : 1).', answer: 3.5, tol: 0.01, unit: ': 1', solution: ['SA = 2 × (4×2 + 4×1 + 2×1) = 2 × 14 = 28 cm²', 'V = 4 × 2 × 1 = 8 cm³', '28 : 8 = 3.5 : 1'], wrong: [{ value: 1.75, hint: 'There are two of each face: SA = 2 × (lw + lh + wh).' }] }, store, { compact: true }),
      renderQuestion({ id: 'sav_prop', type: 'mcq', ao: 'AO3', marks: 1, prompt: 'After 5 minutes the acid has moved 2.5 mm into every cube, but the 1 cm cube is mostly colourless and the 3 cm cube mostly pink. Which explanation is correct?', options: [
        { t: 'Diffusion happened at the same rate in all cubes; the small cube has a larger SA:V, so a bigger proportion of its volume is close to the surface', ok: true, fb: 'Correct – same distance diffused, bigger proportion reached.' },
        { t: 'Diffusion is faster in smaller cubes', ok: false, fb: 'The acid moved the same distance into every cube in the same time.' },
        { t: 'The large cube has less surface area', ok: false, fb: 'It has more surface area (54 cm² vs 6 cm²) – but less per unit volume.' },
        { t: 'Acid cannot diffuse into large cubes', ok: false, fb: 'It does – it just takes longer to reach the centre.' }] }, store, { compact: true })),
    step(4, 'Exchange surfaces compared', h('p', { class: 'small' }, 'Large multicellular organisms have a small SA:V and long diffusion distances, so they need specialised exchange surfaces and a transport system. An exchange surface is more effective if it has a large surface area, a thin membrane (short diffusion path), an efficient blood supply (animals) and is ventilated (animals, for gas exchange).'),
      h('div', { class: 'tbl-wrap' }, h('table', { class: 'data small compare-tbl' }, h('caption', {}, 'Compact comparison (4.1.3.1). Each surface is explored in more detail in another expedition, shown in the last column.'),
        h('thead', {}, h('tr', {}, ...['Exchange surface', 'Organism', 'Exchanges', 'Large surface area', 'Short diffusion path', 'Blood supply', 'Ventilation', 'Explored in detail in'].map(x => h('th', { scope: 'col' }, x)))),
        h('tbody', {}, EXCHANGE_SURFACES.map(e => h('tr', {}, h('th', { scope: 'row' }, e.organ), ...[e.organism, e.exchanged, e.area, e.thin, e.blood, e.vent, e.home].map(x => h('td', {}, x))))))),
      renderQuestion({ id: 'sav_exchange', type: 'match', ao: 'AO2', marks: 4, prompt: 'Match each exchange surface to the adaptation that most increases its effectiveness.', pairs: [
        { left: 'Small intestine', answer: 'Villi give a very large surface area for absorbing digested food' }, { left: 'Lungs', answer: 'Alveoli are ventilated by breathing, keeping a steep concentration gradient' },
        { left: 'Fish gills', answer: 'Many thin lamellae with capillaries, over which water is pumped' }, { left: 'Roots', answer: 'Root hair cells give a large surface area for absorbing water and mineral ions' }],
        choices: ['Villi give a very large surface area for absorbing digested food', 'Alveoli are ventilated by breathing, keeping a steep concentration gradient', 'Many thin lamellae with capillaries, over which water is pumped', 'Root hair cells give a large surface area for absorbing water and mineral ions', 'A thick waxy layer stops all exchange'] }, store, { compact: true })),
    step(5, 'Analyse', h('div', { html: chart({ xMin: 0, xMax: 3.5, yMin: 0, yMax: 35, xLabel: 'Cube side length (cm)', yLabel: 'Time to change completely (min)', xTicks: [0, 1, 2, 3], yTicks: [0, 10, 20, 30], series: [{ pts, line: true }] }) }),
      renderQuestion({ id: 'sav_concl', type: 'short', ao: 'AO3', marks: 3, cmd: 'Explain', prompt: 'Use the results to explain why a single-celled organism can rely on diffusion across its surface, but a large multicellular organism needs exchange surfaces and a transport system. (3 marks)',
        points: ['Small objects/organisms have a large SA:V ratio', 'So substances reach the centre quickly because the diffusion distance is short (not because diffusion is faster)', 'Large organisms have a small SA:V ratio and long distances, so diffusion across the surface is too slow; they need exchange surfaces (e.g. alveoli, villi) and transport systems'] }, store, {})),
    h('div', { class: 'row' }, completeBtn(app, 'sav', () => !SIDES.every(s => store.answer(`sav_r${s}`)?.done) ? 'Calculate all three SA:V ratios (step 2).' : !store.answer('sav_prop')?.done ? 'Answer the proportion question (step 3).' : !store.answer('sav_exchange')?.done ? 'Complete the exchange surfaces match (step 4).' : true)));
  openModal({ title: 'Investigation D: Surface area to volume ratio', wide: true, content: body });
  draw();
}

// =====================================================================================================
// E. BACTERIAL POPULATION GROWTH (2ⁿ; Foundation AND Higher Tier – only standard form is HT)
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
  const pw = pathwayOf(store.data);
  const Qc = (q, opts = {}) => renderQuestion(q, store, { compact: true, ...opts });
  const body = h('div', { class: 'inv' },
    h('p', { class: 'muted small' }, 'Spec 4.1.1.6 ', h('span', { class: 'tag bio' }, 'Biology only'), ' · Foundation and Higher Tier. Bacteria multiply by simple cell division (binary fission) as often as once every 20 minutes if they have enough nutrients and a suitable temperature. Both tiers calculate the number of bacteria after a given time from the mean division time; only expressing the answer in standard form is ', h('span', { class: 'tag ht' }, 'Higher Tier only'), '. Model data – not real measurements.'),
    h('div', { class: 'callout small' }, h('strong', {}, 'Method for every calculation: '), '1) convert the time into the same unit as the division time; 2) number of divisions n = total time ÷ mean division time; 3) final number = starting number × 2ⁿ. ',
      h('strong', {}, 'Assumption: '), 'the population grows exponentially – every cell divides each division time, because there are enough nutrients, a suitable temperature and no cells die. Real populations only do this for a limited time.'),
    predictionBox(app, 'growth', 'Predict how many bacteria there will be after 2 hours if one bacterium divides every 20 minutes.'),
    step(1, 'Binary fission',
      Qc({ id: 'gr_fission', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'What happens when a bacterium reproduces by binary fission?', options: [
        { t: 'The cell copies its DNA, then divides into two cells – each division doubles the number of bacteria', ok: true, fb: 'Correct – simple cell division. So after n divisions one cell becomes 2ⁿ cells.' },
        { t: 'Two bacteria join together to make a new cell', ok: false, fb: 'No – that would halve the number.' },
        { t: 'The cell divides into many cells at once', ok: false, fb: 'Binary means two.' },
        { t: 'The cell grows larger but does not divide', ok: false, fb: 'Growth alone does not increase the number of cells.' }] })),
    step(2, 'Model the population', h('div', { class: 'row' }, h('label', { class: 'small' }, 'Mean division time ', genIn, genLbl), h('label', { class: 'small' }, 'Starting number ', n0In)), out, tbl,
      h('details', { class: 'small' }, h('summary', {}, h('span', { class: 'tag obj-tag beyond' }, 'Enrichment'), ' Log graphs and limiting factors (beyond GCSE – not assessed, not counted)'),
        h('div', { class: 'row' }, h('label', { class: 'chk small' }, logIn, 'Logarithmic y-axis'), h('label', { class: 'chk small' }, limIn, 'Include limiting factors (logistic model)')),
        h('p', { class: 'small muted' }, 'With limiting factors on, growth slows as nutrients run out and waste builds up, and the population levels off. The 2ⁿ model only applies while conditions stay suitable. A log scale turns doubling into a straight line.'))),
    step(3, 'Calculate (Foundation and Higher Tier)',
      Qc({ id: 'gr_q1', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', prompt: 'One bacterium divides every 20 minutes. Assuming exponential growth, how many bacteria are there after 2 hours?', answer: 64, abs: 0, unit: 'bacteria', solution: ['2 h = 2 × 60 = 120 min', 'n = 120 ÷ 20 = 6 divisions', '1 × 2⁶ = 64 bacteria'], wrong: [{ value: 12, hint: 'Each division doubles the number – multiply by 2 six times (2⁶), do not use 2 × 6.' }] }),
      Qc({ id: 'gr_q2', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', prompt: 'A culture starts with 500 bacteria, which divide every 30 minutes. Calculate the number after 5 hours, assuming exponential growth.', answer: 512000, tol: 0.001, unit: 'bacteria', solution: ['5 h = 300 min; n = 300 ÷ 30 = 10 divisions', '500 × 2¹⁰ = 500 × 1024 = 512 000 bacteria'], wrong: [{ value: 1024, hint: 'Multiply by the starting number, 500.' }] }),
      Qc({ id: 'gr_q4', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', prompt: 'Unit conversion: a bacterium has a mean division time of 1200 seconds. How many divisions take place in 2 hours?', answer: 6, abs: 0, unit: 'divisions', solution: ['1200 s ÷ 60 = 20 minutes', '2 h = 120 minutes', 'n = 120 ÷ 20 = 6 divisions'], wrong: [{ value: 0.1, hint: 'Convert both times to the same unit first (minutes).' }] }),
      Qc({ id: 'gr_q5', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', prompt: 'Interpreting data: a population increased from 400 to 3200 bacteria in 90 minutes, growing exponentially. Calculate the mean division time in minutes.', answer: 30, abs: 0.5, unit: 'minutes', solution: ['3200 ÷ 400 = 8, and 8 = 2³, so there were 3 divisions', 'mean division time = 90 ÷ 3 = 30 minutes'], wrong: [{ value: 11.25, hint: '8 times bigger means 3 doublings (2³ = 8), not 8 divisions.' }] }),
      Qc({ id: 'gr_q6', type: 'mcq', ao: 'AO3', marks: 1, prompt: 'The calculation 2ⁿ predicted 16 million bacteria after 8 hours, but the real culture had far fewer. Which assumption of the calculation was most likely not true?', options: [
        { t: 'That every cell kept dividing each division time because nutrients and a suitable temperature were always available', ok: true, fb: 'Correct – exponential growth needs enough nutrients and suitable conditions, with no cells dying.' },
        { t: 'That bacteria reproduce by binary fission', ok: false, fb: 'They do.' },
        { t: 'That 8 hours is 480 minutes', ok: false, fb: 'That is correct arithmetic.' },
        { t: 'That one division doubles the number', ok: false, fb: 'It does.' }] })),
    step(4, 'Standard form', h('p', { class: 'small' }, h('span', { class: 'tag ht' }, 'Higher Tier only'), ' Foundation pupils can try these, but they do not count towards Foundation completion.'),
      Qc({ id: 'gr_q2h', type: 'calc', ao: 'AO2', marks: 1, cmd: 'Write', form: 'sf', prompt: 'Write your answer to the 500-bacteria question (512 000) in standard form.', answer: 512000, tol: 0.001, unit: 'bacteria', solution: ['512 000 = 5.12 × 10⁵ bacteria (the decimal point moves 5 places)'] }),
      Qc({ id: 'gr_q7h', type: 'calc', ao: 'AO2', marks: 3, cmd: 'Calculate', form: 'sf', tol: 0.01, prompt: 'One bacterium divides every 20 minutes for 8 hours, growing exponentially. Calculate the final number. Give your answer in standard form to 3 significant figures.', answer: 1.68e7, unit: 'bacteria', solution: ['8 h = 480 min; n = 480 ÷ 20 = 24 divisions', '2²⁴ = 16 777 216', '= 1.68 × 10⁷ bacteria (3 s.f.)'] })),
    step(5, 'Explain', Qc({ id: 'gr_q3', type: 'short', ao: 'AO3', marks: 2, cmd: 'Suggest', prompt: 'Suggest two reasons why a real bacterial population does not keep doubling for days. (2 marks)', points: ['Nutrients / food run out', 'Toxic waste products build up', 'Lack of space / oxygen; competition'] }, { compact: false })),
    h('div', { class: 'row' }, completeBtn(app, 'growth', () => {
      const need = ['gr_q1', 'gr_q2', 'gr_q4', 'gr_q5', ...(pw.counts.includes('ht') ? ['gr_q2h'] : [])];
      return need.every(id => store.answer(id)?.done) ? true : `Complete the calculations in step 3${pw.counts.includes('ht') ? ' and the standard-form question in step 4' : ''}.`;
    })));
  openModal({ title: 'Investigation E: Bacterial population growth', wide: true, content: body });
  draw();
}

// =====================================================================================================
// F. CELL SIZE, ESTIMATION AND RESOLUTION (4.1.1.1 scale/size/standard form, 4.1.1.2 estimation, 4.1.1.5)
// =====================================================================================================
/** unit ladder: value in the given unit → micrometres */
export const TO_UM = { m: 1e6, cm: 1e4, mm: 1e3, 'µm': 1, nm: 1e-3 };
export const convertLen = (v, from, to) => v * TO_UM[from] / TO_UM[to];
export const ordersOfMagnitude = (a, b) => Math.round(Math.log10(a / b));
// Estimation grid: a cell drawn on 1-unit squares. Areas in squares (for checking pupils' estimates).
export const EST_CELL = { rx: 6, ry: 4, nuc: 1.5 };
export const estAreas = () => ({ cell: Math.PI * EST_CELL.rx * EST_CELL.ry, nuc: Math.PI * EST_CELL.nuc ** 2 });
function estimateSVG() {
  const { rx, ry, nuc } = EST_CELL, W = 16, H = 11;
  let g = '';
  for (let x = 0; x <= W; x++) g += `<line x1="${x}" y1="0" x2="${x}" y2="${H}" stroke="#9bb" stroke-width=".04"/>`;
  for (let y = 0; y <= H; y++) g += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#9bb" stroke-width=".04"/>`;
  return `<svg viewBox="-0.2 -0.2 ${W + 0.4} ${H + 0.4}" role="img" aria-label="Illustrative drawing of an animal cell on a square grid. The cell is an oval about 12 squares wide and 8 squares tall; the nucleus is a circle about 3 squares across." class="est-grid">
    <rect x="0" y="0" width="${W}" height="${H}" fill="#fbfdfd"/>${g}
    <ellipse cx="8" cy="5.5" rx="${rx}" ry="${ry}" fill="rgba(120,150,220,.25)" stroke="#2a4a9a" stroke-width=".1"/>
    <circle cx="9.5" cy="5" r="${nuc}" fill="rgba(40,60,140,.45)" stroke="#1d2e6a" stroke-width=".08"/></svg>`;
}
/** pixelated rendering for the magnification vs resolution demo: capture at `res` pixels, display at `size` px */
function drawResDemo(cv, res, size) {
  const src = drawResDemo.src || (drawResDemo.src = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#f5f0e6'; x.fillRect(0, 0, 256, 256);
    x.fillStyle = '#e6b8a0'; x.strokeStyle = '#7a3a2a'; x.lineWidth = 6; x.beginPath(); x.ellipse(128, 128, 110, 55, 0, 0, 7); x.fill(); x.stroke();
    x.lineWidth = 3; for (let i = 0; i < 9; i++) { const px = 40 + i * 22; x.beginPath(); x.moveTo(px, i % 2 ? 80 : 176); x.quadraticCurveTo(px + 8, 128, px, i % 2 ? 150 : 106); x.stroke(); }
    x.fillStyle = '#4a1a10'; [[70, 110], [96, 150], [150, 100], [186, 146], [120, 128]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 3, 0, 7); x.fill(); });
    return c; })());
  const lo = document.createElement('canvas'); lo.width = lo.height = res;
  lo.getContext('2d').drawImage(src, 0, 0, res, res);
  cv.width = cv.height = size; const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.drawImage(lo, 0, 0, size, size);
}
function invSize(app) {
  const store = app.store, Qc = (q) => renderQuestion(q, store, { compact: true });
  // resolution demo
  let res = 16, disp = 160;
  const rcv = h('canvas', { width: 160, height: 160, class: 'res-cv', role: 'img', 'aria-label': 'Illustrative diagram of a mitochondrion, shown at the chosen resolution and display size' });
  const rLbl = h('p', { class: 'small', role: 'status', 'aria-live': 'polite' });
  const resIn = h('input', { type: 'range', min: 3, max: 7, step: 1, value: 4, 'aria-label': 'Resolution captured (detail)' });
  const magIn = h('input', { type: 'range', min: 1, max: 3, step: 0.25, value: 1, 'aria-label': 'Enlargement on screen' });
  const drawRes = () => { res = 2 ** Number(resIn.value); disp = Math.round(160 * Number(magIn.value)); drawResDemo(rcv, res, disp);
    rLbl.textContent = `Detail captured: ${res} × ${res} pixels. Displayed ${Number(magIn.value)}× larger. ${res <= 16 ? 'Enlarging only makes the blocks bigger – the folds (cristae) cannot be resolved.' : 'Higher resolution: separate folds can now be distinguished.'}`; };
  resIn.addEventListener('input', drawRes); magIn.addEventListener('input', drawRes);
  // simulated specimen thumbnails
  const thumbs = h('div', { class: 'sim-thumbs' });
  const keys = ['onion', 'cheek', 'elodea', 'root'];
  const objFor = { onion: 10, cheek: 40, elodea: 40, root: 40 };
  keys.forEach((k, i) => {
    const cv = h('canvas', { width: 260, height: 260, role: 'img', 'aria-label': `Simulated light microscope image ${String.fromCharCode(80 + i)}` });
    thumbs.append(h('figure', {}, cv, h('figcaption', { class: 'small' }, h('strong', {}, `Image ${String.fromCharCode(80 + i)}`), ' ', h('span', { class: 'img-label sim' }, 'SIMULATED'), ` ×${objFor[k] * EYEPIECE}, not a real micrograph`)));
    try { drawView(cv, { spec: k, cells: makeSlide(k, 1234 + i), obj: objFor[k], focus: 0, light: 0.7, graticule: false, offset: { x: 0, y: 0 } }); } catch (e) { /* canvas unavailable */ }
  });
  const sizes = [['Calibrated', 'Measured on this specimen with a calibrated scale, e.g. a graticule calibrated against a stage micrometer. The measurement investigation (A) gives calibrated sizes.'],
    ['Typical', 'A usual size for that kind of cell or structure (e.g. “animal cell ≈ 10–30 µm”). Real cells vary.'],
    ['Illustrative', 'A drawing or 3D model made to show structures clearly. Sizes and shapes are simplified.'],
    ['Enlarged', 'Shown bigger than its true size relative to everything else so it can be seen (e.g. ribosomes and plasmids in the 3D cells).']];
  const body = h('div', { class: 'inv' },
    h('p', { class: 'muted small' }, 'Spec 4.1.1.1 (scale and size, orders of magnitude, standard form, prefixes centi, milli, micro, nano), 4.1.1.2 (estimating relative size or area) and 4.1.1.5 (magnification and resolution). All images here are simulated or illustrative.'),
    step(1, 'Units and standard form',
      h('div', { class: 'tbl-wrap' }, h('table', { class: 'data small' }, h('caption', {}, 'Each step down is 1000 times smaller (except cm → mm, which is 10).'),
        h('thead', {}, h('tr', {}, ...['Unit', 'In metres', 'Standard form', 'Example'].map(x => h('th', { scope: 'col' }, x)))),
        h('tbody', {}, [['centimetre (cm)', '0.01 m', '1 × 10⁻² m', 'a fingernail ≈ 1 cm'], ['millimetre (mm)', '0.001 m', '1 × 10⁻³ m', 'a frog egg ≈ 1–2 mm'], ['micrometre (µm)', '0.000 001 m', '1 × 10⁻⁶ m', 'a cheek cell ≈ 60 µm; a bacterium ≈ 2 µm'], ['nanometre (nm)', '0.000 000 001 m', '1 × 10⁻⁹ m', 'a ribosome ≈ 25 nm']].map(r => h('tr', {}, ...r.map(x => h('td', {}, x))))))),
      Qc({ id: 'sz_conv', type: 'calc', ao: 'AO2', marks: 1, cmd: 'Convert', prompt: 'A plant cell is 0.15 mm long. What is this in µm?', answer: 150, unit: 'µm', solution: ['1 mm = 1000 µm', '0.15 × 1000 = 150 µm'] }),
      Qc({ id: 'sz_conv2', type: 'calc', ao: 'AO2', marks: 1, cmd: 'Convert', prompt: 'A mitochondrion is 1.5 µm long. What is this in nm?', answer: 1500, unit: 'nm', solution: ['1 µm = 1000 nm', '1.5 × 1000 = 1500 nm'] }),
      Qc({ id: 'sz_sf', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Write', form: 'sf', prompt: 'A bacterium is 0.000 002 m long. Write this length in metres in standard form.', answer: 2e-6, unit: 'm', solution: ['Move the decimal point 6 places to the right to get 2', '0.000 002 m = 2 × 10⁻⁶ m (= 2 µm)'] })),
    step(2, 'How many times larger? Orders of magnitude',
      h('p', { class: 'small' }, 'To compare sizes, put both in the SAME unit, then divide the larger by the smaller. Each order of magnitude is a factor of 10.'),
      Qc({ id: 'sz_times', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', prompt: 'A plant cell is 100 µm long and a ribosome is 25 nm across. How many times longer is the plant cell?', answer: 4000, unit: 'times', solution: ['Same units: 100 µm = 100 000 nm', '100 000 ÷ 25 = 4000 times (4 × 10³)'], wrong: [{ value: 4, hint: 'Convert to the same unit first (100 µm = 100 000 nm).' }] }),
      Qc({ id: 'sz_order', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'An animal cell is about 20 µm across and a bacterium about 2 µm long. How many orders of magnitude larger is the animal cell?', options: [{ t: '1 order of magnitude (10 times)', ok: true, fb: 'Correct: 20 ÷ 2 = 10 = 10¹.' }, { t: '2 orders of magnitude', ok: false, fb: 'That would be 100 times.' }, { t: '10 orders of magnitude', ok: false, fb: 'An order of magnitude is a factor of 10; 10 times = 1 order.' }, { t: 'They are the same size', ok: false, fb: 'No.' }] })),
    step(3, 'Estimate relative size and area',
      h('div', { class: 'est-wrap', html: estimateSVG() }), h('p', { class: 'small' }, h('span', { class: 'img-label illus' }, 'ILLUSTRATIVE'), ' Count whole squares, and squares at least half covered, to estimate each area.'),
      Qc({ id: 'sz_area', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Estimate', prompt: 'Estimate the area of the nucleus as a percentage of the area of the whole cell.', answer: Math.round(estAreas().nuc / estAreas().cell * 100), abs: 4, unit: '%', solution: ['Nucleus ≈ 7 squares (it is about 3 squares across)', 'Cell ≈ 75 squares (about 12 × 8 squares, but an oval fills roughly ¾ of that rectangle)', '7 ÷ 75 × 100 ≈ 9 % (any answer from about 5 % to 13 % is a sensible estimate)'] }),
      Qc({ id: 'sz_why', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'Why are estimations useful when looking at cells?', options: [{ t: 'They give a quick judgement of relative size or area, and a check that a calculated answer is sensible', ok: true, fb: 'Correct.' }, { t: 'They are more accurate than measuring', ok: false, fb: 'An estimate is approximate.' }, { t: 'They replace the need for units', ok: false, fb: 'Always give units.' }, { t: 'They make the microscope magnify more', ok: false, fb: 'No.' }] })),
    step(4, 'Magnification is not resolution', h('p', { class: 'small' }, h('span', { class: 'img-label illus' }, 'ILLUSTRATIVE'), ' Magnification makes an image bigger. Resolution is the ability to distinguish between two points that are close together. Enlarging a low-resolution image does not show more detail.'),
      h('div', { class: 'res-demo' }, h('div', { class: 'res-cv-wrap' }, rcv), h('div', {}, h('label', { class: 'small' }, 'Detail captured (resolution) ', resIn), h('label', { class: 'small' }, 'Enlarge on screen (magnification) ', magIn), rLbl)),
      Qc({ id: 'sz_res', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'In the demo, what happens if you enlarge the low-resolution image three times?', options: [{ t: 'The image gets bigger but no new detail appears – only the resolution setting reveals the folds', ok: true, fb: 'Correct – this is why electron microscopes (higher resolution) revealed sub-cellular structures that light microscopes could not.' }, { t: 'The folds appear because the image is bigger', ok: false, fb: 'Try it: the blocks get bigger, but the folds do not appear.' }, { t: 'The image becomes sharper', ok: false, fb: 'Enlarging cannot add detail.' }, { t: 'The real mitochondrion grows', ok: false, fb: 'No.' }] })),
    step(5, 'Recognise and interpret images',
      h('p', { class: 'small' }, 'Image labels used in Cellular Expedition: ', ...[['real', 'GENUINE LIGHT MICROGRAPH'], ['real', 'GENUINE ELECTRON MICROGRAPH'], ['real', 'FALSE-COLOUR ELECTRON MICROGRAPH'], ['sim', 'SIMULATED'], ['illus', 'ILLUSTRATIVE DIAGRAM']].map(([c, t]) => h('span', { class: `img-label ${c}` }, t)), '. ',
        'This version contains no genuine micrographs: none with a licence that could be verified was available, so every microscope image is SIMULATED (see docs/LIMITATIONS.md). Use the simulated images below, then compare with real micrographs from your teacher or textbook.'),
      thumbs,
      Qc({ id: 'sz_img', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'Which simulated image shows plant cells that can photosynthesise?', options: [{ t: 'Image R – box-shaped cells with walls and green chloroplasts', ok: true, fb: 'Correct – pondweed leaf cells.' }, { t: 'Image P – box-shaped cells with walls but no chloroplasts', ok: false, fb: 'Onion epidermis: plant cells, but no chloroplasts – not all plant cells have them.' }, { t: 'Image Q – irregular cells with no wall', ok: false, fb: 'Cheek cells are animal cells.' }, { t: 'Image S – small cells with dark chromosomes', ok: false, fb: 'Root tip cells: plant cells dividing by mitosis, with no chloroplasts.' }] }),
      Qc({ id: 'sz_img2', type: 'calc', ao: 'AO2', marks: 2, cmd: 'Calculate', prompt: 'Unfamiliar image: on a micrograph, a scale bar labelled 10 µm is 25 mm long. A cell on the same image is 60 mm long. Calculate the real length of the cell in µm.', answer: 24, unit: 'µm', solution: ['25 mm on the image represents 10 µm', 'So 60 mm represents 60 ÷ 25 × 10 = 24 µm', '(Or: magnification = 25 000 µm ÷ 10 µm = ×2500; real = 60 000 µm ÷ 2500 = 24 µm)'] })),
    step(6, 'How big is it really?', h('ul', { class: 'small' }, ...sizes.map(([k, d]) => h('li', {}, h('strong', {}, k + ': '), d))),
      h('p', { class: 'small' }, 'The scale bar in the 3D expeditions is drawn for the plane in focus. In a perspective view, objects nearer the camera look bigger and further ones look smaller, so the bar is only accurate for things at the focal plane.')),
    h('div', { class: 'row' }, completeBtn(app, 'size', () => ['sz_conv', 'sz_sf', 'sz_times', 'sz_area', 'sz_res', 'sz_img2'].every(id => store.answer(id)?.done) ? true : 'Answer the unit, standard form, “times larger”, estimation, resolution and scale-bar questions.')));
  openModal({ title: 'Investigation F: Cell size, estimation and resolution', wide: true, content: body });
  drawRes();
}
