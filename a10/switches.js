// The A-10's working switches, knobs and lights, at the positions in the current layout (SWITCHES,
// read when the cockpit is built). The start list is the F-16's for now (TODO item 52).
import * as THREE from 'three';
import { SWITCHES } from '../config/switches.js';
import { TOP, PANEL } from '../config/a10-layout.js';
import { createSolids, block, cylinder } from '../cockpit/parts.js';
import { canvasFace, words } from './labels.js';

// A light with its name on it, lying on a console: dim until lit.
function lamp(label, colour, width, height, x, z) {
  const face = canvasFace(width, height, Math.round(width * 3200), Math.round(height * 3200));
  face.mesh.position.set(x, TOP + 0.0025, z);
  face.mesh.rotation.x = -Math.PI / 2;
  const w = face.g.canvas.width, h = face.g.canvas.height;
  let was = null;
  const set = (lit) => {
    if (lit === was) return;
    was = lit;
    face.g.fillStyle = lit ? colour : '#24241f';
    face.g.fillRect(0, 0, w, h);
    words(face.g, label, w / 2, h / 2 + 1, Math.min(h * 0.6, w / label.length * 1.55), lit ? '#000' : '#8a855f');
    face.map.needsUpdate = true;
  };
  set(false);
  return { mesh: face.mesh, set };
}

export function createA10Switches() {
  const group = new THREE.Group();
  const controls = SWITCHES.filter((s) => !s.wall).map((spec) => {
    const [x, y, z] = spec.at;
    const front = z < PANEL + 0.05; // on the instrument panel: it points out at the pilot
    const pivot = new THREE.Group();
    const material = new THREE.MeshLambertMaterial({ vertexColors: true });
    const solids = createSolids();
    if (spec.knob || spec.wheel) {
      pivot.position.set(x, y, z - 0.012);
      solids.add(cylinder(0.0095, 0.011, 0.02, 16), 0x8d9195, [0, 0, 0], [Math.PI / 2, 0, 0]);
      solids.add(block(0.0028, 0.01, 0.002), 0xffffff, [0, 0.005, 0.011]);
    } else {
      const base = createSolids();
      if (front) {
        base.add(cylinder(0.007, 0.007, 0.004, 12), 0x17191b, [x, y, PANEL + 0.002], [Math.PI / 2, 0, 0]);
        pivot.position.set(x, y, PANEL + 0.003);
        solids.add(cylinder(0.0032, 0.0042, 0.02, 10), 0xaeb3b7, [0, 0, 0.01], [Math.PI / 2, 0, 0]);
        solids.add(new THREE.SphereGeometry(0.0055, 10, 8), 0xd8dbde, [0, 0, 0.021]);
      } else {
        base.add(cylinder(0.008, 0.008, 0.004, 12), 0x17191b, [x, TOP + 0.002, z]);
        pivot.position.set(x, TOP + 0.002, z);
        solids.add(cylinder(0.0036, 0.0048, 0.024, 10), 0xaeb3b7, [0, 0.012, 0]);
        solids.add(new THREE.SphereGeometry(0.0062, 10, 8), 0xd8dbde, [0, 0.026, 0]);
      }
      group.add(base.mesh());
    }
    pivot.add(solids.mesh(material));
    group.add(pivot);
    return { id: spec.id, turns: !!(spec.knob || spec.wheel), pivot, material };
  });

  const G = '#38e060', A = '#ffb020', R = '#ff3b30';
  const lamps = {
    flcs: ['A', 'B', 'C', 'D'].map((n, i) => lamp(n, G, 0.015, 0.014, -0.272 + i * 0.018, -0.2)),
    jfsRun: [lamp('JFS RUN', G, 0.046, 0.018, -0.245, -0.255)],
    mainGen: [lamp('MAIN GEN', G, 0.05, 0.018, 0.36, -0.29)],
    epuGen: [lamp('EPU GEN', A, 0.05, 0.014, 0.43, -0.2975)],
    epuPmg: [lamp('EPU PMG', A, 0.05, 0.014, 0.43, -0.2825)],
    engine: [lamp('ENGINE', R, 0.04, 0.02, 0.24, -0.43)],
    sec: [lamp('SEC', A, 0.04, 0.02, 0.24, -0.37)],
  };
  for (const one of Object.values(lamps).flat()) group.add(one.mesh);

  // view: what updateCockpit (cockpit/cockpit.js) passes.
  function update(view) {
    const pose = { master: (view.master - 1) * 0.55, jfs: view.jfs ? -0.5 : 0.4, flcsTest: view.test ? -0.5 : 0.35 };
    for (const { id, turns, pivot, material } of controls) {
      const on = pose[id] ?? (view[id] ? -0.5 : 0.4);
      if (turns) pivot.rotation.z = view[id] ? -0.9 : 0.9;
      else pivot.rotation.x = on;
      material.emissive.set(view.inReach === id ? 0x2f8f3a : 0x000000);
    }
    for (const [name, list] of Object.entries(lamps)) for (const one of list) one.set(!!view.lights[name]);
  }
  return { group, update };
}
