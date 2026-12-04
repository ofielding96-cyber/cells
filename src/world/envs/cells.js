import * as THREE from 'three';
import { makeEnv, vp, addLights, cytosol } from '../envkit.js';
import { bioMat, membraneMat } from '../materials.js';
import { V, COL, blobGeo, mitochondrion, nucleus, ribosomeGeo, scatter, randInSphere, roughER, golgi, chloroplast, roundedBox, boxShellPoint, bacterium, tagPick, rng, redBloodCellGeo } from '../parts.js';
import { celluloseTexture, speckleTexture } from '../textures.js';

// ======================================================================= ANIMAL CELL
// Model scale: the cell is ≈ 60 units across, representing a ≈ 20 µm cell, so 1 unit ≈ 0.33 µm.
// The nucleus (≈ 6 µm) and mitochondria (≈ 1.5–2 µm long) are drawn close to this scale.
// Ribosomes (≈ 25 nm) would be invisible at this scale, so they are drawn ≈ 4× enlarged (stated in the scale panel).
export function buildAnimal(ctx) {
  const { q, glow } = ctx, rand = rng(101);
  const env = makeEnv('animal', { unitUm: 1 / 3, radius: 95, fog: { color: 0x3a2a24, density: 0.012 } });
  const G = env.group;
  addLights(G, { sky: 0xfff0e0, ground: 0x402a20, hemi: 1.35, key: 1.5 });
  const S = V(1.15, 0.85, 1), R = 30;
  const inCell = (p, m = 0) => (p.x / (R * S.x - m)) ** 2 + (p.y / (R * S.y - m)) ** 2 + (p.z / (R * S.z - m)) ** 2 < 1;
  // cell membrane (outer surface) – irregular, flexible outline; no cell wall
  const memGeo = blobGeo(R, { seg: 72, amp: 0.06, freq: 1.4, seed: 2, sx: S.x, sy: S.y, sz: S.z });
  const mem = new THREE.Mesh(memGeo, membraneMat(COL.membrane, 0.24, 0.5, { key: 'a-mem' })); mem.userData.pick = 'cell membrane';
  const mem2 = new THREE.Mesh(memGeo, bioMat({ color: 0xf6d0a0, opacity: 0.1, side: THREE.BackSide, key: 'a-mem2' })); mem2.scale.setScalar(0.985); mem2.userData.pick = 'cytoplasm';
  G.add(mem, mem2);
  // nucleus with cutaway wedge so the genetic material is visible
  const NC = V(-5, 1.5, -4), NR = 9;
  const nuc = nucleus(NR, { cut: true, seed: 5, q }); nuc.position.copy(NC); nuc.rotation.y = Math.PI; G.add(nuc);
  env.solids.push({ c: NC.clone(), r: NR + 0.8 });
  // mitochondria – a pool of 60; the "energy demand" field task changes how many are shown
  const mitos = [];
  const okPos = (p) => inCell(p, 4) && p.distanceTo(NC) > NR + 3.5 && !mitos.some(m => m.position.distanceTo(p) < 5);
  const hero = mitochondrion(5.2, 1.45, 1); hero.position.set(13, -7, 6); hero.rotation.set(0.2, 0.6, 0.3); G.add(hero); mitos.push(hero);
  for (let i = 1; i < 60; i++) {
    let p; for (let k = 0; k < 60; k++) { p = randInSphere(rand, R * 1.05).multiply(S); if (okPos(p)) break; }
    const m = mitochondrion(4 + rand() * 2.2, 1.2 + rand() * 0.4, i + 1); m.position.copy(p); m.rotation.set(rand() * 3, rand() * 3, rand() * 3); G.add(m); mitos.push(m);
  }
  // order so that the shown subset is spread through the cell
  env.mitos = mitos;
  const showMitos = (n) => mitos.forEach((m, i) => { m.visible = i < n; });
  env.params.mitoCount = 18; showMitos(18);
  env.onSet.mitoCount = showMitos;
  // ribosomes, free in the cytoplasm (enlarged so they can be seen)
  const ribMat = bioMat({ color: COL.ribosome, roughness: 0.6, key: 'a-rib' }), ribGeo = ribosomeGeo(0.16);
  const ribs = scatter(ribGeo, ribMat, Math.round(900 * q + 250), () => { for (;;) { const p = randInSphere(rand, R * 1.05).multiply(S); if (inCell(p, 1.5) && p.distanceTo(NC) > NR + 1) return p; } }, rand, 0.8, 1.2);
  ribs.userData.pick = 'ribosome'; G.add(ribs);
  // beyond GCSE: rough ER and Golgi apparatus (hidden unless enrichment is on)
  const enrich = new THREE.Group();
  const er = roughER(NR + 1.6, rand, { sheets: 4, arc: 2.6, height: 1.1, q, ribGeo, ribMat }); er.position.copy(NC); er.rotation.y = 2.6; enrich.add(er);
  const go = golgi(3.4, rand); go.position.set(5, 8, -10); go.rotation.set(0.4, 0.8, 0.2); enrich.add(go);
  enrich.visible = false; G.add(enrich);
  env.onSet.enrich = (v) => { enrich.visible = !!v; };
  // cytoskeleton fibres (faint) and dissolved molecules: the cytoplasm is crowded, not empty
  const fib = []; for (let i = 0; i < 60; i++) { const a = randInSphere(rand, R).multiply(S), b = randInSphere(rand, R).multiply(S); if (inCell(a, 2) && inCell(b, 2)) fib.push(a, b); }
  const fibers = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(fib), new THREE.LineBasicMaterial({ color: 0xffe0b8, transparent: true, opacity: 0.18 }));
  fibers.userData.noPick = true; G.add(fibers);
  const cyto = cytosol(Math.round(2600 * q + 600), () => { for (;;) { const p = randInSphere(rand, R * 1.1).multiply(S); if (inCell(p, 0.5)) return p; } }, 0xffe8c8, 0.35, 0.45, glow);
  cyto.userData.noPick = true; G.add(cyto);
  // extracellular fluid outside: a few neighbouring cell outlines far away for context
  for (let i = 0; i < 4; i++) {
    const nb = new THREE.Mesh(blobGeo(26, { seg: 32, amp: 0.08, seed: 10 + i }), membraneMat(0xd8a070, 0.12, 0.35, { key: 'a-nb' }));
    const a = i * 1.6 + 0.4; nb.position.set(Math.cos(a) * 78, (i - 1.5) * 18, Math.sin(a) * 78 - 20); nb.userData.noPick = true; G.add(nb);
  }
  // reconstruct-a-cell task: hide groups until the pupil selects them
  const parts = { membrane: [mem, mem2], nucleus: [nuc], mitochondria: mitos, ribosomes: [ribs], cytoplasm: [cyto, fibers] };
  env.onSet.build = (built) => {
    Object.entries(parts).forEach(([k, objs]) => objs.forEach((o, i) => { o.visible = !built || built.includes(k); if (k === 'mitochondria' && (!built || built.includes(k))) o.visible = i < env.params.mitoCount; }));
  };
  env.anchors = {
    membrane: V(0, R * S.y * 0.98, 10), nucleus: NC.clone().add(V(0, NR + 1.2, 0)), chromatin: NC.clone().add(V(3, 1, 4)), nucleolus: NC.clone().add(V(-1, 3, 3)),
    envelope: NC.clone().add(V(6.5, -3, 4.5)), mito: hero.position.clone().add(V(0, 2.4, 0)), cristae: hero.position.clone().add(V(1.6, 0, 1)), ribosome: V(16, 4, 10),
    cytoplasm: V(8, -12, 14), er: NC.clone().add(V(-6, 8, -6)), golgi: V(5, 10, -10), outside: V(0, 0, R + 4), scale: V(-20, -10, 14)
  };
  env.vps = {
    a_out: vp([0, 14, 84], [0, 0, 0]),
    a_in: vp([18, 6, 20], [-5, 1.5, -4]),
    a_mito: vp([15.5, -4.5, 13], [13, -7, 6])
  };
  let t0 = 0;
  env.updaters.push((dt, t) => { t0 += dt; mitos.forEach((m, i) => { if (m.visible) m.rotation.x += Math.sin(t * 0.3 + i) * 0.0008; }); cyto.rotation.y = Math.sin(t * 0.05) * 0.01; });
  return env;
}

