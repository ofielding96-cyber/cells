import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { noise3, rng } from './noise.js';
import { bioMat, membraneMat } from './materials.js';

// Builders for cell structures. Shared by the immersive environments and the specimen inspector.
// Each builder returns a THREE.Group whose meshes carry userData.pick = structure id, so that
// pupils can click a structure to identify it (and field tasks can ask them to find one).

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const COL = {
  membrane: 0xe0a070, cytoplasmAnimal: 0xf2d6b0, nucleus: 0x6a4fa8, envelope: 0x8a6cc8, chromatin: 0x3c2770, nucleolus: 0x2a1d50,
  mito: 0xd4553c, mitoInner: 0xe88860, crista: 0xf3b08a, ribosome: 0x8a2c2c, er: 0x6aa6d8, golgi: 0xe8a640,
  wall: 0xc9d48a, plantMembrane: 0xe2b070, vacuole: 0x9fd6d0, chloro: 0x3f9a3a, granum: 0x1f5e22, starch: 0xf1f0e4,
  bactWall: 0xc8b26a, bactCyto: 0xb9c7d6, dna: 0x6b4a2a, plasmid: 0x2f9d58, capsule: 0xd8d0a0, flagellum: 0xb8b8b0,
  chromA: 0xc8456a, chromB: 0xe0a030, lysosome: 0x7a2a3a
};

