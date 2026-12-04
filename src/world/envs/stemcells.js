import * as THREE from 'three';
import { makeEnv, vp, addLights, clampBox } from '../envkit.js';
import { bioMat, membraneMat } from '../materials.js';
import { V, blobGeo, tagPick, rng } from '../parts.js';
import { signTexture, glowTexture } from '../textures.js';
import { neurone, muscleFibre, redBloodCell, whiteBloodCell, ciliatedCells, xylem, phloem, rootHairCell, palisadeCell, sperm } from '../specialised.js';

// Differentiation laboratory (illustrative, not to scale).
// Three sources of stem cells, each linked to examples of the cell types it can differentiate into:
//   embryonic stem cells (from an early embryo) – can become almost any type of human cell
//   adult stem cells (e.g. bone marrow) – can form many, but not all, cell types, e.g. blood cells
//   meristem tissue (root and shoot tips) – can differentiate into any type of plant cell, throughout the plant's life
export function buildStemLab(ctx) {
  const { q } = ctx, rand = rng(91);
  const env = makeEnv('stem', { unitUm: null, fog: { color: 0x0e1a26, density: 0.006 } });
  const G = env.group;
  addLights(G, { sky: 0xeef6ff, ground: 0x203040, hemi: 1.2, key: 1.3 });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(80, 64), new THREE.MeshStandardMaterial({ color: 0x15212e, roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -6; floor.userData.noPick = true; G.add(floor);
  const grid = new THREE.GridHelper(140, 70, 0x2b4a5a, 0x1c2f3c); grid.position.y = -5.98; grid.userData.noPick = true; G.add(grid);
  const glow = glowTexture();
  const updaters = env.updaters;

  // equal display size; a holder keeps a model's own animation (e.g. muscle contraction) from undoing the scale
  const fit = (m, size) => { const b = new THREE.Box3().setFromObject(m.group), s = b.getSize(V()); const k = size / Math.max(s.x, s.y, s.z); const h = new THREE.Group(); h.scale.setScalar(k); h.position.copy(b.getCenter(V()).multiplyScalar(-k)); h.add(m.group); m.group = h; return m; };
  const sign = (title, sub, x, y, z, w = 14) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 160 / 512), new THREE.MeshBasicMaterial({ map: signTexture(title, sub), toneMapped: false, transparent: true })); p.position.set(x, y, z); p.userData.noPick = true; G.add(p); return p; };
  const pedestal = (x, z, r = 5) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.5, 1, 40), new THREE.MeshStandardMaterial({ color: 0x1d2c3b, emissive: 0x0f3b3a, emissiveIntensity: 0.3 })); p.position.set(x, -5.5, z); p.userData.noPick = true; G.add(p); };

  // a differentiation pathway: glowing tube from the source to a target, with signals travelling along it
  const pathMat = new THREE.MeshBasicMaterial({ color: 0x4fd1c5, transparent: true, opacity: 0.35 });
  const pathway = (from, to, color = 0x4fd1c5) => {
    const mid = from.clone().lerp(to, 0.5); mid.y += 3;
    const curve = new THREE.QuadraticBezierCurve3(from, mid, to);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.09, 6), pathMat); tube.userData.noPick = true; G.add(tube);
    const dot = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    dot.scale.setScalar(1.3); dot.userData.noPick = true; G.add(dot);
    const off = rand();
    updaters.push((dt, t) => { const u = (t * 0.22 + off) % 1; dot.position.copy(curve.getPointAt(u)); dot.material.opacity = Math.sin(u * Math.PI); });
  };
  const target = (build, pos, size, label) => {
    const m = fit(build({ q: Math.min(q, 0.6) }), size);
    const holder = new THREE.Group(); holder.position.copy(pos); holder.add(m.group); G.add(holder);
    tagPick(holder, label);
    updaters.push((dt, t) => { m.update(t, dt); holder.rotation.y += dt * 0.15; });
    const ring = new THREE.Mesh(new THREE.RingGeometry(size * 0.55, size * 0.6, 40), new THREE.MeshBasicMaterial({ color: 0x4fd1c5, transparent: true, opacity: 0.4, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.set(pos.x, -5.9, pos.z); ring.userData.noPick = true; G.add(ring);
    return holder;
  };

  // ---------------- 1. embryonic stem cells: an early embryo (a hollow ball of cells with an inner cell mass)
  const EX = -32, src1 = V(EX, 1, 0);
  pedestal(EX, 0, 6);
  const embryo = new THREE.Group(); embryo.position.copy(src1); G.add(embryo);
  const shell = membraneMat(0xe2c6a0, 0.5, 0.4), icmMat = bioMat({ color: 0xf0a070, roughness: 0.6, mottle: 0.3, key: 'icm' });
  const N = 70;
  for (let i = 0; i < N; i++) {
    const y = 1 - (i + 0.5) / N * 2, rr = Math.sqrt(1 - y * y), a = i * 2.39996;
    const c = new THREE.Mesh(blobGeo(0.75, { seg: 14, amp: 0.1, seed: i }), shell); c.position.set(Math.cos(a) * rr * 3.6, y * 3.6, Math.sin(a) * rr * 3.6); c.lookAt(0, 0, 0); c.scale.z = 0.5; embryo.add(c);
  }
  const icm = new THREE.Group(); icm.userData.pick = 'embryonic stem cells';
  for (let i = 0; i < 14; i++) { const c = new THREE.Mesh(blobGeo(0.7, { seg: 16, amp: 0.1, seed: 40 + i }), icmMat); const p = V((rand() - 0.5) * 2.4, 1.8 + rand() * 1.1, (rand() - 0.5) * 2.4); c.position.copy(p); icm.add(c); }
  embryo.add(icm); tagPick(embryo, 'embryonic stem cells');
  updaters.push((dt) => { embryo.rotation.y += dt * 0.12; });
  sign('Embryonic stem cells', 'From early embryos · can become most cell types', EX, 9, 2);
  [[neurone, 'nerve cell'], [muscleFibre, 'muscle cell'], [redBloodCell, 'red blood cell'], [ciliatedCells, 'ciliated cell'], [sperm, 'sperm cell']].forEach(([b, l], i) => {
    const a = -1.0 + i * 0.5, p = V(EX + Math.sin(a) * 11, -1.5, 4 + Math.cos(a) * 7);
    target(b, p, 4, l); pathway(src1.clone(), p.clone().add(V(0, 1.5, 0)));
  });

  // ---------------- 2. adult stem cells: bone marrow
  const BX = 0, src2 = V(BX, 1, -2);
  pedestal(BX, -2, 6);
  const bone = new THREE.Group(); bone.position.copy(src2); G.add(bone);
  const compact = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.8, 6, 40, 1, true), bioMat({ color: 0xece2c8, roughness: 0.85, side: THREE.DoubleSide, key: 'bone' }));
  const marrow = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.9, 5.9, 40), bioMat({ color: 0xa83a3a, roughness: 0.8, mottle: 0.4, key: 'marrow' }));
  const cap = new THREE.Mesh(new THREE.RingGeometry(2.9, 3.6, 40), bioMat({ color: 0xd8ccae, side: THREE.DoubleSide, key: 'bonecap' })); cap.rotation.x = -Math.PI / 2; cap.position.y = 3;
  bone.add(compact, marrow, cap); bone.rotation.z = 0.25;
  const asc = new THREE.Mesh(blobGeo(0.9, { seg: 18, amp: 0.1, seed: 5 }), bioMat({ color: 0xffd0a0, roughness: 0.5, emissive: 0x402010, key: 'asc' })); asc.position.set(0, 3.4, 0); bone.add(asc);
  tagPick(bone, 'adult stem cells (bone marrow)');
  sign('Adult stem cells', 'e.g. bone marrow · form many, not all, cell types', BX, 9, 0);
  [[redBloodCell, 'red blood cell'], [whiteBloodCell, 'white blood cell']].forEach(([b, l], i) => {
    const p = V(BX + (i ? 7 : -7), -1.5, 8); target(b, p, 4, l); pathway(src2.clone().add(V(0, 3, 0)), p.clone().add(V(0, 1.5, 0)));
  });

  // ---------------- 3. meristem: a root tip; small, unspecialised cells just behind the root cap
  const MX = 32, src3 = V(MX, 1, 0);
  pedestal(MX, 0, 6);
  const root = new THREE.Group(); root.position.copy(src3); G.add(root);
  const prof = []; for (let i = 0; i <= 20; i++) { const t = i / 20; prof.push(new THREE.Vector2(2.2 * Math.sqrt(t) * (1 - 0.05 * t), -5 + t * 10)); }
  const rootMesh = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), membraneMat(0xe8e0b8, 0.35, 0.4)); root.add(rootMesh);
  // meristem cells: small and densely packed near the tip; cells further up are longer (elongating/differentiating)
  const cellGeo = new THREE.BoxGeometry(1, 1, 1), mer = [];
  for (let y = -4; y < 4.6; y += 0.5) for (let a = 0; a < Math.PI * 2; a += 0.7) {
    const t = (y + 5) / 10, rr = 2.2 * Math.sqrt(t) * 0.75; if (rr < 0.3) continue;
    const isMer = y < -1.6;
    const m = new THREE.Mesh(cellGeo, bioMat({ color: isMer ? 0xf8d070 : 0xcfdca0, roughness: 0.7, key: isMer ? 'mer' : 'elong' }));
    const h = isMer ? 0.36 : 0.36 + (y + 1.6) * 0.18;
    m.scale.set(0.42, Math.min(h, 0.9), 0.42); m.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr); root.add(m); if (isMer) mer.push(m);
  }
  const cap2 = new THREE.Mesh(blobGeo(0.8, { seg: 16, amp: 0.1, seed: 2 }), bioMat({ color: 0xb8a070, key: 'rootcap' })); cap2.position.y = -4.6; cap2.scale.set(1, 0.7, 1); root.add(cap2);
  root.rotation.z = Math.PI; root.position.y = 1.5; // tip pointing upwards so the meristem faces the viewer
  tagPick(root, 'meristem');
  updaters.push((dt, t) => mer.forEach((m, i) => { const s = 1 + 0.08 * Math.sin(t * 2 + i); m.scale.x = 0.42 * s; m.scale.z = 0.42 * s; }));
  sign('Meristem (plants)', 'Root and shoot tips · any plant cell, all life long', MX, 9, 2);
  [[xylem, 'xylem'], [phloem, 'phloem'], [rootHairCell, 'root hair cell'], [palisadeCell, 'palisade cell']].forEach(([b, l], i) => {
    const a = -0.9 + i * 0.6, p = V(MX + Math.sin(a) * 11, -1.5, 4 + Math.cos(a) * 7);
    target(b, p, 4, l); pathway(src3.clone().add(V(0, 3, 0)), p.clone().add(V(0, 1.5, 0)));
  });

  // ---------------- therapeutic cloning (Higher-level context): nucleus from a patient's body cell → embryo with the same genes
  const tc = sign('Therapeutic cloning', 'Embryo made with the patient’s own genes · cells not rejected', -14, 14, -18, 16);
  tc.userData.pick = 'therapeutic cloning';
  env.vps = {
    sc_lab: vp([0, 13, 46], [0, 0, 2]),
    sc_es: vp([EX + 4, 6, 24], [EX, 1, 3]), sc_adult: vp([BX + 3, 6, 23], [BX, 1, 2]), sc_mer: vp([MX - 3, 6, 24], [MX, 1, 3])
  };
  env.anchors = { es: V(EX, 6, 0), adult: V(BX, 6, -2), meristem: V(MX, 6, 0), cloning: V(-14, 11, -18), es_targets: V(EX, 3, 10), mer_targets: V(MX, 3, 10) };
  env.bounds = (p) => clampBox(p, V(-70, -4, -40), V(70, 40, 70));
  return env;
}