// ======================================================================= PLANT CELL
// Model scale: 1 unit ≈ 1 µm. The cell is ≈ 50 × 30 × 30 µm; chloroplasts ≈ 5 µm; mitochondria ≈ 2 µm;
// nucleus ≈ 10 µm. Ribosomes (≈ 25 nm) are drawn ≈ 12× enlarged so that they are visible.
export function buildPlant(ctx) {
  const { q, glow, clip } = ctx, rand = rng(202);
  const env = makeEnv('plant', { unitUm: 1, radius: 80, fog: { color: 0x1f3324, density: 0.008 } });
  const G = env.group;
  addLights(G, { sky: 0xf4fff0, ground: 0x203a20, hemi: 1.35, key: 1.5 });
  const HX = 25, HY = 15, HZ = 15;
  // cellulose cell wall (outside the membrane) – clipped for the cutaway view
  const ct = celluloseTexture(256); ct.repeat.set(3, 2);
  const wallMat = bioMat({ color: COL.wall, map: ct, opacity: 0.55, side: THREE.DoubleSide, rimStrength: 0.25, rim: 0xeef6c0, mottle: 0.2, clip: [clip] });
  const wall = new THREE.Mesh(roundedBox(HX * 2 + 2, HY * 2 + 2, HZ * 2 + 2, 4, 5, 0.03, 3), wallMat); wall.userData.pick = 'cell wall'; G.add(wall);
  const wallIn = new THREE.Mesh(roundedBox(HX * 2 + 0.6, HY * 2 + 0.6, HZ * 2 + 0.6, 4, 5, 0.03, 3), bioMat({ color: 0xb8c880, opacity: 0.25, side: THREE.BackSide, clip: [clip] })); G.add(wallIn); wallIn.userData.pick = 'cell wall';
  // cell membrane, pressed against the wall when turgid
  const cytoGroup = new THREE.Group(); G.add(cytoGroup);
  const memMat = membraneMat(COL.plantMembrane, 0.22, 0.45, { clip: [clip] });
  const mem = new THREE.Mesh(roundedBox(HX * 2, HY * 2, HZ * 2, 4, 4.5, 0.03, 3), memMat); mem.userData.pick = 'cell membrane'; cytoGroup.add(mem);
  // nucleus in the thin layer of cytoplasm, bulging into the vacuole
  const NC = V(-9, 9.5, 4), NR = 5;
  const nuc = nucleus(NR, { cut: true, seed: 9, q: q * 0.6 }); nuc.position.copy(NC); nuc.rotation.y = -0.6; cytoGroup.add(nuc);
  env.solids.push({ c: NC.clone(), r: NR + 0.5 });
  // large permanent vacuole containing cell sap: ≈ 80% of the cell volume; dented by the nucleus
  const vacGeo = roundedBox(HX * 2 - 4.5, HY * 2 - 4.5, HZ * 2 - 4.5, 5, 6, 0.06, 7);
  { const p = vacGeo.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const d = v.distanceTo(NC); if (d < NR + 1.2) { v.sub(NC).setLength(NR + 1.2).add(NC); p.setXYZ(i, v.x, v.y, v.z); } } vacGeo.computeVertexNormals(); }
  const vacMat = bioMat({ color: COL.vacuole, opacity: 0.2, side: THREE.DoubleSide, rim: 0xc8fff6, rimStrength: 0.45, mottle: 0.1, depthWrite: false, clip: [clip] });
  const vac = new THREE.Mesh(vacGeo, vacMat); vac.userData.pick = 'permanent vacuole'; G.add(vac);
  const sap = cytosol(Math.round(500 * q + 150), () => V((rand() - 0.5) * (HX * 2 - 8), (rand() - 0.5) * (HY * 2 - 8), (rand() - 0.5) * (HZ * 2 - 8)), 0xd8fff8, 0.3, 0.35, glow);
  sap.userData.noPick = true; G.add(sap);
  // organelles in the cytoplasm layer between membrane and vacuole
  const organelles = [];
  const place = (obj, d, t) => { for (let k = 0; k < 50; k++) { const { p, normal } = boxShellPoint(rand, HX, HY, HZ, d, t); if (p.distanceTo(NC) > NR + 2.5 && p.distanceTo(V(10, -8, 6)) > 6 && p.distanceTo(V(4, -10, 11)) > 5 && !organelles.some(o => o.position.distanceTo(p) < 3.2)) { obj.position.copy(p); obj.userData.normal = normal; obj.userData.p0 = p.clone(); return true; } } return false; };
  const heroC = chloroplast(5.5, 1); heroC.position.set(10, -12.9, 3); heroC.userData.p0 = heroC.position.clone(); heroC.rotation.set(0, 0.4, 0); cytoGroup.add(heroC); organelles.push(heroC);
  for (let i = 0; i < Math.round(34 * q + 12); i++) {
    const c = chloroplast(4.4 + rand() * 1.4, i + 2, { detail: q >= 1 || i < 10 });
    if (!place(c, 1.6, 0.4)) continue;
    // lie flat against the cell surface
    c.quaternion.setFromUnitVectors(V(0, 1, 0), c.userData.normal); c.rotateY(rand() * 3);
    cytoGroup.add(c); organelles.push(c);
  }
  for (let i = 0; i < Math.round(16 * q + 6); i++) { const m = mitochondrion(1.8 + rand() * 0.6, 0.45, 50 + i); if (!place(m, 1.2, 0.5)) continue; m.rotation.set(rand() * 3, rand() * 3, rand() * 3); cytoGroup.add(m); organelles.push(m); }
  const ribs = scatter(ribosomeGeo(0.17), bioMat({ color: COL.ribosome, key: 'p-rib' }), Math.round(700 * q + 200), () => boxShellPoint(rand, HX, HY, HZ, 0.6, 1.4).p, rand);
  ribs.userData.pick = 'ribosome'; cytoGroup.add(ribs);
  const cyto = cytosol(Math.round(1500 * q + 400), () => boxShellPoint(rand, HX, HY, HZ, 0.3, 1.9).p, 0xf0ffe0, 0.22, 0.4, glow); cyto.userData.noPick = true; cytoGroup.add(cyto);
  // neighbouring cells (different sizes and shapes): a plant cell is part of a tissue
  const nbMat = bioMat({ color: COL.wall, map: ct, opacity: 0.35, side: THREE.DoubleSide, rimStrength: 0.2, key: 'p-nb' });
  [[V(0, 0, -HZ * 2 - 6), [56, 34, 26]], [V(HX * 2 + 4, 4, 0), [32, 40, 30]], [V(-HX * 2 - 6, -3, 2), [36, 28, 32]], [V(4, -HY * 2 - 5, 0), [48, 24, 30]]].forEach(([p, s], i) => {
    const nb = new THREE.Mesh(roundedBox(s[0], s[1], s[2], 4, 4, 0.05, 20 + i), nbMat); nb.position.copy(p); nb.userData.noPick = true; G.add(nb);
  });
  // turgor: the external solution changes vacuole volume; in a concentrated solution the membrane pulls away from the wall (plasmolysis)
  env.params.turgor = 1;
  env.onSet.turgor = (v) => {
    // v: 1 = turgid, 0.5 = flaccid, 0 = plasmolysed
    const vs = 0.62 + 0.38 * v;
    vac.scale.set(vs, 0.55 + 0.45 * v, vs);
    const ms = v >= 0.5 ? 1 : 0.72 + 0.56 * v; // the membrane stays against the wall until the cell is flaccid
    mem.scale.set(ms, v >= 0.5 ? 1 : 0.62 + 0.76 * v, ms);
    organelles.forEach(o => { const s = V(ms, mem.scale.y, ms); o.position.copy(o.userData.p0).multiply(s); });
    nuc.position.copy(NC).multiply(V(ms, mem.scale.y, ms));
    ribs.scale.set(ms, mem.scale.y, ms); cyto.scale.copy(ribs.scale);
  };
  env.params.cutaway = true;
  env.onSet.cutaway = (v) => { clip.constant = v ? 7 : 1000; };
  env.anchors = {
    wall: V(-14, HY + 1.6, -6), membrane: V(14, HY - 0.3, -8), vacuole: V(4, -2, 0), chloro: heroC.position.clone().add(V(0, 2.8, 0)), nucleus: NC.clone().add(V(0, NR + 0.8, 0)),
    mito: V(-18, -12, 10), ribosome: V(18, 12.5, 12), cytoplasm: V(-20, -13, 6), sap: V(-3, 6, -2), grana: heroC.position.clone().add(V(1.5, 1.6, 1.8))
  };
  env.vps = {
    p_out: vp([10, 22, 62], [0, 0, 0]),
    p_in: vp([4, -9, 11], [12, -12.5, 2]),
    p_chloro: vp([10, -7.6, 7.4], [10, -12.9, 3])
  };
  env.onEnterVp = (id) => env.set('cutaway', id === 'p_out');
  return env;
}

