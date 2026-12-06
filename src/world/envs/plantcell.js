import * as THREE from 'three';
import { makeEnv, vp, addLights, cytosol } from '../envkit.js';
import { bioMat, membraneMat } from '../materials.js';
import { V, COL, mitochondrion, nucleus, ribosomeGeo, chloroplast, roundedBox, rng, sdRoundBox, surfacePoints } from '../parts.js';
import { celluloseTexture } from '../textures.js';

// ======================================================================= PLANT CELL (leaf palisade cell)
// Model scale: 1 unit ≈ 1 µm. The protoplast is 50 × 30 × 30 µm; chloroplasts ≈ 4.5–6 µm; mitochondria ≈ 2 µm;
// nucleus ≈ 9 µm. Ribosomes (≈ 25 nm) are drawn ≈ 12× enlarged so that they are visible.
//
// Compartments are defined mathematically (signed distance functions), not just drawn:
//   cell wall  ⊃  cell membrane  ⊃  cytoplasm layer (thickness T)  ⊃  permanent vacuole (cell sap, bounded by the tonoplast).
// Every organelle is placed so that ALL of its surface lies in the cytoplasm layer – outside the vacuole and inside the
// membrane – in each of the three water states (turgid, flaccid, plasmolysed). env.checkCompartments() re-measures this
// and is used by the automated regression tests.

const BM = [25, 15, 15];          // membrane half-sizes when turgid (µm)
const T = 3.0;                    // thickness of the peripheral cytoplasm layer (µm)
const R_MEM = 4, R_VAC = 3;       // corner radii
const WALL = [26, 16, 16];        // outer surface of the cellulose wall
const NR = 4.5;                   // nucleus radius
const CUT_Z = 0.5;                // cut-away plane: the part with z > CUT_Z is removed
// The cut-away shows a SLICE (CUT_Z down to the far wall's cytoplasm layer), so organelles lining the far wall –
// which would otherwise be seen THROUGH the vacuole and look as if they floated in the sap – are left out of the slice.

// external solution → water state. Scale factors are applied to the membrane (protoplast) and the wall.
export const PLANT_STATES = {
  1: { name: 'turgid', mem: [1, 1, 1], wall: [1, 1, 1], rMem: R_MEM },
  0.5: { name: 'flaccid', mem: [0.97, 0.93, 0.97], wall: [0.97, 0.93, 0.97], rMem: R_MEM },
  0: { name: 'plasmolysed', mem: [0.74, 0.68, 0.76], wall: [0.97, 0.93, 0.97], rMem: 6 }
};

function shape(v) {
  const st = PLANT_STATES[v] || PLANT_STATES[1];
  const bm = BM.map((b, i) => b * st.mem[i]), bv = bm.map(b => b - T);
  return { ...st, bm, bv, bw: WALL.map((b, i) => b * st.wall[i]) };
}
const BV0 = BM.map(b => b - T);
/** map a point from the turgid cell to state S, keeping its depth within the cytoplasm layer */
function mapPoint(p, S) {
  const c = [p.x, p.y, p.z].map((x, i) => Math.abs(x) <= BV0[i] ? x * S.bv[i] / BV0[i] : Math.sign(x) * (S.bv[i] + Math.abs(x) - BV0[i]));
  return V(c[0], c[1], c[2]);
}
function nucleusCentre(S) { const p = mapPoint(V(-12, 0, -7), S); p.y = S.bm[1] - NR - 0.35; return p; }
const sdMem = (p, S) => sdRoundBox(p, S.bm, S.rMem);
const sdVac = (p, S, nc) => Math.max(sdRoundBox(p, S.bv, R_VAC), NR + 0.6 - p.distanceTo(nc));

