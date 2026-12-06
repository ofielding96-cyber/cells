import { ScaleHud, LEVELS, openInspector } from './ui/scale.js';
import { FieldTasks } from './ui/fieldtasks.js';
import { EnvControls, openEvidence } from './ui/envctrl.js';
import { EXPEDITIONS, expeditionOf, LENGTHS, MISSIONS } from './content/expeditions.js';
import { h, openModal, modalOpen, toast } from './ui/dom.js';
import { STOPS, CHECKPOINTS, checkpointOf } from './content/stops.js';
import { STATIONS } from './content/stations.js';
import { HOTSPOTS } from './content/hotspots.js';
import { CHALLENGES } from './content/questions.js';
import { VOCAB } from './content/vocab.js';
import { Navigator } from './nav/navigator.js';
import { HotspotLayer } from './ui/hotspots.js';
import { renderQuestion } from './ui/quiz.js';
import { openJournal } from './ui/journal.js';
import { openInvestigation, openInvestigationMenu } from './ui/investigations.js';
import { openCertificate } from './ui/report.js';
import { computeProgress, evaluateBadges, checkpointStatus, BADGES, challengeDone, certificateReady } from './core/progress.js';
import { storageOK } from './core/state.js';
import { PATHWAYS, PATHWAY_IDS, pathwayOf, HOTSPOT_CLASS, CLS } from './content/curriculum.js';
import { t, setLang } from './i18n/strings.js';

const ENV_INFO = {
  lab: ['Research laboratory', 'Human scale · choose a bench'],
  tissue_animal: ['Animal tissue', 'Cheek epithelium · many similar cells'],
  animal: ['Animal cell', 'Eukaryotic cell'],
  tissue_plant: ['Plant tissue', 'Inside a leaf'],
  plant: ['Plant cell', 'Eukaryotic cell · leaf palisade cell'],
  colony: ['Bacterial colony', 'Prokaryotes on agar'],
  bacteria: ['Bacterial cell', 'Prokaryotic cell'],
  gallery: ['Specimen gallery', 'Specialised cells'],
  transport: ['Cell membrane', 'Transport in cells'],
  cellcycle: ['Dividing cell', 'Chromosomes and the cell cycle'],
  stem: ['Differentiation laboratory', 'Stem cells']
};
const SPEC_STOPS = { animal: ['animal', 'rbc'], plant: ['plant', 'chloro'], bacteria: ['bacterium', 'animal', 'plant'], spec: ['sperm', 'rbc', 'animal'] };

export class App {
  constructor({ renderer, scene, camera, world, settings, store, audio }) {
    Object.assign(this, { renderer, scene, camera, world, settings, store, audio });
    this.cardDef = null; this.fpsSamples = []; this.lowFpsWarned = false; this.transitioning = false;
  }

  init() {
    const s = this.settings, store = this.store;
    setLang(s.get('lang') || 'en-GB');
    this.applyDisplaySettings();
    this.nav = new Navigator({
      camera: this.camera, world: this.world, canvas: this.renderer.domElement, settings: s, stops: STOPS,
      hooks: {
        inputBlocked: () => modalOpen() || this.transitioning,
        onLockChange: (locked) => this.onLockChange(locked),
        toast: (m, k) => toast(m, k),
        onArrive: (i) => this.onArrive(i),
        onFlight: (on, st) => this.onFlight(on, st),
        onClick: (ndc) => this.onSceneClick(ndc),
        transition: (from, to, done) => this.miniaturise(from, to, done),
        isAvailable: () => true
      }
    });
    this.hotspots = new HotspotLayer({ world: this.world, camera: this.camera, layerEl: document.getElementById('hotspot-layer'), store, glowTex: this.world.glow, onOpen: (d) => this.openCard(d) });
    this.fieldTasks = new FieldTasks(this);
    this.scaleHud = new ScaleHud(this);
    this.envCtrl = new EnvControls(this);
    this.bindTopbar();
    this.bindKeys();
    store.on('change', () => this.onStoreChange());
    s.on('change', (k, v) => this.onSetting(k, v));
    this.applyUrl();
    let start = Math.min(STOPS.length - 1, store.data.lastStop || 0);
    if (this.urlStop != null) start = this.urlStop;
    this.nav.teleportToStop(start);
    this.currentStop = start;
    this.applyExpedition(false);
    this.applyEnrichment();
    this.renderNavbar(); this.renderPanel(); this.updateProgress();
    if (!storageOK) toast('Your browser is blocking local storage, so progress will not be saved after you close this page. Use “Export report” in the journal to keep your work.', 'warn', 9000);
    if (!store.data.introSeen || this.urlMission) this.openIntro();
  }

  /** ?mission=<id> starts a topic mission or length; ?stop=<id> starts at a location (useful for teachers' links) */
  applyUrl() {
    try {
      const p = new URLSearchParams(location.search);
      const m = p.get('mission');
      if (m && EXPEDITIONS[m]) { this.store.data.expedition = m; this.store.save(); this.urlMission = m; }
      const pw = p.get('pathway'); if (pw && PATHWAYS[pw]) { this.store.data.pathway = pw; this.store.save(); }
      const st = p.get('stop'), i = STOPS.findIndex(x => x.id === st);
      if (i >= 0) { this.urlStop = i; if (p.get('intro') === '0') { this.store.data.introSeen = true; this.urlMission = null; } }
    } catch (e) { /* ignore */ }
  }

  currentStopDef() { return STOPS[this.currentStop ?? this.nav.stopIndex]; }
  expedition() { return expeditionOf(this.store.data); }