// ======================================================================= BACTERIAL CELL
// Model scale: the rod is 40 units long, representing a ≈ 2 µm bacterium, so 1 unit ≈ 0.05 µm (50 nm).
// At this scale ribosomes (≈ 20 nm) are drawn at about their true relative size. DNA strands are drawn thicker than real.
export function buildBacterium(ctx) {
  const { q, glow } = ctx, rand = rng(303);
  const env = makeEnv('bacteria', { unitUm: 0.05, radius: 110, fog: { color: 0x1b2633, density: 0.009 } });
  const G = env.group;
  addLights(G, { sky: 0xeef4ff, ground: 0x203040, hemi: 1.35, key: 1.6 });
  const b = bacterium({ L: 40, R: 9, q, ribosomes: 700, ribR: 0.22 });
  G.add(b);
  const P = b.userData.parts;
  env.solids.push(); // the probe may pass through the envelope to look inside
  const cyto = cytosol(Math.round(1200 * q + 300), () => { for (;;) { const x = (rand() * 2 - 1) * 24, y = (rand() * 2 - 1) * 8, z = (rand() * 2 - 1) * 8; const cx = Math.max(0, Math.abs(x) - 11); if (cx * cx + y * y + z * z < 64) return V(x, y, z); } }, 0xdce8ff, 0.18, 0.4, glow);
  cyto.userData.noPick = true; G.add(cyto);
  env.onSet.capsule = (v) => { if (P.capsule) P.capsule.visible = v; };
  env.onSet.flagellum = (v) => { if (P.flagellum) P.flagellum.visible = v; };
  env.onSet.pili = (v) => { if (P.pili) P.pili.visible = v; };
  env.params = { capsule: true, flagellum: true, pili: true };
  env.updaters.push((dt) => { if (P.flagellum) P.flagellum.rotation.x += dt * 6; });
  env.anchors = {
    wall: V(-4, 9.6, 3), membrane: V(6, -8.2, 3), cytoplasm: V(12, 4, -4), dna: V(-6, 2.5, 2), plasmid: P.plasmids[0].position.clone().add(V(0, 1.8, 0)), plasmid2: P.plasmids[2].position.clone().add(V(0, 1.6, 0)),
    ribosome: V(14, -3, 5), flagellum: V(-48, 6, 0), capsule: V(0, 11, -4), pili: V(8, 12.5, 2), nomito: V(16, 2, 5)
  };
  env.vps = {
    b_out: vp([12, 16, 60], [-6, 0, 0]),
    b_in: vp([6, 2, 5.2], [-6, 1, -2])
  };
  return env;
}