/** sphere-ish geometry displaced with smooth noise so no two structures look machine-made */
export function blobGeo(r, { seg = 40, amp = 0.08, freq = 1.3, seed = 0, sx = 1, sy = 1, sz = 1 } = {}) {
  const g = new THREE.SphereGeometry(r, seg, Math.max(8, Math.round(seg * 0.66)));
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = v.clone().normalize();
    const d = 1 + amp * noise3(n.x * freq + seed, n.y * freq + seed * 1.7, n.z * freq - seed);
    v.copy(n).multiplyScalar(r * d); v.x *= sx; v.y *= sy; v.z *= sz;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

export function tagPick(obj, id) { obj.traverse(o => { if (o.isMesh || o.isInstancedMesh) o.userData.pick = id; }); return obj; }

/** a meandering closed or open curve of points inside an ellipsoid */
export function walkInEllipsoid(rand, rx, ry, rz, n, step) {
  const pts = []; let p = V((rand() - 0.5) * rx, (rand() - 0.5) * ry, (rand() - 0.5) * rz);
  let dir = V(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize();
  for (let i = 0; i < n; i++) {
    dir.add(V(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(0.9)).normalize();
    const q = p.clone().addScaledVector(dir, step);
    const e = (q.x / rx) ** 2 + (q.y / ry) ** 2 + (q.z / rz) ** 2;
    if (e > 1) { dir.multiplyScalar(-1).add(p.clone().multiplyScalar(-0.5 / Math.max(rx, ry, rz))).normalize(); continue; }
    p = q; pts.push(p.clone());
  }
  return pts;
}

/** scatter instances of a geometry. sampler(i) returns a position */
export function scatter(geo, mat, count, sampler, rand, sMin = 0.8, sMax = 1.2, colors = null) {
  const m = new THREE.InstancedMesh(geo, mat, count);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), e = new THREE.Euler();
  for (let i = 0; i < count; i++) {
    const p = sampler(i);
    e.set(rand() * 6.28, rand() * 6.28, rand() * 6.28); q.setFromEuler(e);
    const k = sMin + (sMax - sMin) * rand(); s.set(k, k, k);
    M.compose(p, q, s); m.setMatrixAt(i, M);
    if (colors) m.setColorAt(i, new THREE.Color(colors[Math.floor(rand() * colors.length)]));
  }
  m.instanceMatrix.needsUpdate = true;
  return m;
}

export function randInSphere(rand, R, minR = 0) {
  for (let k = 0; k < 30; k++) { const v = V(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1); const l = v.length(); if (l <= 1 && l * R >= minR) return v.multiplyScalar(R); }
  return V(R * 0.5, 0, 0);
}

// ------------------------------------------------------------ organelles
/** Mitochondrion along x: translucent outer membrane, inner membrane with folded cristae (enlarged inner folds are visible through the outer membrane). */
export function mitochondrion(len = 4, rad = 1, seed = 1) {
  const g = new THREE.Group(), rand = rng(seed * 97 + 5);
  const outer = new THREE.Mesh(new THREE.CapsuleGeometry(rad, Math.max(0.01, len - 2 * rad), 6, 18), membraneMat(COL.mito, 0.42, 0.45, { key: 'mito-o' }));
  outer.rotation.z = Math.PI / 2; g.add(outer);
  const inner = new THREE.Mesh(new THREE.CapsuleGeometry(rad * 0.86, Math.max(0.01, len - 2 * rad), 6, 16), bioMat({ color: COL.mitoInner, opacity: 0.5, side: THREE.DoubleSide, key: 'mito-i', rimStrength: 0.2 }));
  inner.rotation.z = Math.PI / 2; g.add(inner);
  const n = Math.max(3, Math.round(len / rad * 2.2));
  const geos = [];
  for (let i = 0; i < n; i++) {
    const x = -len / 2 + rad * 0.7 + (i + 0.5) * (len - rad * 1.4) / n;
    const side = i % 2 ? 1 : -1;
    const bx = new THREE.BoxGeometry(rad * 0.09, rad * 1.15, rad * 1.35, 1, 4, 4);
    // bend each crista slightly so the folds look organic
    const p = bx.attributes.position;
    for (let k = 0; k < p.count; k++) { const yy = p.getY(k), zz = p.getZ(k); p.setX(k, p.getX(k) + 0.12 * rad * Math.sin(yy * 2.2 / rad + zz)); }
    bx.translate(x + (rand() - 0.5) * 0.1 * rad, side * rad * 0.2, 0);
    geos.push(bx);
  }
  const cr = new THREE.Mesh(mergeGeometries(geos), bioMat({ color: COL.crista, roughness: 0.6, key: 'crista', rimStrength: 0.1 }));
  g.add(cr);
  tagPick(g, 'mitochondrion');
  g.userData.kind = 'mitochondrion';
  return g;
}

export function ribosomeGeo(r = 0.2) {
  const a = new THREE.IcosahedronGeometry(r, 1), b = new THREE.IcosahedronGeometry(r * 0.72, 1);
  b.translate(r * 0.55, r * 0.55, 0);
  return mergeGeometries([a, b]);
}

/** Nucleus with a double nuclear envelope with pores, loosely spread chromatin (DNA) and a nucleolus. cut = wedge removed so the inside is visible. */
export function nucleus(r = 6, { cut = true, seed = 3, q = 1 } = {}) {
  const g = new THREE.Group(), rand = rng(seed);
  const phiLen = cut ? Math.PI * 1.5 : Math.PI * 2;
  const env = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32, 0, phiLen), bioMat({ color: COL.envelope, side: THREE.DoubleSide, roughness: 0.65, mottle: 0.25, rim: 0xc9b6ff, rimStrength: 0.15, key: 'nenv' }));
  const env2 = new THREE.Mesh(new THREE.SphereGeometry(r * 0.96, 48, 32, 0, phiLen), bioMat({ color: 0x5a3f92, side: THREE.DoubleSide, roughness: 0.7, key: 'nenv2' }));
  env.userData.label = 'Nuclear envelope';
  g.add(env, env2);
  // nuclear pores: small rings on the envelope
  const poreGeo = new THREE.TorusGeometry(r * 0.045, r * 0.016, 6, 12);
  const poreMat = bioMat({ color: 0xb8a4ec, roughness: 0.6, key: 'pore' });
  const pores = new THREE.InstancedMesh(poreGeo, poreMat, Math.round(90 * q));
  const M = new THREE.Matrix4(), qq = new THREE.Quaternion(), s = V(1, 1, 1);
  let k = 0;
  while (k < pores.count) {
    const n = V(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1).normalize();
    const sphAng = (Math.atan2(n.z, -n.x) + Math.PI * 2) % (Math.PI * 2);
    if (cut && sphAng > phiLen) continue;
    qq.setFromUnitVectors(V(0, 0, 1), n);
    M.compose(n.clone().multiplyScalar(r * 1.005), qq, s); pores.setMatrixAt(k++, M);
  }
  g.add(pores);
  tagPick(env, 'nucleus'); tagPick(env2, 'nucleus'); tagPick(pores, 'nucleus');
  // chromatin: DNA spread out as fine threads (not condensed chromosomes in a non-dividing cell)
  const chromMat = bioMat({ color: COL.chromatin, roughness: 0.75, key: 'chromatin', rim: 0x9a7ad8, rimStrength: 0.15 });
  const strands = Math.round(9 * q + 3);
  for (let i = 0; i < strands; i++) {
    const pts = walkInEllipsoid(rand, r * 0.85, r * 0.85, r * 0.85, 26, r * 0.22);
    if (pts.length < 4) continue;
    const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 4, r * 0.03, 5, false), chromMat);
    t.userData.pick = 'chromatin'; g.add(t);
  }
  const nl = new THREE.Mesh(blobGeo(r * 0.28, { seg: 24, amp: 0.15, seed }), bioMat({ color: COL.nucleolus, roughness: 0.8, key: 'nucleolus' }));
  nl.position.set(-r * 0.25, r * 0.1, r * 0.2); nl.userData.pick = 'nucleolus'; g.add(nl);
  // nucleoplasm haze
  const np = new THREE.Mesh(new THREE.SphereGeometry(r * 0.94, 32, 20, 0, phiLen), bioMat({ color: 0x8c74c4, opacity: 0.12, side: THREE.BackSide, key: 'nplasm' }));
  g.add(np);
  g.userData.kind = 'nucleus';
  return g;
}