export function buildPlant(ctx) {
  const { q, glow, clip } = ctx, rand = rng(202);
  const clipBack = new THREE.Plane(V(0, 0, 1), 1000); // in the cut-away: keep z ≥ −(far vacuole face)
  const env = makeEnv('plant', { unitUm: 1, radius: 80, fog: { color: 0x1d3022, density: 0.0065 } });
  const G = env.group;
  addLights(G, { sky: 0xf4fff0, ground: 0x2a4228, hemi: 1.45, key: 1.55 });
  const S0 = shape(1);

  // ---------------- cellulose cell wall (does not move when the protoplast shrinks)
  const ct = celluloseTexture(256); ct.repeat.set(3, 2);
  const wallG = new THREE.Group(); G.add(wallG);
  const wall = new THREE.Mesh(roundedBox(WALL[0] * 2, WALL[1] * 2, WALL[2] * 2, 4.6, 5, 0.01, 3),
    bioMat({ color: COL.wall, map: ct, opacity: 0.3, side: THREE.FrontSide, rimStrength: 0.55, rim: 0xf4ffc8, mottle: 0.2, clip: [clip], key: 'p-wall' }));
  wall.userData.pick = 'cell wall'; wall.renderOrder = 6; wallG.add(wall);
  const wallIn = new THREE.Mesh(roundedBox(BM[0] * 2 + 0.6, BM[1] * 2 + 0.6, BM[2] * 2 + 0.6, 4.2, 5, 0, 3),
    bioMat({ color: 0xb8c880, opacity: 0.2, side: THREE.BackSide, rimStrength: 0.3, clip: [clip], key: 'p-wallin' }));
  wallIn.userData.pick = 'cell wall'; wallIn.renderOrder = 5; wallG.add(wallIn);

  // ---------------- protoplast: membrane, cytoplasm, organelles, vacuole
  const cytoGroup = new THREE.Group(); G.add(cytoGroup);
  const mem = new THREE.Mesh(roundedBox(BM[0] * 2, BM[1] * 2, BM[2] * 2, R_MEM, 5), membraneMat(COL.plantMembrane, 0.15, 0.6, { clip: [clip], key: 'p-mem' }));
  mem.userData.pick = 'cell membrane'; mem.renderOrder = 4; cytoGroup.add(mem);

  // nucleus: in the cytoplasm against the upper wall, towards one end; it bulges into (dents) the vacuole
  let NC = nucleusCentre(S0);
  const nuc = nucleus(NR, { cut: true, seed: 9, q: q * 0.6 }); nuc.position.copy(NC); nuc.rotation.y = -0.6; cytoGroup.add(nuc);
  env.solids.push({ c: NC, r: NR + 0.5 });

  // permanent vacuole: cell sap enclosed by its own membrane (the tonoplast – a Beyond GCSE term)
  const vacMat = bioMat({ color: 0x86d4e6, opacity: 0.24, side: THREE.DoubleSide, rim: 0xd6fbff, rimStrength: 1.1, mottle: 0.08, depthWrite: false, clip: [clip], key: 'p-vac' });
  const vac = new THREE.Mesh(new THREE.BufferGeometry(), vacMat); vac.userData.pick = 'permanent vacuole'; vac.renderOrder = 2; G.add(vac);
  const vacuoleGeo = (S, nc) => {
    const g = roundedBox(S.bv[0] * 2, S.bv[1] * 2, S.bv[2] * 2, R_VAC, 7);
    const p = g.attributes.position, v = V();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (v.distanceTo(nc) < NR + 0.6) { v.sub(nc).setLength(NR + 0.6).add(nc); p.setXYZ(i, v.x, v.y, v.z); } }
    g.computeVertexNormals(); return g;
  };

  // ---------------- organelles in the cytoplasm layer
  const organelles = [];
  const STATES = Object.keys(PLANT_STATES).map(Number).map(shape);
  const NCS = STATES.map(nucleusCentre);
  const fits = (obj) => {
    // all surface points must lie in the cytoplasm layer (with a margin) in every state, and away from other organelles
    const pts = surfacePoints(obj, cytoGroup, 60);
    for (let k = 0; k < STATES.length; k++) {
      const S = STATES[k], off = mapPoint(obj.position, S).sub(obj.position);
      for (const p of pts) { const w = p.clone().add(off); if (sdMem(w, S) > -0.25 || sdVac(w, S, NCS[k]) < 0.25 || w.distanceTo(NCS[k]) < NR + 0.3) return false; }
    }
    const r = obj.userData.r;
    return !organelles.some(o => o.position.distanceTo(obj.position) < (r + o.userData.r) * 0.92);
  };
  const FACES = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]], AREA = FACES.map(([a]) => { const o = [0, 1, 2].filter(i => i !== a); return BM[o[0]] * BM[o[1]]; });
  const faceSpot = (depth) => {
    let u = rand() * AREA.reduce((a, b) => a + b, 0), f = 0; while (u > AREA[f]) { u -= AREA[f]; f++; }
    const [ax, sg] = FACES[f], p = [0, 0, 0], n = V(); n.setComponent(ax, sg);
    for (let i = 0; i < 3; i++) p[i] = i === ax ? sg * (BM[i] - depth) : (rand() * 2 - 1) * (BM[i] - 2.4);
    return { p: V(...p), n };
  };
  const addOrganelle = (obj, r, tries = 60, place) => {
    obj.userData.r = r; cytoGroup.add(obj);
    for (let k = 0; k < tries; k++) { place(); obj.updateMatrix(); if (fits(obj)) { obj.userData.p0 = obj.position.clone(); organelles.push(obj); return true; } }
    cytoGroup.remove(obj); return false;
  };
  const flat = (obj, depth) => () => { const { p, n } = faceSpot(depth); obj.position.copy(p); obj.userData.back = n.z < 0; obj.quaternion.setFromUnitVectors(V(0, 1, 0), n); obj.rotateY(rand() * Math.PI); };
  // hero chloroplast and mitochondrion for the close-up views (placed first, at known positions)
  const heroC = chloroplast(5.5, 1);
  const heroOk = addOrganelle(heroC, 2.75, 1, () => { heroC.position.set(10, -(BM[1] - T / 2), 3); heroC.rotation.set(0, 0.4, 0); });
  const heroM = mitochondrion(2.4, 0.55, 51);
  addOrganelle(heroM, 1.2, 1, () => { heroM.position.set(4.5, -(BM[1] - T / 2), 6.5); heroM.rotation.set(0, 0.9, 0); });
  if (!heroOk) console.warn('plant: hero chloroplast does not fit');
  const nChl = Math.round(40 * q + 14);
  for (let i = 0; i < nChl; i++) { const len = 4.4 + rand() * 1.4, c = chloroplast(len, i + 2, { detail: q >= 1 || i < 10 }); addOrganelle(c, len / 2, 60, flat(c, T / 2 + (rand() - 0.5) * 0.3)); }
  for (let i = 0; i < Math.round(16 * q + 6); i++) {
    const len = 1.8 + rand() * 0.6, m = mitochondrion(len, 0.45, 60 + i);
    addOrganelle(m, len / 2, 60, () => { const { p, n } = faceSpot(T / 2 + (rand() - 0.5) * 0.8); m.position.copy(p); m.userData.back = n.z < 0; m.rotation.set(rand() * 3, rand() * 3, rand() * 3); });
  }
  // ribosomes and dissolved molecules: rejection-sampled inside the cytoplasm layer only
  const inLayerAll = (p, margin) => STATES.every((S, k) => { const w = mapPoint(p, S); return sdMem(w, S) < -margin && sdVac(w, S, NCS[k]) > margin && w.distanceTo(NCS[k]) > NR + 0.4; });
  const layerPoint = (margin) => { for (let k = 0; k < 400; k++) { const p = V((rand() * 2 - 1) * BM[0], (rand() * 2 - 1) * BM[1], (rand() * 2 - 1) * BM[2]); if (inLayerAll(p, margin)) return p; } return V(0, BM[1] - T / 2, 0); };
  const nRib = Math.round(700 * q + 200), rib0 = [];
  const ribs = new THREE.InstancedMesh(ribosomeGeo(0.17), bioMat({ color: COL.ribosome, clip: [clip, clipBack], key: 'p-rib' }), nRib);
  { const M = new THREE.Matrix4(), qq = new THREE.Quaternion(), s = V(1, 1, 1); for (let i = 0; i < nRib; i++) { const p = layerPoint(0.35); rib0.push(p); qq.setFromEuler(new THREE.Euler(rand() * 6, rand() * 6, rand() * 6)); M.compose(p, qq, s); ribs.setMatrixAt(i, M); } }
  ribs.userData.pick = 'ribosome'; ribs.userData.rot = []; cytoGroup.add(ribs);
  const cyto = cytosol(Math.round(1500 * q + 400), () => layerPoint(0.2), 0xf0ffe0, 0.22, 0.4, glow, { fade: [1, 4] });
  cyto.material.clippingPlanes = [clip, clipBack]; cyto.userData.noPick = true; cytoGroup.add(cyto);
  const cyto0 = cyto.geometry.attributes.position.array.slice();
  // cell sap: water with dissolved sugars and salts – only inside the vacuole
  const sapMap = (p, S) => V(p.x * S.bv[0] / BV0[0], p.y * S.bv[1] / BV0[1], p.z * S.bv[2] / BV0[2]);
  const sapPts = []; for (let i = 0, n = Math.round(420 * q + 120); i < n; i++) { for (let k = 0; k < 50; k++) { const p = V((rand() * 2 - 1) * BV0[0], (rand() * 2 - 1) * BV0[1], (rand() * 2 - 1) * BV0[2]); if (STATES.every((S, j) => sdVac(sapMap(p, S), S, NCS[j]) < -0.5)) { sapPts.push(p); break; } } }
  const sap = cytosol(sapPts.length, (i) => sapPts[i], 0xd8fff8, 0.28, 0.3, glow, { fade: [1, 4] });
  sap.material.clippingPlanes = [clip]; sap.userData.noPick = true; sap.renderOrder = 1; G.add(sap);
  const sap0 = sap.geometry.attributes.position.array.slice();

  // ---------------- neighbouring cells (a plant cell is part of a tissue)
  const nbMat = bioMat({ color: COL.wall, map: ct, opacity: 0.22, side: THREE.DoubleSide, rimStrength: 0.25, key: 'p-nb' });
  [[V(0, 0, -WALL[2] * 2 - 6), [56, 34, 26]], [V(WALL[0] * 2 + 4, 4, 0), [32, 40, 30]], [V(-WALL[0] * 2 - 6, -3, 2), [36, 28, 32]], [V(4, -WALL[1] * 2 - 5, 0), [48, 24, 30]]].forEach(([p, s], i) => {
    const nb = new THREE.Mesh(roundedBox(s[0], s[1], s[2], 4, 4, 0.05, 20 + i), nbMat); nb.position.copy(p); nb.userData.noPick = true; G.add(nb);
  });

  // ---------------- cut-away cross-section (a flat section at the cut plane, like a textbook diagram)
  const cap = new THREE.Group(); cap.position.z = CUT_Z + 0.02; G.add(cap); cap.renderOrder = 7;
  const rr = (hx, hy, r) => { const s = new THREE.Shape(); s.moveTo(-hx + r, -hy); s.lineTo(hx - r, -hy); s.absarc(hx - r, -hy + r, r, -Math.PI / 2, 0); s.lineTo(hx, hy - r); s.absarc(hx - r, hy - r, r, 0, Math.PI / 2); s.lineTo(-hx + r, hy); s.absarc(-hx + r, hy - r, r, Math.PI / 2, Math.PI); s.lineTo(-hx, -hy + r); s.absarc(-hx + r, -hy + r, r, Math.PI, Math.PI * 1.5); return s; };
  const ring = (o, i) => { const s = o; s.holes.push(new THREE.Path(i.getPoints(12).reverse())); return new THREE.ShapeGeometry(s, 12); };
  const capMats = {
    wall: bioMat({ color: 0xc4d07e, map: ct, opacity: 0.9, side: THREE.DoubleSide, mottle: 0.25, key: 'p-cap-wall' }),
    cyto: bioMat({ color: 0xe4f0c0, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false, key: 'p-cap-cyto' }),
    vac: bioMat({ color: 0x9fdcec, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false, key: 'p-cap-vac' })
  };
  const lineMat = (c) => new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.95 });
  const outlineMem = lineMat(0xffb870), outlineTono = lineMat(0x8ff0ff);
  const buildCap = (S) => {
    cap.children.slice().forEach(c => { c.geometry.dispose(); cap.remove(c); });
    const add = (geo, mat, pick) => { const m = new THREE.Mesh(geo, mat); m.userData.pick = pick; m.renderOrder = 7; cap.add(m); };
    add(ring(rr(S.bw[0], S.bw[1], 4.6), rr(S.bw[0] - 0.7, S.bw[1] - 0.7, 4)), capMats.wall, 'cell wall');
    add(ring(rr(S.bm[0], S.bm[1], S.rMem), rr(S.bv[0], S.bv[1], R_VAC)), capMats.cyto, 'cytoplasm');
    add(new THREE.ShapeGeometry(rr(S.bv[0], S.bv[1], R_VAC), 12), capMats.vac, 'permanent vacuole');
    const loop = (s, mat) => { const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(s.getPoints(16)), mat); l.position.z = 0.03; l.userData.noPick = true; l.renderOrder = 8; cap.add(l); };
    loop(rr(S.bm[0], S.bm[1], S.rMem), outlineMem); loop(rr(S.bv[0], S.bv[1], R_VAC), outlineTono);
  };

  // ---------------- water state (turgor) and cut-away
  let S = S0;
  const applyCut = () => {
    const on = !!env.params.cutaway; clip.constant = on ? CUT_Z : 1000; cap.visible = on;
    // organelles that would be sliced by the cut are hidden rather than left floating in front of the section
    organelles.forEach(o => { o.visible = !on || (o.userData.zMax <= CUT_Z && !o.userData.back); });
    clipBack.constant = on ? S.bv[2] - 0.2 : 1000;
    nuc.visible = true;
  };
  const applyState = (v) => {
    S = shape(v);
    wallG.scale.set(...S.wall);
    mem.geometry.dispose(); mem.geometry = roundedBox(S.bm[0] * 2, S.bm[1] * 2, S.bm[2] * 2, S.rMem, 5);
    NC = nucleusCentre(S); nuc.position.copy(NC); env.solids[0].c.copy(NC);
    vac.geometry.dispose(); vac.geometry = vacuoleGeo(S, NC);
    organelles.forEach(o => { o.position.copy(mapPoint(o.userData.p0, S)); o.updateMatrix(); o.userData.zMax = Math.max(...surfacePoints(o, G, 40).map(p => p.z)); });
    { const M = new THREE.Matrix4(), qq = new THREE.Quaternion(), s = V(), p = V(); for (let i = 0; i < nRib; i++) { ribs.getMatrixAt(i, M); M.decompose(p, qq, s); M.compose(mapPoint(rib0[i], S), qq, s); ribs.setMatrixAt(i, M); } ribs.instanceMatrix.needsUpdate = true; ribs.computeBoundingSphere(); }
    const remap = (pts, src, f) => { const a = pts.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const w = f(V(src[i * 3], src[i * 3 + 1], src[i * 3 + 2])); a.setXYZ(i, w.x, w.y, w.z); } a.needsUpdate = true; };
    remap(cyto, cyto0, (p) => mapPoint(p, S));
    remap(sap, sap0, (p) => sapMap(p, S));
    buildCap(S);
    // hotspot anchors follow the moving structures
    env.anchors.membrane.set(14, S.bm[1] - 0.3, -8); env.anchors.nucleus.copy(NC).add(V(1.2, 0, NR + 0.4));
    env.anchors.vacuole.set(4 * S.bv[0] / BV0[0], -2, 0);
    applyCut();
  };
  env.params.turgor = 1; env.params.cutaway = true;
  env.onSet.turgor = applyState;
  env.onSet.cutaway = applyCut;

  /** regression check: measures every organelle, ribosome and sap particle against the compartments in the current state */
  env.checkCompartments = () => {
    const out = { state: S.name, organelles: organelles.length, violations: [] };
    organelles.forEach((o, i) => {
      for (const p of surfacePoints(o, cytoGroup, 60)) {
        if (sdMem(p, S) > 0) { out.violations.push(`${o.userData.kind} ${i} outside membrane`); break; }
        if (sdVac(p, S, NC) < 0) { out.violations.push(`${o.userData.kind} ${i} inside vacuole`); break; }
        if (p.distanceTo(NC) < NR) { out.violations.push(`${o.userData.kind} ${i} overlaps the nucleus`); break; }
      }
    });
    const m = new THREE.Matrix4(), p = V();
    let badRib = 0; for (let i = 0; i < nRib; i++) { ribs.getMatrixAt(i, m); p.setFromMatrixPosition(m); if (sdMem(p, S) > 0 || sdVac(p, S, NC) < 0) badRib++; }
    if (badRib) out.violations.push(`${badRib} ribosomes outside the cytoplasm`);
    const a = sap.geometry.attributes.position; let badSap = 0; for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i); if (sdVac(p, S, NC) > 0) badSap++; }
    if (badSap) out.violations.push(`${badSap} sap particles outside the vacuole`);
    if (a.count < 50) out.violations.push('too few sap particles');
    if (sdMem(NC, S) > -NR) out.violations.push('nucleus crosses the membrane');
    if (sdRoundBox(NC, S.bv, R_VAC) > 0) out.violations.push('nucleus not bulging into vacuole');
    out.nucleusFromMembrane = +(-sdMem(NC, S) - NR).toFixed(2);
    out.vacuoleFraction = +((S.bv[0] * S.bv[1] * S.bv[2]) / (S.bm[0] * S.bm[1] * S.bm[2])).toFixed(2);
    return out;
  };

  env.anchors = {
    wall: V(-14, WALL[1] + 0.2, -6), membrane: V(14, BM[1] - 0.3, -8), vacuole: V(4, -2, 0), chloro: heroC.position.clone().add(V(0, 2.4, 0)),
    nucleus: NC.clone().add(V(1.2, 0, NR + 0.4)), mito: heroM.position.clone().add(V(0, 1.1, 0)), ribosome: V(18, BM[1] - 1.2, -5), cytoplasm: V(-20, -(BM[1] - 1.2), -4),
    sap: V(-3, 6, -2), grana: heroC.position.clone().add(V(1.5, 1.4, 1.8))
  };
  env.vps = {
    p_out: vp([10, 22, 62], [0, 0, 0]),
    p_in: vp([4, -9, 11], [10, -13, 3]),
    p_chloro: vp([10, -7.9, 7.4], [10, -13.3, 3])
  };
  env.onEnterVp = (id) => env.set('cutaway', id === 'p_out');
  applyState(1);
  return env;
}