// ======================================================================= TISSUE VIEWS
/** squamous epithelium (e.g. the lining of the cheek): sheets of flattened cells, each with a nucleus. Illustrative; ≈ 1 unit = 2 µm. */
export function buildTissueAnimal(ctx) {
  const { q } = ctx, rand = rng(404);
  const env = makeEnv('tissue_animal', { unitUm: 2, radius: 90, fog: { color: 0x2b2030, density: 0.012 } });
  const G = env.group; addLights(G, { sky: 0xfff0f4, ground: 0x402030, hemi: 1.3 });
  const cellMat = bioMat({ color: 0xe8b8c8, opacity: 0.8, roughness: 0.7, rimStrength: 0.3, rim: 0xffd8e8, mottle: 0.3, key: 'ta-cell' });
  const nucMat = bioMat({ color: COL.nucleus, roughness: 0.6, key: 'ta-nuc' });
  for (let layer = 0; layer < 3; layer++) {
    for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
      const r = 6 + rand() * 2.2;
      const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.96, 1.6 + layer * 0.6, 6 + Math.floor(rand() * 3)), cellMat);
      c.position.set(i * 11 + (j % 2) * 5.5 + (rand() - 0.5) * 2, -layer * 2.4, j * 9.6 + (rand() - 0.5) * 2); c.rotation.y = rand() * 3;
      c.scale.set(1, 1, 0.9 + rand() * 0.2); c.userData.pick = 'epithelial cell'; G.add(c);
      if (layer === 0 || rand() < 0.3) { const n = new THREE.Mesh(blobGeo(1.3, { seg: 14, amp: 0.1, seed: i * 7 + j }), nucMat); n.scale.set(1.2, 0.6, 1); n.position.copy(c.position).add(V(0, 0.9, 0)); n.userData.pick = 'nucleus'; G.add(n); }
    }
  }
  env.anchors = { cell: V(0, 2.5, 0), nucleus: V(11, 2.2, 9.6), layers: V(-30, -3, 50) };
  env.vps = { a_tissue: vp([0, 38, 48], [0, -2, 0]) };
  return env;
}

