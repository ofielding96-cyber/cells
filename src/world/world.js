import * as THREE from 'three';
import { glowTexture } from './textures.js';
import { bioUniforms } from './materials.js';
import { buildLab } from './envs/lab.js';
import { buildPlant } from './envs/plantcell.js';
import { buildAnimal, buildBacterium, buildTissueAnimal, buildTissuePlant, buildColony } from './envs/cells.js';
import { buildGallery } from './envs/gallery.js';
import { buildTransport } from './envs/transport.js';
import { buildCellCycle } from './envs/cellcycle.js';
import { buildStemLab } from './envs/stemcells.js';

export const QUALITY = {
  high: { q: 1, pixelRatio: 1.5 },
  low: { q: 0.45, pixelRatio: 0.85 }
};

const BUILDERS = {
  lab: buildLab, animal: buildAnimal, plant: buildPlant, bacteria: buildBacterium,
  tissue_animal: buildTissueAnimal, tissue_plant: buildTissuePlant, colony: buildColony,
  gallery: buildGallery, transport: buildTransport, cellcycle: buildCellCycle, stem: buildStemLab
};
export const ENV_IDS = Object.keys(BUILDERS);
// distance (world units) within which hotspot markers are shown, per environment
const HS_RANGE = { gallery: 32, colony: 150, animal: 100, plant: 100, bacteria: 100, tissue_animal: 90, tissue_plant: 100, stem: 70, cellcycle: 60, transport: 60 };

/**
 * Holds the environments. Only the current one is in the scene; others are built on first
 * visit (so loading is quick on school laptops) and cached.
 */
export class World {
  constructor(scene, camera, renderer, qualityName = 'high') {
    this.scene = scene; this.camera = camera; this.renderer = renderer;
    this.qualityName = qualityName; this.q = QUALITY[qualityName].q;
    this.envs = {}; this.current = null; this.bioPaused = false;
    this.glow = glowTexture(64);
    this.clip = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1000);
    renderer.localClippingEnabled = true;
    scene.fog = new THREE.FogExp2(0x101820, 0.01);
    scene.background = new THREE.Color(0x101820);
    this.ray = new THREE.Raycaster();
    this.headlamp = new THREE.PointLight(0xfff4ea, 0.6, 40, 1.2); camera.add(this.headlamp);
  }
  get low() { return this.qualityName === 'low'; }

  async build(progress = () => {}) {
    progress(0.3, 'Setting up the research laboratory…');
    await new Promise(r => requestAnimationFrame(r));
    this.get('lab');
    progress(0.8, 'Calibrating the microscopes…');
  }

  get(id) {
    if (!this.envs[id]) {
      const env = BUILDERS[id]({ q: this.q, glow: this.glow, clip: this.clip, low: this.low });
      env.group.visible = false; this.scene.add(env.group);
      if (!env.hsRange && HS_RANGE[id]) env.hsRange = HS_RANGE[id];
      env.pickables = []; env.group.traverse(o => { if ((o.isMesh || o.isInstancedMesh) && !o.userData.noPick) env.pickables.push(o); });
      this.envs[id] = env;
    }
    return this.envs[id];
  }

  enter(id) {
    const env = this.get(id);
    if (this.current === env) return env;
    if (this.current) this.current.group.visible = false;
    env.group.visible = true; this.current = env;
    this.scene.fog.color.setHex(env.fog.color); this.scene.fog.density = env.fog.density;
    this.scene.background.setHex(env.fog.color);
    this.headlamp.intensity = env.walk ? 0 : 0.6;
    if (env.onEnter) env.onEnter();
    return env;
  }

  /** identify what is under a screen point (NDC). Returns { id, point, object } or null */
  pick(ndc) {
    const env = this.current; if (!env) return null;
    this.ray.setFromCamera(ndc, this.camera);
    const hits = this.ray.intersectObjects(env.pickables, false);
    for (const h of hits) {
      let o = h.object; if (!o.visible) continue;
      let vis = true; for (let p = o; p; p = p.parent) if (!p.visible) { vis = false; break; }
      if (!vis) continue;
      // clipped (cut-away) parts cannot be clicked
      if (o.material && o.material.clippingPlanes && o.material.clippingPlanes.some(pl => pl.distanceToPoint(h.point) < 0)) continue;
      const id = o.userData.pick || o.parent?.userData.pick;
      const station = o.userData.station;
      if (id || station) return { id, station, point: h.point, object: o, distance: h.distance };
    }
    return null;
  }

  update(dt, t) {
    if (!this.current) return;
    bioUniforms.uTime.value = t;
    if (!this.bioPaused || this.current.walk) this.current.update(dt, t);
  }
}