  // ---------- events ----------
  onArrive(i) {
    const store = this.store;
    store.visit(i); store.data.lastStop = i; store.save();
    this.currentStop = i;
    this.renderNavbar(); this.renderPanel();
    this.envCtrl.mount(this.world.current, STOPS[i].id);
  }
  onFlight(on, st) { this.flying = on; this.flightTarget = st; this.renderNavbar(); }
  onLockChange(locked) {
    document.getElementById('crosshair').hidden = !locked;
    this.hotspots.setLocked(locked);
    if (!locked) document.getElementById('interact-prompt').hidden = true;
    this.renderNavbar();
  }
  onStoreChange() {
    this.updateProgress();
    const fresh = evaluateBadges(this.store);
    fresh.forEach(b => toast(h('span', {}, h('strong', {}, `Badge earned: ${b.name}`), h('br'), b.desc), 'badge', 6500));
    clearTimeout(this._rp); this._rp = setTimeout(() => { if (!this.panelBusy()) this.renderPanel(); }, 60);
  }
  panelBusy() { const p = document.getElementById('panel-left'), a = document.activeElement; return p && a && p.contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName); }
  onSetting(k, v) {
    if (['reducedMotion', 'largeText', 'dyslexia', 'highContrast'].includes(k)) this.applyDisplaySettings();
    if (k === 'showEnrichment') this.applyEnrichment();
    if (k === 'volume') this.audio.setVolume(v);
    if (k === 'lang') setLang(v);
    if (k === 'mouseLock' || k === 'moveSpeed') this.renderNavbar();
  }
  applyDisplaySettings() {
    const r = document.documentElement, s = this.settings;
    r.classList.toggle('large-text', !!s.get('largeText'));
    r.classList.toggle('dyslexia', !!s.get('dyslexia'));
    r.classList.toggle('reduce-motion', !!s.get('reducedMotion'));
    r.classList.toggle('high-contrast', !!s.get('highContrast'));
  }
  /** beyond-GCSE structures (ER, Golgi) and their hotspots can be hidden */
  applyEnrichment() {
    const on = !!this.settings.get('showEnrichment');
    this.hotspots.enrich = on;
    const a = this.world.envs.animal; if (a) a.set('enrich', on);
    this._enrichPending = !a;
  }

  /** click in the 3D view: lab benches, structure identification for field tasks */
  onSceneClick(ndc) {
    if (this.transitioning) return true;
    const hit = this.world.pick(ndc);
    if (!hit) return false;
    if (hit.station) { this.enterStation(hit.station); return true; }
    if (!hit.id) return false;
    const advanced = this.fieldTasks.onPick(hit.id);
    const stop = this.currentStopDef().id;
    const hs = HOTSPOTS.find(x => x.stop === stop && x.title.toLowerCase().startsWith(hit.id.toLowerCase().slice(0, 8)) && (!this.hotspots.idFilter || this.hotspots.idFilter.has(x.id)))
      || HOTSPOTS.find(x => x.stop === stop && x.vocab.some(v => v.toLowerCase() === hit.id.toLowerCase()));
    const name = hit.id[0].toUpperCase() + hit.id.slice(1);
    toast(h('span', {}, h('strong', {}, name), advanced ? ' – found ✓' : '', VOCAB[hit.id.toLowerCase()] ? h('span', { class: 'small' }, ' · ', VOCAB[hit.id.toLowerCase()]) : null,
      hs ? h('button', { class: 'btn small', style: { marginLeft: '8px' }, onclick: () => this.openCard(hs) }, 'Learn more') : null), 'info', 4000);
    return true;
  }

  // ---------- travel ----------
  travelTo(i) {
    if (this.transitioning) return;
    this.closeCard();
    if (this.nav.mode === 'guided' && STOPS[i].env === this.world.current?.id && !this.nav.flight) this.nav.goToStop(i, 'auto');
    else this.nav.goToStop(i, 'fade');
  }
  travelToId(id) { const i = STOPS.findIndex(s => s.id === id); if (i >= 0) this.travelTo(i); }
  enterStation(id) {
    const st = STATIONS.find(s => s.id === id); if (!st) return;
    if (st.inv && this.currentStopDef().id === st.enter) { this.openInv(st.inv); return; }
    this.travelToId(st.enter);
    if (st.inv) toast(`${st.name} bench: use “Start the investigation” in the Controls panel.`, 'info', 4500);
  }
  returnToLab() { this.travelToId('lab'); }
  openInv(id) { this.nav.exitLock(); openInvestigation(this, id); }

  /** the miniaturisation sequence between environments (a fade with a zoom cue; plain fade with reduced motion) */
  miniaturise(from, to, done) {
    if (this.transitioning) return;
    this.transitioning = true; this.closeCard();
    const el = document.getElementById('transition'), lbl = document.getElementById('transition-text'), sub = document.getElementById('transition-sub');
    const ORDER = ['lab', 'tissue', 'cell', 'organelle', 'molecular'];
    const dir = ORDER.indexOf(to.level) - ORDER.indexOf(from?.level || 'lab');
    lbl.textContent = to.env === 'lab' ? 'Returning to normal size…' : from?.env === 'lab' ? 'Miniaturising…' : dir > 0 ? 'Zooming in…' : dir < 0 ? 'Zooming out…' : 'Travelling…';
    sub.textContent = `${to.name} · ${LEVELS[to.level].name}`;
    const reduced = !!this.settings.get('reducedMotion');
    el.classList.toggle('zoom-in', dir >= 0 && to.env !== 'lab'); el.classList.toggle('zoom-out', !(dir >= 0 && to.env !== 'lab'));
    el.hidden = false; requestAnimationFrame(() => el.classList.add('on'));
    const half = reduced ? 260 : 650;
    setTimeout(() => {
      try { done(); if (this._enrichPending && to.env === 'animal') this.applyEnrichment(); } catch (e) { console.error(e); }
      setTimeout(() => { el.classList.remove('on'); setTimeout(() => { el.hidden = true; this.transitioning = false; }, reduced ? 200 : 450); }, reduced ? 60 : 250);
    }, half);
  }

  // ---------- top bar ----------
  bindTopbar() {
    const $ = (id) => document.getElementById(id);
    $('btn-panel').addEventListener('click', () => {
      const p = $('panel-left'); const c = p.classList.toggle('collapsed');
      $('btn-panel').setAttribute('aria-expanded', String(!c));
    });
    $('btn-stations').addEventListener('click', () => this.openStations());
    $('btn-journal').addEventListener('click', () => this.openJournal());
    $('btn-invest').addEventListener('click', () => { this.nav.exitLock(); openInvestigationMenu(this); });
    $('btn-exam').addEventListener('click', () => this.openJournal('exam'));
    $('btn-badges').addEventListener('click', () => this.openBadges());
    $('btn-settings').addEventListener('click', () => this.openSettings());
    $('btn-help').addEventListener('click', () => this.openHelp());
    $('btn-full').addEventListener('click', () => this.toggleFullscreen());
    $('btn-audio').addEventListener('click', () => this.toggleAudio());
    this.setAudioIcon(false);
  }
  toggleAudio() {
    const on = !this.audio.enabled;
    const ok = this.audio.setEnabled(on);
    if (!ok && on) { toast('Sound is not supported in this browser.', 'warn'); return; }
    this.settings.set('audio', on); this.setAudioIcon(on);
    toast(on ? 'Sound on: a gentle ambient hum. Use “Listen” on information cards for narration.' : 'Sound off.', 'info', 3000);
  }
  setAudioIcon(on) {
    const b = document.getElementById('btn-audio'); b.setAttribute('aria-pressed', String(on));
    document.getElementById('audio-icon').innerHTML = on
      ? '<svg class="ico" viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8a5 5 0 0 1 0 8M18.5 5.5a8.5 8.5 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2"/></svg>'
      : '<svg class="ico" viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="2"/></svg>';
  }
  toggleFullscreen() {
    const el = document.documentElement;
    try {
      if (!document.fullscreenElement) (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
      else (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } catch (e) { toast('Full screen is not available in this browser or frame.', 'warn'); }
  }

  bindKeys() {
    window.addEventListener('keydown', (e) => {
      const a = document.activeElement;
      if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT')) return;
      if (modalOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'KeyE' || (e.code === 'Enter' && this.nav.locked)) {
        if (this.nearStation) { e.preventDefault(); this.enterStation(this.nearStation.def.id); }
        else if (this.hotspots.target) { e.preventDefault(); this.nav.exitLock(); this.hotspots.openTarget(); }
      }
      else if (e.code === 'KeyH') this.openHelp();
      else if (e.code === 'KeyJ' && !e.repeat) { this.nav.exitLock(); this.openJournal(); }
      else if (e.code === 'KeyB' && !e.repeat) this.scaleHud.togglePause();
      else if (e.code === 'KeyT' && !e.repeat) this.openStations();
      else if (e.code === 'KeyQ' && !e.repeat) this.returnToLab();
      else if (e.code === 'KeyG' && !e.repeat) this.setMode(this.nav.mode === 'guided' ? 'free' : 'guided');
      else if (this.nav.mode === 'guided' && e.code === 'KeyN') this.next();
      else if (this.nav.mode === 'guided' && e.code === 'KeyP') this.prev();
      else if (e.code === 'Escape' && !this.nav.locked && this.cardDef) this.closeCard();
    });
  }

  // ---------- navbar ----------
  setMode(m) {
    if (m === 'free' && this.nav.mode !== 'free') toast(this.settings.get('mouseLock')
      ? 'Free exploration: click the view to lock the mouse, then use W A S D or the arrow keys to move. Press Esc to release the mouse.'
      : 'Free exploration: drag with the mouse to look, and use W A S D or the arrow keys to move.', 'info', 6000);
    this.nav.setMode(m); this.renderNavbar();
  }
  modeStops() { const ex = this.expedition(); return STOPS.map((s, i) => i).filter(i => !ex.stops || ex.stops.includes(STOPS[i].id)); }
  nextInMode(i) { const n = this.modeStops().find(k => k > i); return n === undefined ? null : n; }
  prevInMode(i) { const m = this.modeStops().filter(k => k < i); return m.length ? m[m.length - 1] : null; }
  inMode(i) { return this.modeStops().includes(i); }
  next() {
    if (this.nav.flight) { this.nav.skipFlight(); return; }
    const j = this.nextInMode(this.nav.stopIndex);
    if (j !== null) this.travelTo(j);
    else toast(h('span', {}, 'End of the guided route. Finish any investigations and exam practice, then write your summary in the journal. ', h('button', { class: 'btn small', onclick: () => this.openJournal('summary') }, 'Open summary')), 'info', 9000);
  }
  prev() { if (this.nav.flight) return; const j = this.prevInMode(this.nav.stopIndex); if (j !== null) this.travelTo(j); }
  setExpedition(id) {
    if (!EXPEDITIONS[id] || this.store.data.expedition === id) return;
    this.store.data.expedition = id; this.store.save();
    this.applyExpedition(true);
  }
  applyExpedition(announce) {
    const ex = this.expedition();
    this.hotspots.idFilter = ex.hotspots || ex.stops ? new Set(HOTSPOTS.filter(x => (!ex.hotspots || ex.hotspots.includes(x.id)) || (ex.stops && !ex.stops.includes(x.stop))).map(x => x.id)) : null;
    this.fieldTasks.include = new Set(ex.fieldTasks);
    if (announce) {
      toast(`${ex.name} (${ex.time}): ${ex.desc}`, 'info', 6500);
      this.store.change('expedition');
      this.renderNavbar(); this.renderPanel();
    }
  }

  renderNavbar() {
    const bar = document.getElementById('navbar'); bar.innerHTML = '';
    const mode = this.nav.mode;
    bar.append(h('div', { class: 'seg', role: 'group', 'aria-label': 'Exploration mode' },
      h('button', { 'aria-pressed': String(mode === 'guided'), onclick: () => this.setMode('guided'), title: 'Guided route (G)' }, t('nav.guided')),
      h('button', { 'aria-pressed': String(mode === 'free'), onclick: () => this.setMode('free'), title: 'Free exploration (G)' }, t('nav.free'))));
    const st = this.currentStopDef();
    if (mode === 'guided') {
      const i = this.nav.stopIndex;
      const ms = this.modeStops(), nj = this.nextInMode(i), nextSt = nj !== null ? STOPS[nj] : null, pos = ms.indexOf(i);
      bar.append(
        h('button', { class: 'btn', onclick: () => this.prev(), disabled: this.prevInMode(i) === null || this.flying, title: 'Previous stop (P)' }, t('nav.prev')),
        h('div', { class: 'nav-stop' }, this.flying
          ? [h('strong', {}, `Travelling to ${this.flightTarget?.name || ''}…`), h('span', {}, '')]
          : [h('strong', {}, pos >= 0 ? `Stop ${pos + 1} of ${ms.length}: ${st.name}` : `${st.name} (extra stop)`), h('span', {}, `${this.expedition().name} · drag or use the arrow keys to look around`)]),
        h('button', { class: 'btn primary', onclick: () => this.next(), title: this.flying ? 'Skip the journey' : 'Next stop (N)' }, this.flying ? t('nav.skip') : (nextSt ? `Next: ${nextSt.name} ▶` : 'Finish ▶')));
    } else {
      const ctr = h('div', { class: 'free-ctrls' });
      if (this.settings.get('mouseLock')) ctr.append(h('button', { class: 'btn primary', onclick: () => this.nav.requestLock() }, this.nav.locked ? 'Mouse locked (Esc to release)' : 'Lock mouse to look'));
      const speed = h('input', { type: 'range', min: 1, max: 10, step: 0.5, value: this.settings.get('moveSpeed'), 'aria-label': 'Movement speed' });
      speed.addEventListener('input', () => this.settings.set('moveSpeed', Number(speed.value)));
      ctr.append(h('label', {}, 'Speed', speed),
        h('button', { class: 'btn', onclick: () => this.nav.resetPosition(), title: 'Return to the nearest viewpoint' }, 'Reset position'),
        h('span', { class: 'keyhint' }, h('kbd', {}, 'W'), h('kbd', {}, 'A'), h('kbd', {}, 'S'), h('kbd', {}, 'D'), ' / arrows move', this.world.current?.walk ? '' : [' · ', h('kbd', {}, 'R'), h('kbd', {}, 'F'), ' up/down'], ' · ', h('kbd', {}, 'E'), ' examine'));
      bar.append(ctr);
    }
    if (st.env !== 'lab') bar.append(h('button', { class: 'btn', onclick: () => this.returnToLab(), title: 'Return to the laboratory (Q). Your progress is kept.' }, '⌂ ' + t('nav.lab')));
    else bar.append(h('button', { class: 'btn', onclick: () => this.openStations(), title: 'Stations menu (T)' }, '☰ Stations'));
  }

  // ---------- checkpoint panel ----------
  renderPanel() {
    const p = document.getElementById('panel-left'); if (!p) return;
    const st = this.currentStopDef(), cp = checkpointOf(st.id);
    const d = this.store.data, stat = checkpointStatus(d, cp.id), exp = this.expedition();
    p.innerHTML = '';
    p.append(
      h('div', { class: 'panel-head' }, h('span', { class: 'cp-kicker' }, `Checkpoint ${cp.n} of ${CHECKPOINTS.length} · ${cp.area} · spec ${cp.spec}`)),
      h('h2', { class: 'cp-title' }, cp.title),
      h('p', { class: 'cp-brief' }, cp.brief),
      h('p', { class: 'cp-focus' }, h('strong', {}, 'Focus: '), cp.focus));
    const ch = CHALLENGES[cp.id] || [];
    const chDone = challengeDone(d, cp.id);
    p.append(h('ul', { class: 'checklist' },
      h('li', { class: stat.visited ? 'done' : '' }, h('span', { class: 'tick' }, stat.visited ? '✓' : ''), `Visit ${cp.stops.length > 1 ? 'each location' : 'this location'}`),
      h('li', { class: stat.found === stat.total ? 'done' : '' }, h('span', { class: 'tick' }, stat.found === stat.total ? '✓' : ''), `Discover hotspots (${stat.found}/${stat.total})`),
      ch.length ? h('li', { class: chDone ? 'done' : '' }, h('span', { class: 'tick' }, chDone ? '✓' : ''), `Checkpoint challenge (${ch.filter(q => d.answers[q.id]?.done).length}/${ch.length})${exp.challenges ? '' : ' – optional here'}`) : null));
    const btns = h('div', { class: 'btn-col' });
    if (ch.length) btns.append(h('button', { class: 'btn primary', onclick: () => this.openChallenge(cp.id) }, chDone ? t('panel.review') : t('panel.challenge')));
    btns.append(h('button', { class: 'btn', onclick: () => this.openJournal('observations') }, t('panel.observe')));
    if (cp.id === 'lab') btns.append(h('button', { class: 'btn', onclick: () => this.openStations() }, 'Stations menu'));
    if (cp.investigation) btns.append(h('button', { class: 'btn', onclick: () => this.openInv(cp.investigation) }, `Investigation: ${cp.title.replace(/ \(.*\)/, '')}${exp.investigations.includes(cp.investigation) ? '' : ' (optional)'}`));
    if (cp.id === 'osmo' || cp.id === 'transport') btns.append(h('button', { class: 'btn', onclick: () => this.openInv('sav') }, `Surface area : volume${exp.investigations.includes('sav') ? '' : ' (optional)'}`));
    if (cp.id === 'microbio' || cp.id === 'bacteria') btns.append(h('button', { class: 'btn', onclick: () => this.openInv('growth') }, `Bacterial growth model${exp.investigations.includes('growth') ? '' : ' (optional)'}`));
    if (SPEC_STOPS[cp.id]) btns.append(h('button', { class: 'btn', onclick: () => openInspector(this, SPEC_STOPS[cp.id]) }, 'Specimen inspector'));
    if (cp.id === 'stem') btns.append(h('button', { class: 'btn', onclick: () => openEvidence(this) }, 'Evidence cards'));
    p.append(btns);
    const ft = h('div', { class: 'ft-wrap' }); this.fieldTasks.mount(ft, st.id); if (ft.childNodes.length) p.append(ft);
    const det = h('details', { class: 'more' }, h('summary', {}, 'All locations'));
    const list = h('ul', { class: 'cp-list' });
    STOPS.forEach((s2, j) => {
      const c2 = checkpointOf(s2.id), st2 = checkpointStatus(d, c2.id), visited = !!d.visited[j], cur = j === this.currentStop;
      list.append(h('li', {}, h('button', {
        class: `${cur ? 'current' : ''} ${st2.complete ? 'complete' : visited ? 'visited' : ''} ${this.inMode(j) ? '' : 'extra'}`,
        onclick: () => this.travelTo(j), 'aria-label': `${s2.name}${st2.complete ? ' – checkpoint complete' : visited ? ' – visited' : ''}${this.inMode(j) ? '' : ' – not in this route'}`, 'aria-current': cur ? 'location' : null
      }, h('span', { class: 'cp-n' }, st2.complete ? '✓' : c2.n), s2.name, h('span', { class: 'cp-meta' }, !this.inMode(j) ? 'extra' : visited ? 'visited' : ''))));
    });
    det.append(list); p.append(det);
  }

  updateProgress() {
    const pr = computeProgress(this.store.data);
    document.getElementById('progress-fill').style.width = pr.pct + '%';
    document.getElementById('progress-pct').textContent = pr.pct + '%';
    const bar = document.querySelector('.progress'), pw = pathwayOf(this.store.data);
    bar.setAttribute('aria-valuenow', pr.pct);
    bar.title = `${pw.name}: GCSE progress ${pr.pct}%` + (pw.enrichment ? ` · Enrichment explored: ${pr.enrichment.found} of ${pr.enrichment.total} (not part of the GCSE percentage)` : '');
    bar.setAttribute('aria-label', bar.title);
  }
  setPathway(id) {
    if (!PATHWAYS[id] || this.store.data.pathway === id) return;
    this.store.data.pathway = id; this.store.save(); this.store.change && this.store.change('pathway');
    this.renderPanel(); this.updateProgress();
    toast(`Pathway: ${PATHWAYS[id].name}. ${id === 'foundation' ? 'Higher Tier-only items are now optional.' : id === 'advanced' ? 'Enrichment is tracked separately from your GCSE progress.' : ''}`, 'info', 4500);
  }

  // ---------- hotspot card ----------
  openCard(def) {
    this.nav.exitLock();
    const card = document.getElementById('card');
    if (this.store.discover(def.id)) toast(`New discovery: ${def.title}`, 'info', 2500);
    this.cardDef = def;
    card.innerHTML = '';
    const cp = checkpointOf(def.stop);
    const speakText = `${def.title}. ${def.narr || def.text} ${def.sf} ${def.misconception ? 'Common misconception: ' + def.misconception : ''}`;
    const listen = h('button', { class: 'btn small', onclick: () => {
      if (!this.audio.speechOK) { toast('Narration is not supported in this browser.', 'warn'); return; }
      if (listen.dataset.on === '1') { this.audio.stopSpeech(); listen.dataset.on = '0'; listen.textContent = t('card.listen'); return; }
      listen.dataset.on = '1'; listen.textContent = t('card.stop');
      this.audio.speak(speakText, () => { listen.dataset.on = '0'; listen.textContent = t('card.listen'); });
    } }, t('card.listen'));
    const top = h('div', { class: 'card-top' },
      h('div', {}, h('span', { class: 'tag' }, `Checkpoint ${cp.n}`),
        ...cardTags(def)),
      h('button', { class: 'icon-btn', 'aria-label': 'Close information card', onclick: () => this.closeCard() }, '✕'));
    const q = def.q ? { id: def.id + '_q', ao: def.q.ao || (def.q.type === 'short' ? 'AO2' : 'AO1'), ...def.q,
      marks: def.q.marks || (def.q.type === 'short' ? (Number((def.q.prompt.match(/\((\d) marks?\)/) || [])[1]) || Math.min(3, def.q.points.length)) : 1) } : null;
    card.append(...[top, h('h2', { tabindex: '-1', id: 'card-title' }, def.title),
      h('div', { class: 'row' }, listen),
      objectivesSec(def),
      h('div', { class: 'card-sec' }, h('h4', {}, t('card.what')), h('p', {}, def.text)),
      h('div', { class: 'card-sec sf' }, h('h4', {}, t('card.sf')), h('p', {}, def.sf)),
      h('div', { class: 'card-sec' }, h('h4', {}, t('card.vocab')), h('div', { class: 'vocab' }, def.vocab.map(v => h('span', { tabindex: '0', title: VOCAB[v] || VOCAB[v.toLowerCase()] || '' }, v)))),
      def.misconception ? h('div', { class: 'card-sec misc' }, h('h4', {}, t('card.misc')), h('p', {}, def.misconception)) : null,
      q ? h('div', { class: 'card-sec' }, h('h4', {}, t('card.check')), renderQuestion(q, this.store, { compact: true })) : null].filter(Boolean));
    card.hidden = false;
    card.querySelector('#card-title').focus();
    if (this.settings.get('autoNarrate') && this.audio.speechOK) listen.click();
  }
  closeCard() { const c = document.getElementById('card'); if (c.hidden) return; c.hidden = true; this.cardDef = null; this.audio.stopSpeech(); this.renderer.domElement.focus(); }

  // ---------- modals ----------
  openStations() {
    this.nav.exitLock();
    let m;
    const ex = this.expedition();
    const items = STATIONS.map(st => {
      const cp = checkpointOf(st.enter), stat = checkpointStatus(this.store.data, cp.id), inRoute = !ex.stops || ex.stops.includes(st.enter);
      return h('button', { class: 'station-btn', onclick: () => { m.close(); this.enterStation(st.id); } },
        h('span', { class: 'st-icon', 'aria-hidden': 'true' }, st.icon),
        h('span', {}, h('strong', {}, st.name, stat.complete ? ' ✓' : ''), h('br'), h('span', { class: 'small muted' }, `${st.sub} · spec ${st.spec}${inRoute ? '' : ' · not in this route'}`)));
    });
    m = openModal({ title: 'Laboratory stations', content: h('div', {},
      h('p', { class: 'muted small' }, 'Each bench in the laboratory leads to a part of cell biology. Choose one to travel there. Your progress is always kept, and you can return to the lab at any time (Q).'),
      h('div', { class: 'station-grid' }, items),
      h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => { m.close(); this.returnToLab(); } }, '⌂ Go to the centre of the lab'))) });
  }
  openChallenge(cpId) {
    this.nav.exitLock();
    const cp = CHECKPOINTS.find(c => c.id === cpId);
    const wrap = h('div', {}, h('p', { class: 'muted' }, 'Answer each question. You get feedback straight away and can try again – understanding matters more than speed.'));
    (CHALLENGES[cpId] || []).forEach(q => wrap.append(renderQuestion(q, this.store, {})));
    openModal({ title: `Checkpoint ${cp.n} challenge: ${cp.title}`, content: wrap });
  }
  openJournal(tab) { this.nav.exitLock(); openJournal(this, tab); }

  openBadges() {
    this.nav.exitLock();
    const d = this.store.data;
    const grid = h('div', { class: 'badge-grid' }, BADGES.map(b => h('div', { class: `badge ${d.badges[b.id] ? 'earned' : ''}` },
      h('div', { class: 'b-icon', 'aria-hidden': 'true' }, b.icon),
      h('div', {}, h('h4', {}, b.name, d.badges[b.id] ? ' ✓ earned' : ''), h('p', { class: 'small muted', style: { margin: 0 } }, b.desc)))));
    const cert = certificateReady(d);
    openModal({ title: 'Badges & certificate', content: h('div', {}, h('p', { class: 'muted' }, 'Badges reward understanding – correct answers and completed tasks – not speed.'), grid,
      h('h3', {}, 'Expedition completion certificate'),
      cert.ready ? h('p', {}, 'You have completed the expedition!') : h('div', {}, h('p', {}, `Still to do for the ${cert.mode.name} route:`), h('ul', { class: 'small' }, cert.missing.slice(0, 12).map(m => h('li', {}, m)), cert.missing.length > 12 ? h('li', {}, `…and ${cert.missing.length - 12} more`) : null)),
      h('button', { class: 'btn primary', disabled: !cert.ready, onclick: () => openCertificate(this) }, 'View certificate')) });
  }

  openHelp() {
    this.nav.exitLock();
    const row = (k, tx) => h('tr', {}, h('td', {}, k), h('td', {}, tx));
    openModal({ title: 'Help & controls', content: h('div', {},
      h('h3', {}, 'Your mission'),
      h('p', {}, 'Start in the research laboratory. Each bench takes you into a different part of cell biology: you are “miniaturised” to explore tissues, cells, organelles and molecules, and can return to the lab at any time without losing progress.'),
      h('h3', {}, 'Controls'),
      h('table', { class: 'compare' }, h('tbody', {},
        row('Guided route', 'Next / Previous buttons, or N and P. Drag the view or use the arrow keys (or I J K L) to look around.'),
        row('Free exploration', 'W A S D or arrow keys to move; inside cells R / Space up and F / C down; hold Shift to go faster. Solid structures such as the nucleus cannot be passed through.'),
        row('Looking around', 'Drag with the mouse, or turn on mouse lock in Settings (Esc releases it).'),
        row('Hotspots', 'Select a glowing marker (Tab also reaches them). With the mouse locked, aim at one and press E.'),
        row('Identify structures', 'Click a structure in the 3D view to name it (field tasks use this). Every field task has a keyboard alternative list.'),
        row('Scale', 'Use the Scale steps (top right) to zoom between tissue, cell, organelle and molecular levels. A scale bar is shown only where the view is calibrated.'),
        row('Other keys', 'G switch mode · T stations · Q return to lab · J journal · H help · B pause or resume the biology · Esc close a panel.'))),
      h('h3', {}, 'Reading what you see'),
      h('ul', {},
        h('li', {}, '3D models are ILLUSTRATIVE models based on scientific evidence. Where a view is calibrated, a scale bar shows real size; otherwise the scale panel says what is enlarged.'),
        h('li', {}, 'Microscope views in the investigations are SIMULATED images generated by the program, not real micrographs.'),
        h('li', {}, 'Molecules in the membrane model are hugely enlarged symbols, and there are far fewer than in a real cell.'),
        h('li', {}, 'Items tagged “Beyond GCSE” give extra detail that you do not need for the exam; items tagged “Higher Tier” are only for Higher Tier.')),
      h('h3', {}, 'Saving'),
      h('p', {}, 'Progress saves automatically in this browser on this device. Use the journal’s “Summary & export” tab to print or download your report.'),
      h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => this.openIntro() }, 'Show the mission briefing again'))) });
  }

  openSettings() {
    this.nav.exitLock();
    const s = this.settings;
    const toggle = (key, label, hint) => {
      const cb = h('input', { type: 'checkbox', class: 'switch', id: 'set-' + key }); cb.checked = !!s.get(key);
      cb.addEventListener('change', () => s.set(key, cb.checked));
      return h('div', { class: 'set-row' }, h('label', { for: 'set-' + key }, label, hint ? h('small', {}, hint) : null), cb);
    };
    const range = (key, label, min, max, step, fmt = (v) => v) => {
      const out = h('span', { class: 'muted' }, fmt(s.get(key)));
      const r = h('input', { type: 'range', min, max, step, value: s.get(key), id: 'set-' + key });
      r.addEventListener('input', () => { s.set(key, Number(r.value)); out.textContent = fmt(Number(r.value)); });
      return h('div', { class: 'set-row' }, h('label', { for: 'set-' + key }, label, h('small', {}, out)), r);
    };
    const expSel = h('select', { id: 'set-exp' },
      h('optgroup', { label: 'Expedition length' }, LENGTHS.map(id => h('option', { value: id }, `${EXPEDITIONS[id].name} (${EXPEDITIONS[id].time})`))),
      h('optgroup', { label: 'Topic missions' }, MISSIONS.map(id => h('option', { value: id }, `${EXPEDITIONS[id].name} (${EXPEDITIONS[id].time})`))));
    expSel.value = this.expedition().id;
    expSel.addEventListener('change', () => this.setExpedition(expSel.value));
    const pwSel = h('select', { id: 'set-pathway' }, PATHWAY_IDS.map(id => h('option', { value: id }, PATHWAYS[id].name)));
    pwSel.value = pathwayOf(this.store.data).id;
    pwSel.addEventListener('change', () => this.setPathway(pwSel.value));
    const reloadBtn = h('button', { class: 'btn primary', hidden: true, onclick: () => location.reload() }, 'Reload now');
    const qual = h('select', { id: 'set-quality' }, ...[['auto', 'Automatic'], ['high', 'High'], ['low', 'Low (older laptops)']].map(([v, tx]) => h('option', { value: v }, tx)));
    qual.value = s.get('quality');
    qual.addEventListener('change', () => { s.set('quality', qual.value); toast('Graphics quality changes after the page reloads – your progress is saved.', 'info'); reloadBtn.hidden = false; });
    const name = h('input', { type: 'text', id: 'set-name', value: this.store.data.name || '', maxlength: 60, placeholder: 'Your name (for the certificate)', class: 'text-in' });
    name.addEventListener('input', () => { this.store.data.name = name.value; this.store.save(); });
    openModal({ title: 'Settings', content: h('div', { class: 'settings-grid' },
      h('div', { class: 'set-row' }, h('label', { for: 'set-pathway' }, 'Curriculum pathway', h('small', {}, 'Decides which items count towards your GCSE progress. All environments stay open on every pathway.')), pwSel),
      h('div', { class: 'set-row' }, h('label', { for: 'set-exp' }, 'Expedition or mission', h('small', {}, 'Your progress is kept when you switch.')), expSel),
      h('div', { class: 'set-row' }, h('label', { for: 'set-quality' }, 'Graphics quality', h('small', {}, `Currently running: ${this.world.qualityName}. Low reduces particle counts, detail and resolution.`)), h('div', {}, qual, reloadBtn)),
      toggle('reducedMotion', 'Reduced motion', 'Fades instead of flights and zooms.'),
      toggle('mouseLock', 'Use mouse lock in free exploration', 'When on, clicking the view locks the mouse (Esc releases it). When off, drag to look.'),
      range('sensitivity', 'Look sensitivity', 0.3, 2.5, 0.1, v => v.toFixed(1) + '×'),
      toggle('invertY', 'Invert vertical look'),
      range('moveSpeed', 'Movement speed (free exploration)', 1, 10, 0.5),
      range('flightSpeed', 'Guided travel speed', 4, 16, 1),
      range('bioSpeed', 'Speed of the biology (moving particles, cell cycle)', 0.25, 2, 0.25, v => v + '×'),
      toggle('showEnrichment', 'Show Beyond GCSE structures', 'Endoplasmic reticulum, Golgi apparatus and their hotspots.'),
      range('volume', 'Sound volume', 0, 1, 0.05, v => Math.round(v * 100) + '%'),
      toggle('autoNarrate', 'Read information cards aloud automatically', 'Uses your browser’s built-in voice.'),
      range('speechRate', 'Narration speed', 0.6, 1.4, 0.05, v => v.toFixed(2) + '×'),
      toggle('largeText', 'Larger text'),
      toggle('highContrast', 'High contrast', 'Stronger outlines and text contrast in panels and markers.'),
      toggle('dyslexia', 'Dyslexia-friendly display', 'Wider letter and line spacing, cream-tinted panels.'),
      toggle('syllables', 'Show syllables in the vocabulary list'),
      toggle('wordParts', 'Show word parts in the vocabulary list'),
      h('div', { class: 'set-row' }, h('label', { for: 'set-name' }, 'Name for certificate & report', h('small', {}, 'Stored only in this browser.')), name),
      h('div', { class: 'set-row' }, h('span', {}, 'Reset all progress', h('small', {}, 'Deletes discoveries, answers and journal entries in this browser.')),
        h('button', { class: 'btn', onclick: () => { if (confirm('Delete all expedition progress on this device? This cannot be undone.')) { this.store.reset(); location.reload(); } } }, 'Reset…'))) });
  }

  openIntro() {
    this.nav.exitLock();
    const name = h('input', { type: 'text', value: this.store.data.name || '', maxlength: 60, 'aria-label': 'Your name (optional)', placeholder: 'Your name (optional, for your certificate)', class: 'text-in' });
    let m;
    const opt = (ex) => h('label', { class: 'exp-opt' },
      h('input', { type: 'radio', name: 'exp', value: ex.id, checked: this.expedition().id === ex.id }),
      h('span', {}, h('strong', {}, `${ex.name} `), h('span', { class: 'muted small' }, ex.time), h('br'), h('span', { class: 'small' }, ex.desc)));
    const exSel = h('div', { class: 'exp-choice', role: 'radiogroup', 'aria-label': 'Expedition length' }, LENGTHS.map(id => opt(EXPEDITIONS[id])));
    const curPw = pathwayOf(this.store.data).id;
    const pwSel = h('div', { class: 'exp-choice', role: 'radiogroup', 'aria-label': 'Curriculum pathway' }, PATHWAY_IDS.map(id => h('label', { class: 'exp-opt' },
      h('input', { type: 'radio', name: 'pathway', value: id, checked: curPw === id }),
      h('span', {}, h('strong', {}, PATHWAYS[id].name), h('br'), h('span', { class: 'small' }, PATHWAYS[id].desc)))));
    const misSel = h('details', { class: 'more', open: EXPEDITIONS[this.expedition().id].kind === 'mission' }, h('summary', {}, 'Or choose a topic mission'),
      h('div', { class: 'exp-choice', role: 'radiogroup', 'aria-label': 'Topic mission' }, MISSIONS.map(id => opt(EXPEDITIONS[id]))));
    const go = (mode) => {
      this.store.data.name = name.value; this.store.data.introSeen = true;
      this.store.data.expedition = m.el.querySelector('input[name=exp]:checked')?.value || 'core';
      this.store.data.pathway = m.el.querySelector('input[name=pathway]:checked')?.value || 'higher'; this.store.save(); this.applyExpedition(false);
      m.close(); this.setMode(mode);
      if (!this.inMode(this.nav.stopIndex)) this.travelTo(this.modeStops()[0]);
      this.renderPanel(); this.renderNavbar(); this.updateProgress();
      if (mode === 'guided') toast('Press “Next” to follow the route, or choose a bench. Select glowing markers to investigate.', 'info', 6000);
    };
    m = openModal({ title: 'Cellular Expedition: Beyond the Microscope', content: h('div', {},
      h('div', { class: 'intro-hero' },
        h('p', { style: { margin: 0, fontSize: '1.1rem' } }, h('strong', {}, 'Mission briefing. '), 'You are a research scientist in a cell biology laboratory. Each bench is a gateway: step up to it and you will be miniaturised to explore tissues, cells, organelles and molecules.'),
        h('p', {}, 'Your task: find out how cells are built and how their structures relate to their functions, how cells divide and specialise, and how substances move into and out of them.')),
      h('ul', {},
        h('li', {}, 'Explore animal, plant and bacterial cells, a gallery of specialised cells, a dividing cell, a stem cell laboratory and a cell membrane at molecular scale.'),
        h('li', {}, 'Use the scale steps to zoom between tissue, cell, organelle and molecular levels – and compare real sizes.'),
        h('li', {}, 'Complete field tasks in the 3D scene and the three required practicals: microscopy, osmosis and microbiology (all virtual).'),
        h('li', {}, 'Record everything in your field journal, practise exam questions and earn badges for understanding.')),
      name,
      h('h3', { style: { margin: '14px 0 6px' } }, 'Choose your pathway'), pwSel,
      h('h3', { style: { margin: '14px 0 6px' } }, 'Choose your expedition length'), exSel, misSel,
      h('div', { class: 'intro-modes' },
        h('button', { class: 'mode-card', onclick: () => go('guided') }, h('strong', {}, 'Guided route →'), 'Travel between locations with Next and Previous. Look around and investigate at each one. Recommended first.'),
        h('button', { class: 'mode-card', onclick: () => go('free') }, h('strong', {}, 'Free exploration →'), 'Walk around the lab and fly inside cells with the keyboard and mouse.')),
      h('p', { class: 'small muted' }, 'Comfort: if motion makes you feel unwell, turn on “Reduced motion” in Settings. 3D models are illustrative; the scale panel tells you what is calibrated.')),
      onClose: () => { this.store.data.introSeen = true; this.store.save(); } });
  }

  // ---------- frame ----------
  fitLayout(time) {
    if (time - (this._fitT ?? -1) < 0.3) return; this._fitT = time;
    const $ = (id) => document.getElementById(id), vis = (el) => el && !el.hidden && el.offsetParent !== null;
    const panel = $('panel-left'), nav = $('navbar');
    const pOn = vis(panel), pr = pOn ? panel.getBoundingClientRect() : null;
    let lim = Infinity;
    // keep the checkpoint panel clear of the scale HUD and (on narrow screens) the navbar below it
    for (const el of [nav, $('scale-hud')]) { if (!pOn || !vis(el)) continue; const r = el.getBoundingClientRect(); if (r.left < pr.right + 8 && r.right > pr.left - 8) lim = Math.min(lim, r.top - 10 - pr.top); }
    const ph = lim < Infinity ? Math.max(140, Math.floor(lim)) + 'px' : '';
    if (panel.style.getPropertyValue('--panel-max') !== ph) { if (ph) panel.style.setProperty('--panel-max', ph); else panel.style.removeProperty('--panel-max'); }
  }

  /** in the lab in free mode: the bench you are standing at */
  updateStationProximity() {
    const env = this.world.current;
    if (!env || env.id !== 'lab' || this.nav.mode !== 'free') { this.nearStation = null; return; }
    let best = null, bd = 2.4;
    env.stations.forEach(s => { const d = s.stand.distanceTo(this.camera.position); if (d < bd) { bd = d; best = s; } });
    this.nearStation = best;
  }

  frame(dt, time) {
    this.nav.update(dt);
    const bs = Number(this.settings.get('bioSpeed')) || 1;
    this._bioT = (this._bioT ?? time) + dt * bs;
    this.world.update(dt * bs, this._bioT);
    const target = this.hotspots.update(time);
    this.fieldTasks.update(dt);
    this.scaleHud.update();
    this.envCtrl.update();
    this.updateStationProximity();
    const prompt = document.getElementById('interact-prompt');
    const msg = this.nearStation ? `Press E to use the ${this.nearStation.def.name} bench` : (this.nav.locked && target) ? `Press E to examine: ${target.def.title}` : '';
    if (msg) { if (prompt.hidden || prompt.textContent !== msg) { prompt.hidden = false; prompt.textContent = msg; } }
    else if (!prompt.hidden) prompt.hidden = true;
    this.fitLayout(time);
    const env = this.world.current;
    if (env && (env.id !== this.lastEnv || this.currentStop !== this.lastStopShown)) {
      this.lastEnv = env.id; this.lastStopShown = this.currentStop;
      const [nm, role] = ENV_INFO[env.id] || ['', ''];
      document.getElementById('loc-name').textContent = nm;
      document.getElementById('loc-role').textContent = role;
      document.getElementById('loc-level').textContent = LEVELS[this.currentStopDef().level]?.short || '';
      this.envCtrl.mount(env, this.currentStopDef().id);
      this.renderNavbar();
    }
    this.audio.update(env?.id, dt);
    if (dt > 0) {
      this.fpsSamples.push(1 / dt); if (this.fpsSamples.length > 240) this.fpsSamples.shift();
      if (!this.lowFpsWarned && this.world.qualityName === 'high' && this.fpsSamples.length === 240) {
        const avg = this.fpsSamples.reduce((a, b) => a + b, 0) / 240;
        if (avg < 24) {
          this.lowFpsWarned = true;
          toast(h('span', {}, 'Running slowly? ', h('button', { class: 'btn small', onclick: () => { this.settings.set('quality', 'low'); location.reload(); } }, 'Switch to low graphics')), 'warn', 12000);
        }
      }
    }
  }
}