/** leaf tissue section: upper epidermis (no chloroplasts), palisade mesophyll (many chloroplasts), spongy mesophyll with air spaces. ≈ 1 unit = 2 µm. */
export function buildTissuePlant(ctx) {
  const { q } = ctx, rand = rng(505);
  const env = makeEnv('tissue_plant', { unitUm: 2, radius: 90, fog: { color: 0x18281a, density: 0.012 } });
  const G = env.group; addLights(G, { sky: 0xf6fff0, ground: 0x203020, hemi: 1.35 });
  const wall = bioMat({ color: COL.wall, opacity: 0.6, side: THREE.DoubleSide, rimStrength: 0.3, rim: 0xf0ffc0, key: 'tp-wall' });
  const chl = new THREE.MeshStandardMaterial({ color: COL.chloro, roughness: 0.6 });
  const chGeo = new THREE.SphereGeometry(0.9, 10, 8); chGeo.scale(1, 0.55, 0.75);
  const chlPos = [];
  // upper epidermis: flat, transparent cells without chloroplasts
  for (let i = -5; i <= 5; i++) for (let j = -2; j <= 2; j++) { const c = new THREE.Mesh(new THREE.BoxGeometry(9.2, 4, 9.2), wall); c.position.set(i * 9.6, 26, j * 9.6); c.userData.pick = 'epidermis cell (no chloroplasts)'; G.add(c); }
  // palisade mesophyll: tall columns packed with chloroplasts
  for (let i = -8; i <= 8; i++) for (let j = -3; j <= 3; j++) {
    const x = i * 6, z = j * 6.4, c = new THREE.Mesh(new THREE.CapsuleGeometry(2.6, 12, 4, 14), wall); c.position.set(x, 15, z); c.userData.pick = 'palisade cell'; G.add(c);
    for (let k = 0; k < 14; k++) { const a = rand() * 6.28; chlPos.push(V(x + Math.cos(a) * 2.2, 15 + (rand() - 0.5) * 13, z + Math.sin(a) * 2.2)); }
  }
  // spongy mesophyll: rounded irregular cells with air spaces between them
  for (let i = 0; i < 60; i++) {
    const p = V((rand() - 0.5) * 100, -2 + rand() * 9, (rand() - 0.5) * 42);
    const c = new THREE.Mesh(blobGeo(3.2 + rand() * 1.6, { seg: 18, amp: 0.25, freq: 1.6, seed: i }), wall); c.position.copy(p); c.userData.pick = 'spongy mesophyll cell'; G.add(c);
    for (let k = 0; k < 6; k++) chlPos.push(p.clone().add(randInSphere(rand, 3)));
  }
  const ch = scatter(chGeo, chl, chlPos.length, (i) => chlPos[i], rand, 0.9, 1.1); ch.userData.pick = 'chloroplast'; G.add(ch);
  env.anchors = { epidermis: V(0, 29.5, 22), palisade: V(6, 24, 22), spongy: V(-10, 9, 23), air: V(20, 4, 22) };
  env.vps = { p_tissue: vp([0, 22, 75], [0, 12, 0]) };
  return env;
}