/** Rough ER: stacked curved sheets studded with ribosomes (enrichment). Arranged as a partial shell around a centre. */
export function roughER(rIn, rand, { sheets = 4, arc = 2.2, height = 0.9, q = 1, ribGeo, ribMat } = {}) {
  const g = new THREE.Group();
  const mat = bioMat({ color: COL.er, side: THREE.DoubleSide, roughness: 0.6, opacity: 0.85, key: 'er', rimStrength: 0.18 });
  for (let i = 0; i < sheets; i++) {
    const rr = rIn + i * rIn * 0.13;
    const geo = new THREE.CylinderGeometry(rr, rr, rIn * height, 48, 6, true, 0, arc);
    const p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k); const w = 1 + 0.04 * Math.sin(y * 3 / rIn + i) + 0.03 * noise3(x * 0.4, y * 0.4, z * 0.4 + i); p.setXYZ(k, x * w, y, z * w); }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat); m.userData.pick = 'er'; g.add(m);
    if (ribGeo) {
      const n = Math.round(60 * q);
      const rib = scatter(ribGeo, ribMat, n, () => { const a = rand() * arc, y = (rand() - 0.5) * rIn * height; return V(Math.sin(a) * rr * 1.02, y, Math.cos(a) * rr * 1.02); }, rand, 0.8, 1.1);
      rib.userData.pick = 'ribosome'; g.add(rib);
    }
  }
  g.userData.kind = 'er';
  return g;
}

