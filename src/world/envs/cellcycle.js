import * as THREE from 'three';
import { makeEnv, vp, addLights, cytosol, clampBox } from '../envkit.js';
import { bioMat, membraneMat } from '../materials.js';
import { V, COL, blobGeo, chromosome, dnaHelix, mitochondrion, ribosomeGeo, tagPick, randInSphere, rng } from '../parts.js';

// The cell cycle in a model cell with only FOUR chromosomes (two pairs) so they can be counted.
// Real human body cells have 46 chromosomes (23 pairs). Illustrative scale, not calibrated.
//
// u in [0,1) runs through the GCSE stages:
//   0.00–0.45  growth: the cell grows and the number of sub-cellular structures (mitochondria, ribosomes) increases
//   0.20–0.38  (within growth) DNA replication: every chromosome is copied, forming two identical chromatids
//   0.45–0.85  mitosis: one set of chromosomes is pulled to each end of the cell and the nucleus divides
//   0.85–1.00  cytokinesis: the cytoplasm and cell membrane divide to form two identical cells
export const CC_STAGES = [
  { id: 'growth', name: 'Growth (interphase)', from: 0, to: 0.45 }, { id: 'replication', name: 'DNA replication (interphase)', from: 0.2, to: 0.38 },
  { id: 'mitosis', name: 'Mitosis', from: 0.45, to: 0.85 }, { id: 'cytokinesis', name: 'Cytokinesis', from: 0.85, to: 1 }
];
// optional, beyond the GCSE requirement: names of the phases of mitosis
const SUB = [[0.45, 'prophase'], [0.56, 'metaphase'], [0.66, 'anaphase'], [0.76, 'telophase'], [0.85, 'cytokinesis']];
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function buildCellCycle(ctx) {
  const { q } = ctx, rand = rng(512);
  const env = makeEnv('cellcycle', { unitUm: null, fog: { color: 0x13202c, density: 0.009 }, radius: 140 });
  const G = env.group;
  addLights(G, { sky: 0xfff2e6, ground: 0x2a2030, hemi: 1.3, key: 1.5 });

  // ---------------- cell membrane: deformable sphere (growth + cleavage furrow)
  const R0 = 12;
  const memGeo = new THREE.SphereGeometry(1, 64, 44), base = memGeo.attributes.position.array.slice();
  const mem = new THREE.Mesh(memGeo, membraneMat(COL.membrane, 0.16, 0.5)); mem.userData.pick = 'cell membrane'; mem.renderOrder = 2; G.add(mem);
  const cyto = new THREE.Mesh(memGeo, new THREE.MeshBasicMaterial({ color: COL.cytoplasmAnimal, transparent: true, opacity: 0.07, side: THREE.BackSide, depthWrite: false })); cyto.userData.noPick = true; G.add(cyto);
  const shapeCell = (r, pinch, stretch) => {
    const p = memGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2];
      const X = x * r * stretch, k = 1 - pinch * Math.exp(-(((X / (r * 0.55))) ** 2)) * 0.98;
      // with a deep pinch the two halves round up into two cells
      const lobe = pinch > 0 ? 1 + pinch * 0.25 * (1 - Math.exp(-(((X / (r * 0.7))) ** 2))) : 1;
      p.setXYZ(i, X, y * r * k * lobe, z * r * k * lobe);
    }
    p.needsUpdate = true; memGeo.computeVertexNormals();
  };

  // ---------------- nucleus envelope (breaks down during mitosis, then two new envelopes form)
  const envMat = membraneMat(COL.envelope, 0.3, 0.4);
  const mkEnvelope = () => { const m = new THREE.Mesh(blobGeo(1, { seg: 40, amp: 0.04, seed: 3 }), envMat.clone()); m.userData.pick = 'nucleus'; G.add(m); return m; };
  const nuc = mkEnvelope(), nucA = mkEnvelope(), nucB = mkEnvelope();

  // ---------------- organelles that increase in number during growth
  const MITO_MAX = 22, mitos = [];
  for (let i = 0; i < MITO_MAX; i++) {
    const m = mitochondrion(2.4, 0.7, 10 + i); const p = randInSphere(rand, 1);
    m.userData.home = V(p.x, p.y * 0.8, p.z); m.userData.order = i; m.rotation.set(rand() * 6, rand() * 6, 0); G.add(m); mitos.push(m);
  }
  const RIBO = Math.round(500 * Math.max(0.5, q));
  const ribo = new THREE.InstancedMesh(ribosomeGeo(0.13), bioMat({ color: COL.ribosome, key: 'cc-ribo' }), RIBO); ribo.userData.pick = 'ribosome';
  const riboHome = []; for (let i = 0; i < RIBO; i++) riboHome.push(randInSphere(rand, 1));
  G.add(ribo);
  const cytoPts = cytosol(Math.round(500 * q), () => randInSphere(rand, R0 * 0.85), 0xffffff, 0.12, 0.25); G.add(cytoPts);

  // ---------------- chromosomes: 2 pairs. Each chromosome = 2 chromatids (after replication).
  // Pair 1: long (shades of rose), pair 2: short (shades of amber). One of each pair came from each parent.
  const DEF = [
    { l: 4.2, c: 0.38, color: 0xc8456a, home: V(-1.8, 1.4, 0.6), eq: V(0, 3.3, 0.6) },
    { l: 4.2, c: 0.38, color: 0xe07a96, home: V(1.6, -1.2, -0.8), eq: V(0, -1.1, -0.7) },
    { l: 2.6, c: 0.3, color: 0xe0a030, home: V(0.8, 1.9, -1.4), eq: V(0, 1.1, 1.6) },
    { l: 2.6, c: 0.3, color: 0xf0c060, home: V(-1.2, -1.9, 1.2), eq: V(0, -3.3, 0.5) }
  ];
  const chroms = DEF.map((d, i) => {
    const a = chromosome({ l: d.l, r: 0.32, c: d.c, color: d.color, sister: false });
    const b = chromosome({ l: d.l, r: 0.32, c: d.c, color: d.color, sister: false });
    b.scale.x = -1; // mirror image: the two sister chromatids form the X shape
    [a, b].forEach(o => tagPick(o, 'chromosome'));
    G.add(a, b);
    // decondensed chromatin: a long, thin, tangled thread of the same colour
    const pts = []; let p = d.home.clone();
    for (let k = 0; k < 26; k++) { pts.push(p.clone()); p.add(V((rand() - 0.5) * 1.6, (rand() - 0.5) * 1.6, (rand() - 0.5) * 1.6)); if (p.length() > 5) p.multiplyScalar(0.8); }
    const tGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.09, 6);
    const thr = (o) => { const m = new THREE.Mesh(tGeo, new THREE.MeshStandardMaterial({ color: d.color, roughness: 0.6, transparent: true, opacity: 1 })); m.userData.pick = 'chromosome'; m.position.copy(o); G.add(m); return m; };
    const tA = thr(V()), tB = thr(V(0.15, 0.12, 0));
    // daughter-nucleus chromatin threads
    const dA = thr(V()), dB = thr(V());
    return { d, a, b, tA, tB, dA, dB, rot: V(rand() * 3, rand() * 3, rand() * 3) };
  });

  // ---------------- spindle fibres (beyond the GCSE requirement, but they show WHAT pulls the chromosomes apart)
  const spPos = new Float32Array(chroms.length * 4 * 3 + 20 * 6);
  const spGeo = new THREE.BufferGeometry(); spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
  const spindle = new THREE.LineSegments(spGeo, new THREE.LineBasicMaterial({ color: 0x9fe8de, transparent: true, opacity: 0.5 })); spindle.userData.noPick = true; spindle.frustumCulled = false; G.add(spindle);

  const cc = env.cc = { u: 0.02, speed: 1 / 70, playing: true, stage: 'growth', sub: null, dna: 1, nuclei: 1, cells: 1, chromCount: 4, chromatidsPerChrom: 1, radius: R0 };
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = V();
  const tmp = V();
  function apply() {
    const u = cc.u;
    // growth: from the size of a newly formed daughter cell up to full size
    const grow = 0.8 + 0.2 * sm(0, 0.45, u);
    const r = R0 * grow; cc.radius = r;
    const pinch = sm(0.83, 0.99, u), stretch = 1 + 0.25 * sm(0.62, 0.85, u);
    cytoPts.material.opacity = 0.25 * (1 - sm(0.82, 0.9, u));
    shapeCell(r, pinch, stretch); mem.scale.setScalar(1); cyto.scale.setScalar(0.995);
    // DNA replication: amount of DNA doubles
    const rep = sm(0.2, 0.38, u); cc.dna = 1 + rep; cc.chromatidsPerChrom = rep > 0.5 ? 2 : 1;
    // nucleus envelope: present in interphase, fades in prophase, two new ones in telophase
    const nR = 5.3 * grow;
    nuc.scale.setScalar(nR); nuc.material.opacity = 0.3 * (1 - sm(0.47, 0.55, u)); nuc.visible = nuc.material.opacity > 0.01;
    const newEnv = sm(0.77, 0.86, u), poleX = 8.5 * stretch;
    [nucA, nucB].forEach((n, i) => { n.visible = newEnv > 0.01; n.material.opacity = 0.3 * newEnv; n.scale.setScalar(3.6 + 0.6 * newEnv); n.position.set((i ? 1 : -1) * poleX * 0.88, 0, 0); });
    cc.nuclei = newEnv > 0.5 ? 2 : nuc.visible ? 1 : 0;
    cc.cells = pinch > 0.97 ? 2 : 1;
    // chromosomes
    const cond = sm(0.45, 0.53, u) * (1 - sm(0.78, 0.86, u));  // condensed (visible as X shapes / single chromatids)
    const toEq = sm(0.5, 0.58, u), apart = sm(0.66, 0.77, u);
    let si = 0;
    const poleL = V(-r * stretch * 0.86, 0, 0), poleR = V(r * stretch * 0.86, 0, 0);
    chroms.forEach((c, i) => {
      const home = c.d.home.clone().multiplyScalar(grow), eq = c.d.eq.clone();
      const centre = home.clone().lerp(eq, toEq);
      const sep = 0.32 * 0.85 * 0; // chromatids touch at the centromere
      const dx = apart * (poleX - 1.2 + Math.abs(eq.y) * 0.15);
      const sc = (0.35 + 0.65 * cond) * 1.35;
      c.a.visible = cond > 0.02; c.b.visible = cond > 0.02 && cc.chromatidsPerChrom === 2;
      c.a.scale.set(sc, sc, sc); c.b.scale.set(-sc, sc, sc);
      // orientation: random in prophase, long axis across the equator (sisters facing opposite poles) at metaphase
      // metaphase: chromosomes line up along the middle of the cell (each centromere on the equator),
      // tilted towards the viewer so all four can be seen and counted
      eq.set(0, -4.6 + i * 3.05, 0); centre.copy(home).lerp(eq, toEq);
      const rx = c.rot.x * (1 - toEq) + 1.15 * toEq, ry = c.rot.y * (1 - toEq), rz = c.rot.z * (1 - toEq);
      c.a.rotation.set(rx, ry, rz); c.b.rotation.set(rx, ry, rz);
      c.a.position.copy(centre).add(V(-dx - sep, 0, 0)); c.b.position.copy(centre).add(V(dx + sep, 0, 0));
      // during anaphase chromatids trail behind their centromere (pulled at the centromere)
      if (apart > 0 && apart < 1) { c.a.rotation.z += apart * (1 - apart) * 2.4; c.b.rotation.z -= apart * (1 - apart) * 2.4; }
      // interphase chromatin threads; second copy appears during replication
      const thin = 1 - sm(0.45, 0.52, u);
      c.tA.visible = thin > 0.01; c.tA.material.opacity = thin; c.tA.scale.setScalar(grow);
      c.tB.visible = thin > 0.01 && rep > 0.02; c.tB.material.opacity = thin * rep; c.tB.scale.setScalar(grow);
      const dt = sm(0.8, 0.88, u);
      [c.dA, c.dB].forEach((m, k) => { m.visible = dt > 0.01; m.material.opacity = dt; m.scale.setScalar(0.62); m.position.set((k ? 1 : -1) * poleX * 0.88, 0, 0); });
      // spindle fibres from each pole to each chromatid's centromere
      if (cond > 0.3 && toEq > 0.05) {
        [[c.a, poleL], [c.b, poleR]].forEach(([o, pole]) => { if (!o.visible) { spPos.fill(0, si, si + 6); si += 6; return; } o.updateMatrixWorld(); o.userData.cen.getWorldPosition(tmp); spPos.set([pole.x, pole.y, pole.z, tmp.x, tmp.y, tmp.z], si); si += 6; });
      } else { spPos.fill(0, si, si + 12); si += 12; }
    });
    const showSp = sm(0.5, 0.56, u) * (1 - sm(0.76, 0.8, u));
    for (let k = 0; k < 20; k++) { const a = Math.floor(k / 2) / 10 * Math.PI * 2 + 0.3, pole = k % 2 ? poleR : poleL; spPos.set(showSp > 0.05 ? [pole.x, 0, 0, 0, Math.cos(a) * 4 * showSp, Math.sin(a) * 4 * showSp] : [0, 0, 0, 0, 0, 0], si); si += 6; }
    spGeo.attributes.position.needsUpdate = true; spindle.visible = showSp > 0.05; spindle.material.opacity = 0.5 * showSp;
    // chromosome count per cell stays 4: before replication each chromosome is one molecule; after, two identical chromatids
    cc.chromCount = 4;
    // organelles: number increases during growth
    const nM = Math.round(11 + 11 * sm(0.02, 0.44, u));
    mitos.forEach((m, i) => {
      m.visible = i < nM;
      const h = m.userData.home, side = h.x < 0 ? -1 : 1;
      // keep organelles out of the nucleus, and split them between the daughter cells at division
      const p = tmp.copy(h).multiplyScalar(r * 0.82);
      if (p.length() < nR + 1.6) p.setLength(nR + 1.6 + (i % 3));
      p.x = p.x * stretch + side * 5 * pinch; if (Math.abs(p.x) < 4 * pinch) p.x = side * 4 * pinch;
      m.position.copy(p);
    });
    const nR2 = Math.round(RIBO * (0.5 + 0.5 * sm(0.02, 0.44, u)));
    for (let i = 0; i < RIBO; i++) {
      const p = tmp.copy(riboHome[i]).multiplyScalar(r * 0.88); if (p.length() < nR + 0.5) p.setLength(nR + 0.5 + (i % 5) * 0.4);
      p.x = p.x * stretch + Math.sign(p.x) * 2.5 * pinch; const k = 1 - pinch * Math.exp(-(((p.x / (r * 0.55))) ** 2)) * 0.9; p.y *= k; p.z *= k;
      M.compose(p, Q, S.set(1, 1, 1)); ribo.setMatrixAt(i, M);
    }
    ribo.count = nR2; ribo.instanceMatrix.needsUpdate = true;
    // stage labels
    cc.stage = u < 0.45 ? (u >= 0.2 && u < 0.38 ? 'replication' : 'growth') : u < 0.85 ? 'mitosis' : 'cytokinesis';
    cc.sub = u >= 0.45 ? SUB.filter(s => u >= s[0]).pop()[1] : 'interphase';
  }
  env.setU = (u) => { cc.u = ((u % 1) + 1) % 1; apply(); };
  env.jumpTo = (stage) => { const s = { growth: 0.08, replication: 0.29, mitosis: 0.6, cytokinesis: 0.975, prophase: 0.5, metaphase: 0.6, anaphase: 0.71, telophase: 0.8 }[stage]; if (s != null) env.setU(s); };
  env.onSet.playing = (v) => { cc.playing = !!v; };
  env.onSet.speed = (v) => { cc.speed = v / 70; };
  env.onSet.stage = (v) => { cc.playing = false; env.jumpTo(v); };
  env.onSet.u = (v) => env.setU(v);
  env.updaters.push((dt) => {
    if (cc.playing) { let u = cc.u + dt * cc.speed; if (u >= 1) u = 0.001; cc.u = u; apply(); }
    mitos.forEach((m, i) => { if (m.visible) m.rotation.y += dt * 0.1 * (i % 2 ? 1 : -1); });
  });
  apply();

  // ---------------- chromosome → DNA: from a condensed chromosome down to the double helix and a gene
  const DX = 70;
  const big = chromosome({ l: 14, r: 1.1, c: 0.38, color: 0xc8456a, sister: true });
  big.position.set(DX - 8, 0, 0); big.rotation.z = 0.15; tagPick(big, 'chromosome'); G.add(big);
  // the chromatid's fibre unwinds: a coil of decreasing tightness leading out to a straight helix
  const fibPts = [];
  for (let i = 0; i <= 160; i++) { const t = i / 160, a = t * 26, rr = 0.9 * (1 - t) + 0.05; fibPts.push(V(DX - 8.6 + t * 9 + Math.cos(a) * rr, 5.4 - t * 6 + Math.sin(a) * rr * 0.6, Math.sin(a) * rr)); }
  const fiber = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fibPts), 400, 0.18, 6), bioMat({ color: 0xd0607e, roughness: 0.6, key: 'fiber' }));
  fiber.userData.pick = 'dna'; G.add(fiber);
  const helix = dnaHelix({ turns: 5, radius: 1.1, pitch: 3.4, q }); helix.rotation.z = -Math.PI / 2; helix.position.set(DX + 9.5, -0.6, 0); G.add(helix);
  const gene = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 6.8, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0x4fd1c5, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
  gene.rotation.z = -Math.PI / 2; gene.position.set(DX + 12, -0.6, 0); gene.userData.pick = 'gene'; G.add(gene);
  const geneRing = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.06, 6, 48), new THREE.MeshBasicMaterial({ color: 0x4fd1c5 }));
  [-3.4, 3.4].forEach(o => { const g2 = geneRing.clone(); g2.rotation.y = Math.PI / 2; g2.position.set(DX + 12 + o, -0.6, 0); g2.userData.noPick = true; G.add(g2); });
  const l2 = new THREE.PointLight(0xffffff, 60, 60, 1.6); l2.position.set(DX, 10, 14); G.add(l2);

  env.vps = { cc_cell: vp([5, 5, 29], [0, 0, 0]), cc_dna: vp([DX + 2, 4, 24], [DX + 2, 0, 0]) };
  env.anchors = {
    cc_mem: V(0, 11.8, 0), cc_nuc: V(-3, 4.5, 3), cc_chrom: V(0, 0, 4), cc_mito: V(-9, -3, 4),
    dna_chrom: V(DX - 8, 6.5, 0), dna_fibre: V(DX - 3, 2.5, 1), dna_helix: V(DX + 6, 1, 1), dna_gene: V(DX + 12, 1.6, 1)
  };
  env.bounds = (p) => clampBox(p, V(-40, -30, -40), V(DX + 40, 30, 50));
  return env;
}
