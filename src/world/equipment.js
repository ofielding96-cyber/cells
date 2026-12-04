import * as THREE from 'three';
import { V } from './parts.js';

// Laboratory equipment models (used in the hub laboratory and the investigation viewers).
const M = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.1, ...extra });
const glass = () => new THREE.MeshStandardMaterial({ color: 0xdff4ff, roughness: 0.1, metalness: 0, transparent: true, opacity: 0.28, depthWrite: false });
const part = (geo, mat, pos, name) => { const m = new THREE.Mesh(geo, mat); m.position.set(...pos); if (name) m.userData.part = name; return m; };

/** Light microscope, ≈ 0.35 units tall per 10 cm (overall ≈ 1.2 units). Parts are named for labelling: eyepiece, nosepiece, objectives, stage, clips, coarse, fine, light, arm, base. */
export function microscope() {
  const g = new THREE.Group(), white = M(0xe8ecef), dark = M(0x2a2f36), chrome = M(0xb8c0c8, { metalness: 0.6, roughness: 0.3 });
  const parts = {};
  parts.base = part(new THREE.BoxGeometry(0.55, 0.08, 0.7), white, [0, 0.04, 0.05], 'base');
  parts.light = part(new THREE.CylinderGeometry(0.07, 0.08, 0.06, 20), M(0xfff6c8, { emissive: 0xfff0a0, emissiveIntensity: 0.6 }), [0, 0.11, 0.12], 'light source');
  parts.arm = part(new THREE.BoxGeometry(0.14, 0.75, 0.16), white, [0, 0.45, -0.18], 'arm'); parts.arm.rotation.x = -0.12;
  parts.stage = part(new THREE.BoxGeometry(0.42, 0.03, 0.38), dark, [0, 0.36, 0.1], 'stage');
  parts.clips = new THREE.Group(); parts.clips.userData.part = 'stage clips';
  [-0.12, 0.12].forEach(x => parts.clips.add(part(new THREE.BoxGeometry(0.03, 0.012, 0.16), chrome, [x, 0.382, 0.1])));
  parts.diaphragm = part(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 16), dark, [0, 0.33, 0.12], 'diaphragm');
  parts.coarse = part(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 24), dark, [0.12, 0.3, -0.18], 'coarse focus'); parts.coarse.rotation.z = Math.PI / 2;
  parts.fine = part(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 20), chrome, [0.18, 0.3, -0.18], 'fine focus'); parts.fine.rotation.z = Math.PI / 2;
  const head = part(new THREE.BoxGeometry(0.16, 0.14, 0.32), white, [0, 0.82, -0.04]); head.rotation.x = 0.25; g.add(head);
  parts.nosepiece = part(new THREE.CylinderGeometry(0.1, 0.08, 0.06, 20), chrome, [0, 0.68, 0.1], 'nosepiece');
  parts.objectives = new THREE.Group(); parts.objectives.userData.part = 'objective lenses';
  [[-0.05, 0.08, 0.09], [0.05, 0.1, 0.11], [0, 0.12, 0.07]].forEach(([x, l, r], i) => {
    const o = part(new THREE.CylinderGeometry(0.022, 0.028, l, 12), chrome, [x, 0.62 - l / 2, 0.1 + (i === 2 ? -0.05 : 0.02)]); o.userData.objective = [4, 10, 40][i]; parts.objectives.add(o);
  });
  parts.eyepiece = part(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 14), dark, [0, 0.98, 0.1], 'eyepiece'); parts.eyepiece.rotation.x = -0.6;
  Object.values(parts).forEach(p => g.add(p));
  g.userData.parts = parts;
  return g;
}

export function petriDish({ r = 0.12, discs = 4, zones = [], plate = 0xe0c890 } = {}) {
  const g = new THREE.Group();
  g.add(part(new THREE.CylinderGeometry(r, r, 0.012, 32), M(plate, { roughness: 0.8 }), [0, 0.006, 0]));
  g.add(part(new THREE.CylinderGeometry(r * 1.03, r * 1.03, 0.025, 32, 1, true), glass(), [0, 0.012, 0]));
  for (let i = 0; i < discs; i++) {
    const a = i / discs * Math.PI * 2, d = V(Math.cos(a) * r * 0.55, 0.014, Math.sin(a) * r * 0.55);
    if (zones[i]) { const z = part(new THREE.CircleGeometry(zones[i], 24), M(0xf4ecd4, { roughness: 0.9 }), [d.x, 0.0125, d.z]); z.rotation.x = -Math.PI / 2; g.add(z); }
    g.add(part(new THREE.CylinderGeometry(r * 0.08, r * 0.08, 0.004, 16), M(0xffffff), [d.x, d.y, d.z]));
  }
  return g;
}

export function tubeRack({ n = 5, levels = [], potato = true } = {}) {
  const g = new THREE.Group();
  g.add(part(new THREE.BoxGeometry(0.12 * n + 0.08, 0.03, 0.12), M(0xd8dde2), [0, 0.12, 0]));
  g.add(part(new THREE.BoxGeometry(0.12 * n + 0.08, 0.02, 0.12), M(0xd8dde2), [0, 0.01, 0]));
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 0.12;
    g.add(part(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 16, 1, true), glass(), [x, 0.13, 0]));
    const lv = levels[i] ?? 0.14;
    g.add(part(new THREE.CylinderGeometry(0.027, 0.027, lv, 16), M(0x9ed4f4, { transparent: true, opacity: 0.6, roughness: 0.2 }), [x, 0.03 + lv / 2, 0]));
    if (potato) { const p = part(new THREE.CylinderGeometry(0.009, 0.009, 0.1, 10), M(0xe8d8a0, { roughness: 0.9 }), [x, 0.08, 0]); p.rotation.z = 0.25; g.add(p); }
  }
  return g;
}

export function beaker(h = 0.18, r = 0.08, fill = 0x9ed4f4) {
  const g = new THREE.Group();
  g.add(part(new THREE.CylinderGeometry(r, r * 0.95, h, 24, 1, true), glass(), [0, h / 2, 0]));
  g.add(part(new THREE.CylinderGeometry(r * 0.93, r * 0.9, h * 0.55, 24), M(fill, { transparent: true, opacity: 0.55, roughness: 0.2 }), [0, h * 0.28, 0]));
  return g;
}

export function balance() {
  const g = new THREE.Group();
  g.add(part(new THREE.BoxGeometry(0.3, 0.07, 0.34), M(0xe8ecef), [0, 0.035, 0]));
  g.add(part(new THREE.CylinderGeometry(0.1, 0.1, 0.01, 24), M(0xc0c8d0, { metalness: 0.6 }), [0, 0.075, -0.03]));
  g.add(part(new THREE.BoxGeometry(0.16, 0.04, 0.01), M(0x1a3a2a, { emissive: 0x2a8a5a, emissiveIntensity: 0.5 }), [0, 0.05, 0.172]));
  return g;
}