/** Golgi apparatus: stack of curved flattened sacs with budding vesicles (enrichment). */
export function golgi(size = 3, rand = rng(9)) {
  const g = new THREE.Group();
  const mat = bioMat({ color: COL.golgi, roughness: 0.6, key: 'golgi', rimStrength: 0.15 });
  for (let i = 0; i < 5; i++) {
    const w = size * (1 - Math.abs(i - 2) * 0.12);
    const geo = new THREE.SphereGeometry(w, 24, 8, 0, Math.PI * 2, 0.5, 0.45);
    geo.scale(1, 0.25, 0.55); geo.translate(0, i * size * 0.16 - w * 0.12, 0);
    const m = new THREE.Mesh(geo, mat); m.userData.pick = 'golgi'; g.add(m);
  }
  for (let i = 0; i < 10; i++) {
    const v = new THREE.Mesh(new THREE.SphereGeometry(size * (0.06 + 0.04 * rand()), 10, 8), mat);
    v.position.set((rand() - 0.5) * size * 2.2, size * (0.9 + rand() * 0.4) * (rand() < 0.5 ? 1 : -0.2), (rand() - 0.5) * size);
    v.userData.pick = 'vesicle'; g.add(v);
  }
  g.userData.kind = 'golgi';
  return g;
}

/** Chloroplast: lens-shaped double envelope, grana (stacks of thylakoid discs) linked by lamellae, a starch grain. Long axis along x. */
export function chloroplast(len = 5, seed = 2, { detail = true } = {}) {
  const g = new THREE.Group(), rand = rng(seed * 13 + 1);
  const outer = new THREE.Mesh(new THREE.SphereGeometry(len / 2, 28, 18), membraneMat(0x4fa844, detail ? 0.7 : 0.94, 0.5, { key: 'chl-o' + detail }));
  outer.scale.set(1, 0.42, 0.62); g.add(outer);
  if (detail) {
    const stroma = new THREE.Mesh(new THREE.SphereGeometry(len / 2 * 0.93, 24, 14), bioMat({ color: 0x8fc77e, opacity: 0.35, side: THREE.BackSide, key: 'stroma' }));
    stroma.scale.copy(outer.scale); g.add(stroma);
    const disc = new THREE.CylinderGeometry(len * 0.05, len * 0.05, len * 0.018, 14);
    const geos = [];
    const nG = Math.round(len * 2.6);
    for (let i = 0; i < nG; i++) {
      const x = (i / (nG - 1) - 0.5) * len * 0.62, z = (rand() - 0.5) * len * 0.3;
      const lim = Math.sqrt(Math.max(0, 1 - (2 * x / len) ** 2 - (2 * z / (len * 0.62)) ** 2)) * len * 0.21 * 0.8;
      const nD = Math.max(3, Math.min(9, Math.round(lim / (len * 0.024))));
      for (let k = 0; k < nD; k++) { const d = disc.clone(); d.translate(x, -nD * len * 0.0115 + k * len * 0.023, z); geos.push(d); }
    }
    // lamellae connecting grana
    for (let k = 0; k < 7; k++) { const b = new THREE.BoxGeometry(len * 0.55, len * 0.006, len * 0.02); b.rotateY((rand() - 0.5) * 0.6); b.translate(0, (rand() - 0.5) * len * 0.08, (k - 3) * len * 0.035); geos.push(b); }
    const gr = new THREE.Mesh(mergeGeometries(geos), bioMat({ color: COL.granum, roughness: 0.7, key: 'granum' }));
    gr.userData.pick = 'chloroplast'; g.add(gr);
    const st = new THREE.Mesh(blobGeo(len * 0.1, { seg: 16, amp: 0.2, seed }), bioMat({ color: COL.starch, roughness: 0.8, key: 'starch' }));
    st.scale.set(1.4, 0.8, 1); st.position.set(len * 0.18, -len * 0.03, len * 0.08); st.userData.pick = 'chloroplast'; g.add(st);
  }
  tagPick(g, 'chloroplast');
  g.userData.kind = 'chloroplast';
  return g;
}

// ------------------------------------------------------------ chromosomes and DNA
/** one chromatid as a tube from (0,-l/2) to (0,l/2) with the centromere at fraction c along its length; bend = x offset of the arm ends */
function chromatidGeo(l, r, c, bend) {
  const pts = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10, y = (t - 0.5) * l; const d = Math.abs(t - c); pts.push(V(bend * (d * 2.2) ** 1.4, y, 0)); }
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 10, false);
  // round end caps
  const a = new THREE.SphereGeometry(r, 10, 8); a.translate(pts[0].x, pts[0].y, 0);
  const b = new THREE.SphereGeometry(r, 10, 8); b.translate(pts[10].x, pts[10].y, 0);
  return mergeGeometries([geo.toNonIndexed(), a.toNonIndexed(), b.toNonIndexed()]);
}

