import * as THREE from 'three';
import { makeEnv, vp } from '../envkit.js';
import { bioMat, membraneMat } from '../materials.js';
import { V, COL, blobGeo, nucleus, mitochondrion, chloroplast, bacterium, chromosome, roundedBox, rng } from '../parts.js';
import { floorTexture, wallTexture, woodTexture, signTexture } from '../textures.js';
import { microscope, petriDish, tubeRack, beaker, balance } from '../equipment.js';
import { neurone } from '../specialised.js';
import { STATIONS, RING, STAND, stationAngle } from '../../content/stations.js';

// The central research laboratory (hub). Real-world scale: 1 unit = 1 m. Eye height 1.6 m.
const W = 22, D = 18, HGT = 5.2;

function hologram(id, q) {
  const g = new THREE.Group();
  if (id === 'animal') {
    g.add(new THREE.Mesh(blobGeo(0.42, { seg: 32, amp: 0.07 }), membraneMat(COL.membrane, 0.35, 0.5, { key: 'h-am' })));
    const n = nucleus(0.14, { cut: true, q: 0.3 }); n.position.set(-0.08, 0.02, 0); g.add(n);
    for (let i = 0; i < 5; i++) { const m = mitochondrion(0.1, 0.03, i, { detail: false }); const a = i * 1.3; m.position.set(Math.cos(a) * 0.26, Math.sin(a * 2) * 0.12, Math.sin(a) * 0.24); g.add(m); }
  } else if (id === 'plant') {
    g.add(new THREE.Mesh(roundedBox(0.8, 0.5, 0.5, 0.06, 3), bioMat({ color: COL.wall, opacity: 0.5, side: THREE.DoubleSide, key: 'h-pw' })));
    g.add(new THREE.Mesh(roundedBox(0.66, 0.36, 0.36, 0.08, 3), bioMat({ color: COL.vacuole, opacity: 0.3, key: 'h-pv' })));
    for (let i = 0; i < 12; i++) { const c = chloroplast(0.09, i, { detail: false }); const a = i / 12 * 6.28; c.position.set(Math.cos(a) * 0.35, Math.sin(a) * 0.2, (i % 2 ? 1 : -1) * 0.21); g.add(c); }
  } else if (id === 'bacteria') { const b = bacterium({ L: 0.9, R: 0.2, q: 0.2, ribosomes: 60, ribR: 0.012, plasmids: 2 }); g.add(b); }
  else if (id === 'specialised') { const n = neurone({ q: 0.3 }); n.group.scale.setScalar(0.05); n.group.position.set(0.55, 0, 0); g.add(n.group); g.userData.upd = n.update; }
  else if (id === 'transport') {
    for (let i = 0; i < 40; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), bioMat({ color: 0x3fb7b0, key: 'h-lip' })); s.position.set((i % 20 - 9.5) * 0.045, i < 20 ? 0.05 : -0.05, 0); g.add(s); }
    const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.18, 16, 1, true), bioMat({ color: 0x8a5bd0, side: THREE.DoubleSide, key: 'h-ch' })); g.add(ch);
    const dots = []; for (let i = 0; i < 18; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 4), new THREE.MeshStandardMaterial({ color: 0x7ee0a1 })); g.add(d); dots.push(d); }
    g.userData.upd = (t) => dots.forEach((d, i) => { const u = (t * 0.2 + i / 18) % 1; d.position.set(Math.sin(i * 3.1) * 0.3 * (1 - u * 0.3), 0.4 - u * 0.8 * (i < 12 ? 1 : 0.4), Math.cos(i * 2.3) * 0.1); });
  } else if (id === 'division') { const a = chromosome({ l: 0.4, r: 0.04, color: COL.chromA }); a.position.x = -0.15; const b = chromosome({ l: 0.28, r: 0.04, color: COL.chromB }); b.position.x = 0.15; g.add(a, b); }
  else if (id === 'stem') {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), bioMat({ color: 0xf0c050, key: 'h-st' })); g.add(s);
    [[0xe05040, 1], [0x6080e0, 2], [0xe0a040, 3], [0x60c070, 4]].forEach(([c, i]) => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 10), bioMat({ color: c, key: 'h-d' + c })); const a = i * 1.57; d.position.set(Math.cos(a) * 0.38, -0.15, Math.sin(a) * 0.38); g.add(d); });
  }
  return g;
}

