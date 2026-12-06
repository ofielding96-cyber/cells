import * as THREE from 'three';
import { makeEnv, vp, addLights, clampBox } from '../envkit.js';
import { bioMat } from '../materials.js';
import { V, bilayer, channelProtein, carrierProtein, mitochondrion, rng } from '../parts.js';

// Molecular-level membrane. Illustrative: particles are drawn hugely enlarged and far fewer than real.
// Above the membrane (+y) = outside the cell; below (−y) = cytoplasm.
// The detailed phospholipid bilayer is beyond GCSE: at GCSE the membrane is a partially permeable barrier.
//
// The particle model is a genuine random walk: every particle moves randomly; net movement emerges
// from the difference in numbers on each side (nothing "chooses" to move to the lower concentration).
const W = 36, D = 20, TOP = 13, BOT = -13;

export function buildTransport(ctx) {
  const { q } = ctx, rand = rng(707);
  const env = makeEnv('transport', { unitUm: null, fog: { color: 0x0f1d2a, density: 0.012 } });
  const G = env.group;
  addLights(G, { sky: 0xeaf6ff, ground: 0x203040, hemi: 1.3, key: 1.4 });
  // compartments: faint boxes so pupils see the two regions
  const boxMat = new THREE.LineBasicMaterial({ color: 0x4fd1c5, transparent: true, opacity: 0.25 });
  const edge = (y0, y1) => { const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(W, y1 - y0, D)), boxMat); e.position.y = (y0 + y1) / 2; e.userData.noPick = true; G.add(e); };
  edge(0, TOP); edge(BOT, 0);
  const chanPos = [V(-10, 0, -3), V(9, 0, 4)], pumpPos = [V(-4, 0, 5), V(5, 0, -5), V(13, 0, -2)];
  const holes = [...chanPos, ...pumpPos].map(p => ({ x: p.x, z: p.z, r: 1.8 }));
  const mem = bilayer(W, D, { t: 2, spacing: q >= 1 ? 0.62 : 0.85, holes });
  G.add(mem.group);
  const membraneGroup = mem.group;
  const channels = chanPos.map(p => { const c = channelProtein(1.45, 2.8, 0x7c5cf0); c.position.copy(p); G.add(c); return c; });
  const pumps = pumpPos.map(p => { const c = carrierProtein(1.6, 4.9, 0xe07a2e); c.position.copy(p); G.add(c); return { obj: c, p, busy: 0, cargo: null, atp: false }; });
  // a mitochondrion below the membrane supplies ATP (energy from respiration)
  const mito = mitochondrion(6, 1.7, 3); mito.position.set(0, -9.5, 0); mito.rotation.y = 0.4; G.add(mito);
  // barrier that reduces the available surface area (diffusion experiments)
  const barrier = new THREE.Mesh(new THREE.BoxGeometry(1, 2.3, D + 0.2), bioMat({ color: 0x55606c, opacity: 0.85, key: 'barrier' }));
  barrier.userData.pick = 'barrier (reduces surface area)'; G.add(barrier);

  // ---------------- particles
  const TYPES = {
    o2: { geo: new THREE.SphereGeometry(0.32, 10, 8), color: 0x7ee0a1, crosses: 'bilayer', label: 'Oxygen (small molecule)' },
    water: { geo: new THREE.SphereGeometry(0.26, 8, 6), color: 0x6ab8ff, crosses: 'bilayer', label: 'Water molecule' },
    sugar: { geo: new THREE.DodecahedronGeometry(0.55), color: 0xf4eedc, crosses: 'none', label: 'Sugar (solute) – too large to pass' },
    ion: { geo: new THREE.OctahedronGeometry(0.42), color: 0xffd34a, crosses: 'pump', label: 'Mineral ion' },
    atp: { geo: new THREE.TetrahedronGeometry(0.38), color: 0xff5ab4, crosses: 'none', label: 'ATP (energy carrier)' }
  };
  const MAXN = { o2: 260, water: 520, sugar: 120, ion: 120, atp: 40 };
  const meshes = {};
  Object.entries(TYPES).forEach(([k, t]) => { const m = new THREE.InstancedMesh(t.geo, new THREE.MeshStandardMaterial({ color: t.color, roughness: 0.45 }), Math.ceil(MAXN[k] * Math.max(0.6, q))); m.count = 0; m.userData.pick = t.label; m.frustumCulled = false; G.add(m); meshes[k] = m; });
  let P = []; // { type, p: Vector3, side: +1 outside / -1 inside, crossing }
  const sim = env.sim = {
    mode: 'diffusion', temp: 37, area: 1, distance: 2, gradient: 0.8, external: 'dilute', respiration: true,
    stats: { out: 0, inn: 0, down: 0, up: 0, net: 0, flux: [], energy: 0 }, membraneY: 0, paused: false
  };
  const halfT = () => sim.mode === 'diffusion' ? sim.distance / 2 : 1; // slab half-thickness
  const add = (type, side) => {
    const ht = halfT(), y = side > 0 ? ht + 0.6 + rand() * (TOP - ht - 1.2) : -(ht + 0.6 + rand() * (-BOT - ht - 1.2));
    P.push({ type, p: V((rand() - 0.5) * (W - 1), y, (rand() - 0.5) * (D - 1)), side, v: V() });
  };
  const counts = (type) => { let o = 0, i = 0; P.forEach(x => { if (x.type === type) { if (x.side > 0) o++; else i++; } }); return [o, i]; };
  env.reset = () => {
    P = []; sim.stats.down = 0; sim.stats.up = 0; sim.stats.flux = []; sim.stats.energy = 0; sim.membraneY = 0; sim.t = 0;
    const k = Math.max(0.6, q);
    if (sim.mode === 'diffusion') {
      const n = Math.round(200 * k), g = sim.gradient; // g: fraction of particles that start outside
      for (let i = 0; i < n; i++) add('o2', rand() < 0.5 + g / 2 ? 1 : -1);
    } else if (sim.mode === 'osmosis') {
      // equal numbers of "places" in each compartment: more solute means fewer water molecules
      const slots = Math.round(220 * k), inSolute = 0.22, outSolute = { dilute: 0.04, equal: 0.22, concentrated: 0.45 }[sim.external];
      // exact proportions, so that an 'equal' solution really is equal
      const so = Math.round(slots * outSolute), si = Math.round(slots * inSolute);
      for (let i = 0; i < slots; i++) { add(i < so ? 'sugar' : 'water', 1); add(i < si ? 'sugar' : 'water', -1); }
    } else {
      const k2 = Math.round(40 * k);
      for (let i = 0; i < k2 * 0.5; i++) add('ion', 1);     // low concentration outside (e.g. soil water)
      for (let i = 0; i < k2; i++) add('ion', -1);          // higher concentration inside the cell
      for (let i = 0; i < 10; i++) add('o2', 1);
    }
    sim.n0 = counts('water');
    layout();
  };
  const layout = () => {
    const diff = sim.mode === 'diffusion';
    const t = diff ? sim.distance : 2;
    membraneGroup.scale.set(1, t / 2, 1);
    channels.forEach(c => { c.visible = true; /* both protein types are always present in a real membrane; only the pumps work in active mode */ c.scale.set(1, (t + 2.4) / 2.8, 1); /* spans the bilayer and stands proud of both surfaces */ });
    pumps.forEach(pp => pp.obj.visible = true);
    barrier.visible = diff && sim.area < 1;
    const covered = (1 - sim.area) * W;
    barrier.scale.set(Math.max(0.01, covered), t / 2 + 0.05, 1); barrier.position.set(-W / 2 + covered / 2, sim.membraneY, 0);
    mito.visible = sim.mode === 'active';
  };
  env.setSim = (k, v) => { sim[k] = v; if (['mode', 'gradient', 'external'].includes(k)) env.reset(); else layout(); };

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S1 = V(1, 1, 1);
  let fluxAcc = 0, fluxT = 0;
  env.updaters.push((dt, t) => {
    if (sim.paused) return draw();
    dt = Math.min(dt, 0.05);
    sim.t = (sim.t || 0) + dt;
    // higher temperature: faster particles (and less viscous water) – diffusion ≈ 2.5× faster at 55 °C than at 5 °C (illustrative)
    const speed = 3.2 * Math.max(0.4, 1 + (sim.temp - 37) * 0.009);
    const ht = halfT(), my = sim.membraneY;
    // osmosis (illustrative): water molecules surrounded by more solute are less free to move, so they cross less often.
    // Net movement is therefore from the dilute side (more free water) to the concentrated side.
    let pOut = 0.6, pIn = 0.6;
    if (sim.mode === 'osmosis') {
      const [wo, wi] = counts('water'), [so, si] = counts('sugar');
      pOut = 0.95 * Math.max(0.08, 1 - 1.8 * so / Math.max(1, so + wo)); pIn = 0.95 * Math.max(0.08, 1 - 1.8 * si / Math.max(1, si + wi));
    }
    const TAU = 0.7, decay = Math.exp(-dt / TAU), kick = Math.sqrt(1 - decay * decay) * speed * 3.46;
    const topY = TOP, botY = BOT;
    for (const x of P) {
      if (x.carried) continue;
      // random walk (Brownian motion)
      // velocity loses its memory over TAU seconds whatever the frame rate, so the diffusion rate is the same on every computer
      x.v.x = x.v.x * decay + (rand() - 0.5) * kick; x.v.y = x.v.y * decay + (rand() - 0.5) * kick; x.v.z = x.v.z * decay + (rand() - 0.5) * kick;
      x.v.clampLength(0, speed * 2.2); const prevY = x.p.y; x.p.addScaledVector(x.v, dt);
      if (x.p.x < -W / 2 + 0.5 || x.p.x > W / 2 - 0.5) { x.v.x *= -1; x.p.x = Math.max(-W / 2 + 0.5, Math.min(W / 2 - 0.5, x.p.x)); }
      if (x.p.z < -D / 2 + 0.5 || x.p.z > D / 2 - 0.5) { x.v.z *= -1; x.p.z = Math.max(-D / 2 + 0.5, Math.min(D / 2 - 0.5, x.p.z)); }
      if (x.p.y > topY - 0.5) { x.v.y = -Math.abs(x.v.y); x.p.y = topY - 0.5; }
      if (x.p.y < botY + 0.5) { x.v.y = Math.abs(x.v.y); x.p.y = botY + 0.5; }
      // the membrane: which particles may enter the slab?
      const inSlab = Math.abs(x.p.y - my) < ht + 0.3, wasIn = Math.abs(prevY - my) < ht + 0.3;
      if (inSlab && !wasIn) {
        let can = TYPES[x.type].crosses === 'bilayer';
        if (sim.mode === 'diffusion' && x.p.x < -W / 2 + (1 - sim.area) * W) can = false; // covered part
        if (sim.mode === 'osmosis' && x.type === 'water') can = rand() < (x.side > 0 ? pOut : pIn); // water crosses (partly via channel proteins – beyond GCSE)
        if (!can) { x.p.y = prevY; x.v.y *= -1; } else x.crossing = true;
      }
      if (x.crossing && !inSlab) x.crossing = false;
      // a moving membrane (osmosis) must not sweep particles across: keep those not crossing on their own side
      if (!x.crossing && !x.carried && inSlab && sim.mode === 'osmosis') { x.p.y = my + x.side * (ht + 0.32); x.v.y = x.side * Math.abs(x.v.y); }
      // count crossings
      const side = x.p.y > my ? 1 : -1;
      if (side !== x.side && Math.abs(x.p.y - my) > ht) { if (side < 0) { sim.stats.down++; fluxAcc++; } else { sim.stats.up++; fluxAcc--; } x.side = side; }
    }
    // active transport: pumps carry ions from outside (low) to inside (high) using ATP from respiration
    if (sim.mode === 'active') {
      const atp = P.filter(x => x.type === 'atp');
      if (sim.respiration && atp.length < 12 && rand() < dt * 3) P.push({ type: 'atp', p: mito.position.clone().add(V((rand() - 0.5) * 4, 1, (rand() - 0.5) * 2)), side: -1, v: V() });
      pumps.forEach(pp => {
        const [a, b] = pp.obj.userData.lobes;
        if (pp.busy > 0) {
          pp.busy -= dt; const u = 1 - Math.max(0, pp.busy) / 1.4;
          if (pp.cargo) pp.cargo.p.set(pp.p.x, sim.membraneY + 2 - u * 4.2, pp.p.z);
          a.position.x = -0.67 - 0.25 * Math.sin(u * Math.PI); b.position.x = 0.67 + 0.25 * Math.sin(u * Math.PI);
          if (pp.busy <= 0 && pp.cargo) { pp.cargo.carried = false; pp.cargo.side = -1; pp.cargo.v.set(0, -2, 0); pp.cargo = null; sim.stats.down++; fluxAcc++; }
          return;
        }
        // needs an ion nearby on the outside AND an ATP molecule nearby on the inside
        const ion = P.find(x => x.type === 'ion' && !x.carried && x.p.y > 0 && x.p.distanceTo(pp.p) < 4.5);
        const fuel = atp.find(x => x.p.distanceTo(pp.p) < 9);
        if (fuel && !ion) fuel.v.add(pp.p.clone().sub(fuel.p).setY(0).normalize().multiplyScalar(0.3));
        if (ion && fuel) { P.splice(P.indexOf(fuel), 1); ion.carried = true; pp.cargo = ion; pp.busy = 1.4; sim.stats.energy++; }
      });
      // ATP drifts towards the membrane
      P.forEach(x => { if (x.type === 'atp') { x.v.y += dt * 2; if (x.p.y > -1.8) { x.p.y = -1.8; x.v.y = -Math.abs(x.v.y); } } if (x.type === 'ion' && !x.carried && x.side < 0 && x.p.y > -1.6) { x.p.y = -1.6; x.v.y = -Math.abs(x.v.y); } if (x.type === 'ion' && !x.carried && x.side > 0 && x.p.y < 1.6) { x.p.y = 1.6; x.v.y = Math.abs(x.v.y); } });
    }
    // osmosis: the compartment that gains water swells (the membrane moves)
    if (sim.mode === 'osmosis') {
      const [, wi] = counts('water');
      const target = Math.max(-4.5, Math.min(4.5, (wi - sim.n0[1]) * 0.08));
      sim.membraneY += (target - sim.membraneY) * Math.min(1, dt * 1.5);
      membraneGroup.position.y = sim.membraneY; channels.forEach(c => c.position.y = sim.membraneY); pumps.forEach(pp => pp.obj.position.y = sim.membraneY);
    } else { membraneGroup.position.y = 0; channels.forEach(c => c.position.y = 0); pumps.forEach(pp => pp.obj.position.y = 0); }
    fluxT += dt;
    if (fluxT >= 1) { sim.stats.flux.push(fluxAcc); if (sim.stats.flux.length > 40) sim.stats.flux.shift(); fluxAcc = 0; fluxT = 0; }
    draw();
  });
  function draw() {
    const idx = {}; Object.keys(meshes).forEach(k => { idx[k] = 0; });
    for (const x of P) { const m = meshes[x.type]; if (idx[x.type] >= m.instanceMatrix.count) continue; M.compose(x.p, Q, S1); m.setMatrixAt(idx[x.type]++, M); }
    Object.entries(meshes).forEach(([k, m]) => { m.count = idx[k]; m.instanceMatrix.needsUpdate = true; });
    const type = sim.mode === 'diffusion' ? 'o2' : sim.mode === 'osmosis' ? 'water' : 'ion';
    const [o, i] = counts(type); sim.stats.out = o; sim.stats.inn = i; sim.stats.type = type;
    if (sim.mode === 'osmosis') { const [so, si] = counts('sugar'); sim.stats.sugarOut = so; sim.stats.sugarIn = si; }
  }
  env.reset();
  env.onEnterVp = (id) => { const m = { t_diff: 'diffusion', t_osmo: 'osmosis', t_active: 'active' }[id]; if (m && m !== sim.mode) env.setSim('mode', m); if (env.onModeChange) env.onModeChange(); };
  env.vps = { t_diff: vp([0, 6, 34], [0, 0, 0]), t_osmo: vp([-4, 5, 33], [0, 0, 0]), t_active: vp([4, 4, 31], [2, -1, 0]) };
  env.anchors = { bilayer: V(-14, 1.6, 8), outside: V(-15, 11, 0), inside: V(-15, -11, 0), channel: V(9, 2.2, 4), pump: V(5, 2.6, -5), mito: V(0, -7, 0), particles: V(12, 8, 0) };
  env.bounds = (p) => clampBox(p, V(-50, -30, -40), V(50, 30, 50));
  return env;
}