/**
 * A condensed chromosome. sister = true: two identical sister chromatids joined at the centromere
 * (the familiar X shape seen only after DNA replication, when the cell is dividing). sister = false: a single chromatid.
 */
export function chromosome({ l = 3, r = 0.28, c = 0.4, color = COL.chromA, sister = true } = {}) {
  const g = new THREE.Group();
  const mat = bioMat({ color, roughness: 0.6, mottle: 0.35, mottleScale: 4, key: 'chr' + color });
  const left = new THREE.Mesh(chromatidGeo(l, r, c, -r * 1.1), mat);
  left.position.x = -r * 0.85; g.add(left);
  if (sister) { const right = new THREE.Mesh(chromatidGeo(l, r, c, r * 1.1), mat); right.position.x = r * 0.85; g.add(right); }
  const cen = new THREE.Mesh(new THREE.SphereGeometry(r * 0.9, 12, 10), bioMat({ color: 0x3a2050, key: 'centromere' }));
  cen.position.set(0, (c - 0.5) * l, 0); cen.scale.set(sister ? 1.9 : 1, 0.7, 1); if (!sister) cen.position.x = -r * 0.85;
  g.add(cen);
  tagPick(g, 'chromosome');
  g.userData = { kind: 'chromosome', left, right: g.children[1] !== cen ? g.children[1] : null, cen, pick: 'chromosome' };
  return g;
}

/** Simplified DNA double helix along y: two sugar-phosphate backbones and base pairs (shape + colour + letter in labels). */
export function dnaHelix({ turns = 3, radius = 1, pitch = 3.4, q = 1 } = {}) {
  const g = new THREE.Group(), L = turns * pitch, n = Math.round(turns * 10);
  const strand = (off) => { const pts = []; for (let i = 0; i <= turns * 24; i++) { const t = i / (turns * 24), a = t * turns * Math.PI * 2 + off; pts.push(V(Math.cos(a) * radius, (t - 0.5) * L, Math.sin(a) * radius)); } return new THREE.CatmullRomCurve3(pts); };
  const bb = bioMat({ color: 0x4f8fd8, roughness: 0.55, key: 'dna-bb' }), bb2 = bioMat({ color: 0xd88a4f, roughness: 0.55, key: 'dna-bb2' });
  g.add(new THREE.Mesh(new THREE.TubeGeometry(strand(0), turns * 48, radius * 0.12, 8), bb));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(strand(Math.PI * 0.8), turns * 48, radius * 0.12, 8), bb2));
  const cols = [0xe05050, 0x50b050, 0xe0c040, 0x5060e0], rand = rng(4);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, a = t * turns * Math.PI * 2, y = (t - 0.5) * L;
    const p1 = V(Math.cos(a) * radius, y, Math.sin(a) * radius), p2 = V(Math.cos(a + Math.PI * 0.8) * radius, y, Math.sin(a + Math.PI * 0.8) * radius);
    const k = Math.floor(rand() * 4), mid = p1.clone().lerp(p2, 0.5);
    [[p1, mid, cols[k]], [mid, p2, cols[k ^ 1]]].forEach(([a1, a2, c]) => {
      const len = a1.distanceTo(a2), cyl = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.07, radius * 0.07, len, 6), bioMat({ color: c, roughness: 0.6, key: 'base' + c }));
      cyl.position.copy(a1).lerp(a2, 0.5); cyl.quaternion.setFromUnitVectors(V(0, 1, 0), a2.clone().sub(a1).normalize()); g.add(cyl);
    });
  }
  tagPick(g, 'dna');
  return g;
}

