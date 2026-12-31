// The A-10's working switches, knobs and lights, at the positions in the current layout (SWITCHES,
// read when the cockpit is built). The start list is the F-16's for now (TODO item 52).
import * as THREE from 'three';
import { SWITCHES, INDICATORS } from '../config/switches.js';
import { TOP, PANEL } from '../config/a10-layout.js';
import { createSolids, block, cylinder } from '../cockpit/parts.js';
import { canvasFace, words } from './labels.js';
import { airRefuel } from '../sim/refuel-state.js';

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
    } else if (spec.dial) { // a knob standing on a console, its white line turning
      pivot.position.set(x, TOP, z);
      solids.add(cylinder(0.0085, 0.01, 0.013, 14), 0x8d9195, [0, 0.0065, 0]);
      solids.add(block(0.0024, 0.001, 0.01), 0xffffff, [0, 0.0135, -0.004]);
    } else if (spec.lever) { // the grey RCVR handle, standing out of its slot
      const slot = createSolids();
      slot.add(block(0.008, 0.002, 0.075), 0x0f1011, [x, TOP + 0.001, z]);
      group.add(slot.mesh());
      pivot.position.set(x, TOP - 0.008, z);
      solids.add(cylinder(0.0035, 0.0035, 0.032, 8), 0x8d9195, [0, 0.016, 0]);
      solids.add(block(0.016, 0.016, 0.026), 0xb4b8bb, [0, 0.036, 0]);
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
    return { id: spec.id, turns: !!(spec.knob || spec.wheel), dial: !!spec.dial, pivot, material };
  });

  const G = '#38e060', A = '#ffb020', R = '#ff3b30';
  // Each lamp lies where its touch point is (the layout), so the two cannot drift apart.
  const light = (id, label, colour, width, height, dx = 0, dz = 0) => {
    const [x, , z] = INDICATORS.find((item) => item.id === id).at;
    return lamp(label, colour, width, height, x + dx, z + dz);
  };
  const lamps = {
    flcs: ['A', 'B', 'C', 'D'].map((n, i) => light('flcsLights', n, G, 0.015, 0.014, (i - 1.5) * 0.018)),
    jfsRun: [light('jfsRun', 'JFS RUN', G, 0.046, 0.018)],
    mainGen: [light('mainGen', 'MAIN GEN', G, 0.05, 0.018)],
    epuGen: [light('epu', 'EPU GEN', A, 0.05, 0.014, 0, -0.0075)],
    epuPmg: [light('epu', 'EPU PMG', A, 0.05, 0.014, 0, 0.0075)],
    engine: [light('engine', 'ENGINE', R, 0.0315, 0.0113)], // one cell each of the caution panel
    sec: [light('sec', 'SEC', A, 0.0315, 0.0113)],
  };
  for (const one of Object.values(lamps).flat()) group.add(one.mesh);

  // view: what updateCockpit (cockpit/cockpit.js) passes.
  function update(view) {
    const pose = { master: (view.master - 1) * 0.55, jfs: view.jfs ? -0.5 : 0.4, flcsTest: view.test ? -0.5 : 0.35,
      airRefuel: airRefuel.open() ? 0.65 : -0.65 }; // back is OPEN
    for (const { id, turns, dial, pivot, material } of controls) {
      const on = pose[id] ?? (view[id] ? -0.5 : 0.4);
      if (dial) pivot.rotation.y = 0.9 - 0.9 * (airRefuel.lightKnob() % 3); // OFF left, BRT right
      else if (turns) pivot.rotation.z = view[id] ? -0.9 : 0.9;
      else pivot.rotation.x = on;
      material.emissive.set(view.inReach === id ? 0x2f8f3a : 0x000000);
    }
    for (const [name, list] of Object.entries(lamps)) for (const one of list) one.set(!!view.lights[name]);
  }
  return { group, update };
}