export function buildLab(ctx) {
  const { q } = ctx, rand = rng(1);
  const env = makeEnv('lab', { walk: true, unitUm: null, fog: { color: 0x0e1822, density: 0.008 } });
  const G = env.group;
  G.add(new THREE.HemisphereLight(0xeef6ff, 0x6a7078, 1.5));
  const sun = new THREE.DirectionalLight(0xfff4e0, 1.4); sun.position.set(-8, 14, 10); G.add(sun);
  const fill = new THREE.DirectionalLight(0xb0d0ff, 0.5); fill.position.set(10, 6, -10); G.add(fill);
  // room
  const ft = floorTexture(q >= 1 ? 512 : 256); ft.repeat.set(W / 2, D / 2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, D * 2), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.75 })); floor.rotation.x = -Math.PI / 2; floor.userData.noPick = true; G.add(floor);
  const wt = wallTexture(); wt.repeat.set(6, 1);
  const wm = new THREE.MeshStandardMaterial({ map: wt, roughness: 0.9, color: 0xd4dde4, emissive: 0x3a4652, emissiveIntensity: 0.5 });
  [[0, HGT / 2, -D, 0], [0, HGT / 2, D, Math.PI], [-W, HGT / 2, 0, Math.PI / 2], [W, HGT / 2, 0, -Math.PI / 2]].forEach(([x, y, z, r]) => { const w = new THREE.Mesh(new THREE.PlaneGeometry(Math.abs(r) === Math.PI / 2 ? D * 2 : W * 2, HGT), wm); w.position.set(x, y, z); w.rotation.y = r; w.userData.noPick = true; G.add(w); });
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, D * 2), new THREE.MeshStandardMaterial({ color: 0xdfe6ec, roughness: 1, emissive: 0x9aa6b0, emissiveIntensity: 0.55 })); ceil.rotation.x = Math.PI / 2; ceil.position.y = HGT; G.add(ceil);
  // light panels and windows (daylight)
  const panelMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf4f8ff, emissiveIntensity: 0.9 });
  for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.9), panelMat); p.rotation.x = Math.PI / 2; p.position.set(i * 7.5, HGT - 0.01, j * 9); G.add(p); }
  const winMat = new THREE.MeshStandardMaterial({ color: 0xbfe0ff, emissive: 0x9cc8f0, emissiveIntensity: 0.55 });
  for (let i = -3; i <= 3; i++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.2), winMat); w.position.set(i * 6, 3, -D + 0.02); G.add(w); }
  // shelves with bottles along the side walls
  const shelfMat = new THREE.MeshStandardMaterial({ color: 0x8a96a2, roughness: 0.7 });
  const bottleCols = [0x8fd0ff, 0xb8f0c0, 0xffd090, 0xe0b0ff, 0xffffff];
  for (const side of [-1, 1]) for (let k = 0; k < 3; k++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 12), shelfMat); s.position.set(side * (W - 0.3), 1.2 + k * 0.7, 0); G.add(s);
    for (let b = 0; b < 16; b++) { const c = bottleCols[Math.floor(rand() * 5)]; const bt = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.28 + rand() * 0.1, 10), new THREE.MeshStandardMaterial({ color: c, roughness: 0.2, transparent: true, opacity: 0.75 })); bt.position.set(side * (W - 0.3), 1.38 + k * 0.7, -5.6 + b * 0.75); G.add(bt); }
  }
  // poster-style safety sign on the wall near the entrance
  const safety = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.95), new THREE.MeshBasicMaterial({ map: signTexture('Lab safety', 'Virtual lab: no live cultures here', '⚠'), toneMapped: false }));
  safety.position.set(-W + 0.03, 2.8, 8); safety.rotation.y = Math.PI / 2; G.add(safety);
  // central table: the size ladder
  const benchTex = woodTexture(); const topMat = new THREE.MeshStandardMaterial({ map: benchTex, roughness: 0.5, color: 0x9aa8b6 });
  const centre = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 0.9, 40), new THREE.MeshStandardMaterial({ color: 0x2c3a48, roughness: 0.6 })); centre.position.y = 0.45; G.add(centre);
  const ctop = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.06, 40), topMat); ctop.position.y = 0.93; G.add(ctop);
  const ladder = new THREE.Group(); ladder.position.y = 0.96; G.add(ladder);
  // spheres on a log scale: each is 10× smaller than the one before (illustrative of orders of magnitude)
  [0.5, 0.32, 0.2, 0.125, 0.08, 0.05, 0.03].forEach((r, i) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(0.48 - i * 0.05, 0.55, 0.55), roughness: 0.5 })); const a = i * 0.85 - 2.6; s.position.set(Math.cos(a) * 1.3, r, Math.sin(a) * 1.3); s.userData.pick = 'size ladder'; ladder.add(s); });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.0, 64), new THREE.MeshBasicMaterial({ color: 0x4fd1c5, transparent: true, opacity: 0.6 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.97; G.add(ring);
  env.solids.push({ c: V(0, 1.6, 0), r: 2.6 });
  // specimen stations around the room
  env.stations = [];
  const benchMat = new THREE.MeshStandardMaterial({ color: 0x5a6b7c, roughness: 0.6 });
  const holoMat = new THREE.MeshBasicMaterial({ color: 0x4fd1c5, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false });
  STATIONS.forEach((st, i) => {
    const a = stationAngle(i), pos = V(Math.sin(a) * RING, 0, Math.cos(a) * RING), face = Math.atan2(-pos.x, -pos.z);
    const sg = new THREE.Group(); sg.position.copy(pos); sg.rotation.y = face; G.add(sg);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 1.1), benchMat); bench.position.y = 0.45; sg.add(bench);
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.05, 1.2), topMat); top.position.y = 0.92; sg.add(top);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.75), new THREE.MeshBasicMaterial({ map: signTexture(st.name, st.sub, st.icon), toneMapped: false }));
    sign.position.set(0, 2.75, -0.35); sign.rotation.y = Math.PI; sign.rotation.y = 0; sg.add(sign);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.8, 0.06), benchMat); post.position.set(0, 1.85, -0.4); sg.add(post);
    const floorRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.68, 48), new THREE.MeshBasicMaterial({ color: 0x4fd1c5, transparent: true, opacity: 0.55 }));
    floorRing.rotation.x = -Math.PI / 2; floorRing.position.set(0, 0.01, 11 - STAND - 0.0); floorRing.position.z = RING - STAND; sg.add(floorRing);
    let model;
    if (st.id === 'microscopy') { model = microscope(); model.scale.setScalar(1.3); model.position.set(0, 0.95, 0); const sl = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.006, 0.08), new THREE.MeshStandardMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.6 })); sl.position.set(0.7, 0.96, 0.2); sg.add(sl); }
    else if (st.id === 'osmosis') { model = new THREE.Group(); const r = tubeRack({ n: 5 }); r.scale.setScalar(2.2); model.add(r); const b = balance(); b.scale.setScalar(2); b.position.set(0.85, 0, 0.1); model.add(b); const bk = beaker(); bk.scale.setScalar(2); bk.position.set(-0.9, 0, 0.1); model.add(bk); model.position.y = 0.95; }
    else if (st.id === 'microbiology') { model = new THREE.Group(); [[-0.6, [0.05, 0.03, 0.07, 0]], [0, [0.06, 0.02, 0.08, 0]], [0.6, [0.04, 0.035, 0.07, 0]]].forEach(([x, z]) => { const p = petriDish({ zones: z }); p.scale.setScalar(2.2); p.position.x = x; model.add(p); }); model.position.y = 0.95; }
    else {
      model = new THREE.Group();
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.08, 32), new THREE.MeshStandardMaterial({ color: 0x1b2a38, emissive: 0x0f3b3a, emissiveIntensity: 0.6 })); pad.position.y = 0.99; sg.add(pad);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.42, 1.2, 32, 1, true), holoMat); beam.position.y = 1.63; sg.add(beam);
      const h = hologram(st.id, q); h.position.y = 1.65; model.add(h); model.userData.holo = h;
    }
    sg.add(model);
    model.traverse(o => { if (o.isMesh) o.userData.station = st.id; });
    bench.userData.station = st.id; sign.userData.station = st.id;
    env.solids.push({ c: pos.clone().setY(1.6), r: 1.7 });
    env.stations.push({ def: st, pos, stand: V(Math.sin(a) * STAND, 1.6, Math.cos(a) * STAND), model, group: sg, angle: a });
    env.anchors['st_' + st.id] = pos.clone().setY(2.35).add(V(-Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4));
    env.vps['lab_' + st.id] = vp([Math.sin(a) * STAND, 1.6, Math.cos(a) * STAND], [pos.x, 1.2, pos.z]);
  });
  env.anchors.ladder = V(0, 2.1, 0); env.anchors.safety = V(-W + 0.4, 2.8, 8);
  env.vps.lab = vp([0, 1.6, 14.5], [0, 1.3, 0]);
  env.vps.lab_micro = env.vps.lab_microscopy; env.vps.lab_osmo = env.vps.lab_osmosis; env.vps.lab_microbio = env.vps.lab_microbiology;
  env.bounds = (p) => { p.x = Math.max(-W + 0.7, Math.min(W - 0.7, p.x)); p.z = Math.max(-D + 0.7, Math.min(D - 0.7, p.z)); p.y = 1.6; };
  env.updaters.push((dt, t) => env.stations.forEach(s => { const h = s.model.userData.holo; if (h) { h.rotation.y += dt * 0.4; h.position.y = 1.65 + Math.sin(t * 1.2 + s.angle) * 0.04; if (h.userData.upd) h.userData.upd(t, dt); else h.children.forEach(c => c.userData?.upd); } }));
  // tie specialised hologram update
  env.stations.forEach(s => { const h = s.model.userData.holo; if (h && h.children[0]?.userData && s.def.id === 'specialised') { /* neurone pulse handled by upd */ } });
  return env;
}