/** closed loop (circular DNA): points around a wobbly circle, optionally folded */
export function circularDNA(radius, rand, { fold = 0, n = 40, tube = 0.05, color = COL.dna, squash = [1, 1, 1] } = {}) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2;
    const r = radius * (1 + fold * 0.45 * Math.sin(a * 5 + rand() * 0.4) + 0.08 * (rand() - 0.5));
    pts.push(V(Math.cos(a) * r * squash[0], fold * radius * 0.5 * Math.sin(a * 3 + 1) * squash[1] + (rand() - 0.5) * radius * 0.15, Math.sin(a) * r * squash[2]));
  }
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), n * 6, tube, 6, true);
  return new THREE.Mesh(geo, bioMat({ color, roughness: 0.7, key: 'cdna' + color, rimStrength: 0.12 }));
}

// ------------------------------------------------------------ cell envelopes
export function roundedBox(w, hgt, d, r, seg = 4, wobble = 0, seed = 0) {
  const geo = new RoundedBoxGeometry(w, hgt, d, seg, r);
  if (wobble) {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const n = 1 + wobble * noise3(x * 0.08 + seed, y * 0.08, z * 0.08 - seed); p.setXYZ(i, x * n, y * n, z * n); }
    geo.computeVertexNormals();
  }
  return geo;
}

/** random point near the inner surface of a box (half sizes hx,hy,hz), inset by d…d+t from the surface */
export function boxShellPoint(rand, hx, hy, hz, d, t) {
  const areas = [hy * hz, hy * hz, hx * hz, hx * hz, hx * hy, hx * hy], tot = areas.reduce((a, b) => a + b, 0);
  let u = rand() * tot, f = 0; while (u > areas[f]) { u -= areas[f]; f++; }
  const inset = d + rand() * t, ax = f >> 1, sign = f % 2 ? -1 : 1;
  const half = [hx, hy, hz], p = [0, 0, 0];
  for (let k = 0; k < 3; k++) p[k] = k === ax ? sign * (half[k] - inset) : (rand() * 2 - 1) * (half[k] - d - t);
  return { p: V(p[0], p[1], p[2]), normal: [V(1, 0, 0), V(-1, 0, 0), V(0, 1, 0), V(0, -1, 0), V(0, 0, 1), V(0, 0, -1)][f] };
}

/** Bacterium (rod, along x): optional capsule, cell wall (NOT cellulose), membrane, cytoplasm, ribosomes,
 * main circular DNA (folded into a nucleoid region, no nuclear membrane), plasmids, optional flagellum and pili. */
