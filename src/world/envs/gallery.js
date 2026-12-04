import * as THREE from 'three';
import { makeEnv, vp, addLights, clampBox } from '../envkit.js';
import { V } from '../parts.js';
import { signTexture } from '../textures.js';
import { sperm, neurone, muscleFibre, rootHairCell, xylem, phloem, palisadeCell, redBloodCell, whiteBloodCell, ciliatedCells } from '../specialised.js';

// Specimen gallery: a dark exhibition hall with one bay per specialised cell.
// Every model is shown at EQUAL DISPLAY SIZE (an illustrative model, not to the same scale as its neighbours);
// each plaque states the real size. Use the comparison tool for relative sizes.
const BAYS = [
  { id: 's_sperm', x: 0, build: sperm, title: 'Sperm cell', plaque: 'Real length ≈ 55–60 µm' },
  { id: 's_nerve', x: 40, build: neurone, title: 'Nerve cell', plaque: 'Axon can be up to ≈ 1 m long' },
  { id: 's_muscle', x: 80, build: muscleFibre, title: 'Muscle cell', plaque: 'Fibre ≈ 10–100 µm wide' },
  { id: 's_roothair', x: 120, build: rootHairCell, title: 'Root hair cell', plaque: 'Hair up to ≈ 1–1.5 mm long' },
  { id: 's_xylem', x: 160, build: xylem, title: 'Xylem', plaque: 'Vessels ≈ 20–200 µm wide' },
  { id: 's_phloem', x: 200, build: phloem, title: 'Phloem', plaque: 'Sieve tubes ≈ 10–50 µm wide' }
];
const EXTRA = [
  { build: redBloodCell, at: [-9, 0, 0], key: 'rbc' }, { build: whiteBloodCell, at: [9, 0, 0], key: 'wbc' },
  { build: ciliatedCells, at: [-9, 0, -14], key: 'cil' }, { build: palisadeCell, at: [9, 0, -14], key: 'pal' }
];

export function buildGallery(ctx) {
  const { q } = ctx;
  const env = makeEnv('gallery', { unitUm: null, fog: { color: 0x0b1420, density: 0.008 } });
  const G = env.group;
  addLights(G, { sky: 0xe8f0ff, ground: 0x203040, hemi: 1.1, key: 1.4 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(320, 80), new THREE.MeshStandardMaterial({ color: 0x162230, roughness: 0.85 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(110, -9, 0); floor.userData.noPick = true; G.add(floor);
  const path = new THREE.Mesh(new THREE.PlaneGeometry(300, 1.2), new THREE.MeshBasicMaterial({ color: 0x4fd1c5, transparent: true, opacity: 0.35 }));
  path.rotation.x = -Math.PI / 2; path.position.set(110, -8.98, 18); G.add(path);
  env.models = {};
  const mkPlaque = (title, sub, x, z = 14) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(12, 3.75), new THREE.MeshBasicMaterial({ map: signTexture(title, sub), toneMapped: false }));
    p.position.set(x, -6.4, z); p.rotation.x = -0.35; G.add(p);
    const stand = new THREE.Mesh(new THREE.BoxGeometry(12.2, 3, 1), new THREE.MeshStandardMaterial({ color: 0x223244 })); stand.position.set(x, -7.6, z - 0.6); G.add(stand);
  };
  const plinth = (x, z = 0, r = 8) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.6, 1.2, 48), new THREE.MeshStandardMaterial({ color: 0x1c2b3a, emissive: 0x0f3b3a, emissiveIntensity: 0.25 })); p.position.set(x, -8.4, z); G.add(p); };
  // scale every model to the same display size (its largest dimension), resting just above its plinth
  const fit = (m, size) => {
    const b = new THREE.Box3().setFromObject(m.group), s = b.getSize(V()), k = size / Math.max(s.x, s.y, s.z);
    // wrap in a holder so a model's own animation (e.g. a contracting muscle fibre) cannot undo the display scale
    const holder = new THREE.Group(), c = b.getCenter(V()).multiplyScalar(k);
    holder.scale.setScalar(k); holder.position.copy(c).negate(); holder.position.y += 1.5; holder.add(m.group);
    m.inner = m.group; m.group = holder; m.displayScale = k; return m;
  };
  const place = (m, x, z) => {
    m.group.position.x += x; m.group.position.z += z; G.add(m.group);
    m.group.updateMatrixWorld(true);
    Object.entries(m.anchors).forEach(([k, a]) => { a.applyMatrix4((m.inner || m.group).matrixWorld); });
    env.updaters.push((dt, t) => m.update(t, dt));
  };
  BAYS.forEach(b => {
    const m = fit(b.build({ q }), 24); place(m, b.x, 0); env.models[b.id] = m;
    plinth(b.x); mkPlaque(b.title, b.plaque + ' · equal display size', b.x);
    const spot = new THREE.SpotLight(0xffffff, 120, 60, 0.6, 0.6, 1.5); spot.position.set(b.x, 22, 18); spot.target.position.set(b.x, 0, 0); G.add(spot, spot.target);
    env.vps[b.id] = vp([b.x + 2, 4.5, 21], [b.x, 1.2, 0]);
  });
  // extra specimens bay (optional): red blood cell, white blood cell, ciliated epithelium, palisade cell
  const ex = 250;
  EXTRA.forEach(e => { const m = fit(e.build({ q }), 9); m.group.position.add(V(e.at[0], e.at[1], e.at[2])); place(m, ex, 0); env.models[e.key] = m; });
  plinth(ex, -7, 18); mkPlaque('More specialised cells', 'Optional specimens · equal display size', ex, 14);
  const spot = new THREE.SpotLight(0xffffff, 140, 80, 0.7, 0.6, 1.5); spot.position.set(ex, 24, 18); spot.target.position.set(ex, 0, -6); G.add(spot, spot.target);
  env.vps.s_extra = vp([ex, 8, 30], [ex, 0, -6]);
  // anchors for hotspots
  const A = (key, name) => env.models[key].anchors[name];
  env.anchors = {
    acrosome: A('s_sperm', 'acrosome'), sp_mid: A('s_sperm', 'midpiece'), sp_tail: A('s_sperm', 'tail'), sp_nuc: A('s_sperm', 'nucleus'),
    nv_dend: A('s_nerve', 'dendrite'), nv_axon: A('s_nerve', 'axon'), nv_myelin: A('s_nerve', 'myelin'), nv_term: A('s_nerve', 'terminal'),
    mu_fibril: A('s_muscle', 'myofibril'), mu_mito: A('s_muscle', 'mito'), mu_nuc: A('s_muscle', 'nuclei'),
    rh_hair: A('s_roothair', 'hair'), rh_mito: A('s_roothair', 'mito'), rh_soil: A('s_roothair', 'soil'),
    xy_vessel: A('s_xylem', 'vessel'), xy_lignin: A('s_xylem', 'lignin'),
    ph_sieve: A('s_phloem', 'sieve'), ph_plate: A('s_phloem', 'plate'), ph_comp: A('s_phloem', 'companion'),
    rbc: A('rbc', 'rbc'), cilia: A('cil', 'cilia'), palisade: A('pal', 'chloro')
  };
  env.bounds = (p) => clampBox(p, V(-30, -6, -20), V(290, 30, 45));
  return env;
}