/** classification tags for a hotspot card: GCSE content is never hidden behind an "enrichment" label */
function cardTags(def) {
  const c = HOTSPOT_CLASS[def.id]; if (!c) return [];
  const set = new Set(c.obj.map(o => o[0]));
  const gcse = set.has('core') || set.has('ht');
  return [
    gcse ? h('span', { class: 'tag gcse', title: 'Contains examinable content for AQA GCSE Biology 8461' }, t('card.gcse')) : h('span', { class: 'tag ext', title: 'Optional: this card has no compulsory GCSE content for this section' }, 'Optional'),
    set.has('ht') ? h('span', { class: 'tag ht', title: 'Higher Tier only' }, t('card.ht')) : null,
    c.bio ? h('span', { class: 'tag bio', title: 'Separate Biology only (not in Combined Science); examined at both tiers' }, 'Biology only') : null,
    set.has('beyond') ? h('span', { class: 'tag ext', title: 'Some names or detail on this card go beyond the GCSE specification' }, t('card.ext')) : null,
    h('span', { class: 'tag', title: 'AQA 8461 specification reference' }, `Spec ${c.spec}`)].filter(Boolean);
}
/** what this card asks you to know, each objective with its curriculum class */
function objectivesSec(def) {
  const c = HOTSPOT_CLASS[def.id]; if (!c) return null;
  return h('div', { class: 'card-sec objectives' }, h('h4', {}, 'What you need to know'),
    h('ul', { class: 'obj-list' }, c.obj.map(([k, txt]) => h('li', { class: 'obj-' + k }, h('span', { class: 'tag obj-tag ' + k, title: CLS[k].desc }, CLS[k].short), ' ', txt))));
}