export function bacterium({ L = 40, R = 9, q = 1, seed = 8, capsule = true, flagellum = true, pili = true, ribosomes = 260, ribR = 0.45, plasmids = 3 } = {}) {
  const g = new THREE.Group(), rand = rng(seed), mid = Math.max(0.01, L - 2 * R);
  const mk = (r, mat, pick) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, mid, 10, 36), mat); m.rotation.z = Math.PI / 2; m.userData.pick = pick; return m; };
  const parts = {};
  if (capsule) { parts.capsule = mk(R * 1.16, bioMat({ color: COL.capsule, opacity: 0.16, side: THREE.DoubleSide, rimStrength: 0.25, rim: 0xf0e8c0, key: 'bcap' }), 'capsule'); g.add(parts.capsule); }
  parts.wall = mk(R, bioMat({ color: COL.bactWall, opacity: 0.38, side: THREE.DoubleSide, rimStrength: 0.35, rim: 0xe8d890, mottle: 0.35, mottleScale: 2, key: 'bwall' }), 'bacterial cell wall'); g.add(parts.wall);
  parts.membrane = mk(R * 0.93, membraneMat(COL.membrane, 0.26, 0.3, { key: 'bmem' }), 'cell membrane'); g.add(parts.membrane);
  // nucleoid: the single main circular chromosome, folded many times
  const nuc = new THREE.Group();
  for (let k = 0; k < 2; k++) {
    const pts = [];
    for (let i = 0; i < 90; i++) {
      const a = i / 90 * Math.PI * 2;
      pts.push(V(Math.cos(a) * L * 0.26 + Math.sin(a * 7 + k) * L * 0.07 + (rand() - 0.5) * L * 0.04, Math.sin(a * 5 + k * 2) * R * 0.38 + (rand() - 0.5) * R * 0.1, Math.sin(a) * R * 0.45 + Math.cos(a * 6) * R * 0.12));
    }
    if (k === 1) break;
    nuc.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 520, R * 0.035, 6, true), bioMat({ color: COL.dna, roughness: 0.7, key: 'nucleoid', rim: 0xd0a070, rimStrength: 0.15 })));
  }
  tagPick(nuc, 'circular DNA'); g.add(nuc); parts.dna = nuc;
  parts.plasmids = [];
  for (let i = 0; i < plasmids; i++) {
    const pl = circularDNA(R * (0.12 + 0.05 * rand()), rand, { tube: R * 0.028, color: COL.plasmid, fold: 0.15 });
    pl.position.set((i - (plasmids - 1) / 2) * L * 0.25 + (rand() - 0.5) * 2, (rand() < 0.5 ? 1 : -1) * R * 0.55, (rand() - 0.5) * R * 0.5);
    pl.rotation.set(rand() * 3, rand() * 3, rand() * 3); pl.userData.pick = 'plasmid'; g.add(pl); parts.plasmids.push(pl);
  }
  const rib = scatter(ribosomeGeo(ribR), bioMat({ color: 0xe0805a, roughness: 0.6, key: 'brib' }), Math.round(ribosomes * q), () => {
    for (;;) { const x = (rand() * 2 - 1) * (L / 2 - R * 0.2), y = (rand() * 2 - 1) * R * 0.85, z = (rand() * 2 - 1) * R * 0.85; const cx = Math.max(0, Math.abs(x) - mid / 2); if (cx * cx + y * y + z * z < (R * 0.85) ** 2) return V(x, y, z); }
  }, rand, 0.8, 1.15);
  rib.userData.pick = 'ribosome'; g.add(rib); parts.ribosomes = rib;
  if (flagellum) {
    const pts = []; for (let i = 0; i <= 120; i++) { const t = i / 120; pts.push(V(-L / 2 - t * L * 1.9, Math.sin(t * Math.PI * 7) * R * 0.45 * Math.min(1, t * 4), Math.cos(t * Math.PI * 7) * R * 0.45 * Math.min(1, t * 4))); }
    const f = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 360, R * 0.04, 6), bioMat({ color: COL.flagellum, roughness: 0.6, key: 'flag' }));
    f.userData.pick = 'flagellum'; const fg = new THREE.Group(); fg.add(f); g.add(fg); parts.flagellum = fg;
  }
  if (pili) {
    const pg = new THREE.Group(), pm = bioMat({ color: 0xd8d4b8, roughness: 0.7, key: 'pili' });
    for (let i = 0; i < Math.round(26 * q + 8); i++) {
      const x = (rand() * 2 - 1) * mid / 2, a = rand() * Math.PI * 2, n = V(0, Math.cos(a), Math.sin(a));
      const len = R * (0.35 + rand() * 0.4);
      const c = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.012, R * 0.012, len, 4), pm);
      c.position.set(x, 0, 0).addScaledVector(n, R + len / 2); c.quaternion.setFromUnitVectors(V(0, 1, 0), n); pg.add(c);
    }
    tagPick(pg, 'pili'); g.add(pg); parts.pili = pg;
  }
  g.userData.parts = parts;
  g.userData.kind = 'bacterium';
  return g;
}