/** a bacterial colony on agar, at the same scale as a red blood cell for comparison. 1 unit = 0.2 µm (calibrated relative sizes). */
export function buildColony(ctx) {
  const { q } = ctx, rand = rng(606);
  const env = makeEnv('colony', { unitUm: 0.2, radius: 120, fog: { color: 0x1a2230, density: 0.008 } });
  const G = env.group; addLights(G, { sky: 0xf0f4ff, ground: 0x30302a, hemi: 1.35 });
  const agar = new THREE.Mesh(new THREE.CircleGeometry(160, 48), bioMat({ color: 0xc8b070, map: speckleTexture('#d0b878', 'rgba(120,90,40,0.25)'), roughness: 0.9, key: 'agar' }));
  agar.rotation.x = -Math.PI / 2; agar.userData.pick = 'agar (nutrient jelly)'; G.add(agar);
  // rods 2 µm × 0.5 µm = 10 × 2.5 units
  const geo = new THREE.CapsuleGeometry(1.25, 7.5, 4, 10); geo.rotateZ(Math.PI / 2);
  const n = Math.round(420 * q + 120);
  const bact = scatter(geo, bioMat({ color: 0xb8c4d8, roughness: 0.6, key: 'col-b', rimStrength: 0.2 }), n, () => { const a = rand() * 6.28, r = 40 * Math.sqrt(rand()); return V(Math.cos(a) * r, 1.25 + (rand() < 0.3 ? 2.4 : 0), Math.sin(a) * r); }, rand, 0.95, 1.05);
  // keep rods lying flat
  { const M = new THREE.Matrix4(), p = V(), qq = new THREE.Quaternion(), s = V(); for (let i = 0; i < n; i++) { bact.getMatrixAt(i, M); M.decompose(p, qq, s); qq.setFromEuler(new THREE.Euler(0, rand() * 6.28, 0)); M.compose(p, qq, s); bact.setMatrixAt(i, M); } bact.instanceMatrix.needsUpdate = true; }
  bact.userData.pick = 'bacterium'; G.add(bact);
  // a red blood cell (≈ 7.5 µm) at the same scale, for comparison
  const rbc = new THREE.Mesh(redBloodCellGeo(18.75), bioMat({ color: 0xc8302e, roughness: 0.55, key: 'col-rbc' })); rbc.position.set(62, 5, 10); rbc.userData.pick = 'red blood cell (same scale)'; G.add(rbc);
  env.anchors = { colony: V(0, 8, 0), rbc: V(62, 14, 10), single: V(30, 5, -10) };
  env.vps = { b_colony: vp([30, 46, 92], [20, 0, 0]) };
  return env;
}

export { tagPick };