// ------------------------------------------------------------ membranes and proteins
/** A patch of phospholipid bilayer in the xz plane (heads facing +y and −y), thickness t. Returns { group, heads, tails }. */
export function bilayer(w, d, { t = 2, spacing = 0.55, holes = [], seed = 2 } = {}) {
  const rand = rng(seed), pts = [];
  for (let x = -w / 2; x < w / 2; x += spacing) for (let z = -d / 2; z < d / 2; z += spacing) {
    const px = x + (rand() - 0.5) * spacing * 0.4, pz = z + (rand() - 0.5) * spacing * 0.4;
    if (holes.some(h => (px - h.x) ** 2 + (pz - h.z) ** 2 < h.r * h.r)) continue;
    pts.push([px, pz]);
  }
  const headR = spacing * 0.42;
  const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(headR, 10, 8), bioMat({ color: 0x3fb7b0, roughness: 0.55, key: 'lip-head', rimStrength: 0.1 }), pts.length * 2);
  const tailGeo = new THREE.CylinderGeometry(headR * 0.16, headR * 0.12, t * 0.42, 4);
  const tails = new THREE.InstancedMesh(tailGeo, bioMat({ color: 0xc9b98a, roughness: 0.8, key: 'lip-tail' }), pts.length * 4);
  const M = new THREE.Matrix4(), q0 = new THREE.Quaternion(), s1 = V(1, 1, 1);
  let hi = 0, ti = 0;
  pts.forEach(([x, z]) => {
    for (const side of [1, -1]) {
      M.compose(V(x, side * (t / 2), z), q0, s1); heads.setMatrixAt(hi++, M);
      for (const off of [-0.3, 0.3]) {
        const wig = (rand() - 0.5) * 0.25;
        const qq = new THREE.Quaternion().setFromEuler(new THREE.Euler(wig, 0, off * 0.25));
        M.compose(V(x + off * headR, side * (t / 2 - headR * 0.6 - t * 0.21), z), qq, s1); tails.setMatrixAt(ti++, M);
      }
    }
  });
  const g = new THREE.Group(); g.add(heads, tails);
  heads.userData.pick = 'phospholipid'; tails.userData.pick = 'phospholipid';
  return { group: g, heads, tails, count: pts.length };
}

/** channel protein through the membrane (along y), with a central pore */
export function channelProtein(r = 1.2, t = 2.6, color = 0x8a5bd0) {
  const prof = [V(r * 0.35, -t / 2), V(r, -t / 2), V(r * 1.08, -t * 0.25), V(r * 0.95, 0), V(r * 1.08, t * 0.25), V(r, t / 2), V(r * 0.35, t / 2), V(r * 0.3, 0), V(r * 0.35, -t / 2)].map(p => new THREE.Vector2(p.x, p.y));
  const m = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), bioMat({ color, roughness: 0.6, mottle: 0.3, key: 'chan' + color, rimStrength: 0.15 }));
  m.userData.pick = 'channel protein';
  return m;
}

/** carrier / pump protein: two lobes with a cleft that opens alternately to each side */
export function carrierProtein(r = 1.3, t = 2.8, color = 0x7a4cc8) {
  const g = new THREE.Group();
  const mat = bioMat({ color, roughness: 0.6, mottle: 0.3, key: 'carrier' + color, rimStrength: 0.15 });
  const a = new THREE.Mesh(blobGeo(r * 0.62, { seg: 24, amp: 0.1, sy: t / (r * 1.25), seed: 4 }), mat); a.position.x = -r * 0.48;
  const b = new THREE.Mesh(blobGeo(r * 0.62, { seg: 24, amp: 0.1, sy: t / (r * 1.25), seed: 7 }), mat); b.position.x = r * 0.48;
  g.add(a, b); g.userData.lobes = [a, b];
  tagPick(g, 'carrier protein');
  return g;
}

/** red blood cell: biconcave disc (lathe) */
export function redBloodCellGeo(r = 1) {
  const pts = [];
  for (let i = 0; i <= 24; i++) { const x = i / 24; const th = 0.18 + 0.62 * x * x * (1 - x * x) ** 0.5 * 1.4; pts.push(new THREE.Vector2(Math.max(0.001, x) * r, th * r * 0.5)); }
  for (let i = 24; i >= 0; i--) { const p = pts[i]; pts.push(new THREE.Vector2(p.x, -p.y)); }
  return new THREE.LatheGeometry(pts, 40);
}

export { rng };
