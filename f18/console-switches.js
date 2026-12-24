// The Hornet's live console controls: BATT, APU and ENG CRANK switches, the FCS RESET button, and the
// APU READY, L GEN and R GEN lights. Each stands at its exact F18_LAYOUT position, so the finger lands
// on it. update() takes what cockpit/cockpit.js passes to `switches.update` and, for the F-18,
// `lights` is lightsTwin() from sim/engine-start.js (its `knobs` say where each switch is).
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { COLORS as C, createSolids, cylinder, rounded } from '../cockpit/parts.js';
import { SWITCH_AT, LIGHT_AT, DROP, TOP } from './console-numbers.js';
import { lamp } from './console-lamps.js';

const top = TOP - DROP;   // the console surface in the world
const GREEN = '#38e060', AMBER = '#ffb020';
const HIGHLIGHT = 0x2f8f3a;

// A lever switch: fixed base, arm that leans, bright when a hand is near.
function lever(id) {
  const [x, , z] = SWITCH_AT[id];
  const arm = createSolids();
  arm.add(cylinder(0.004, 0.0048, 0.028, 10), C.metal, [0, 0.014, 0]);
  arm.add(rounded(0.011, 0.01, 0.011, 0.003), 0xc9ccd0, [0, 0.029, 0]);
  const pivot = new THREE.Group();
  pivot.position.set(x, top + 0.002, z);
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  pivot.add(arm.mesh(material));
  return { id, pivot, material };
}

export function createF18ConsoleSwitches() {
  const group = new THREE.Group();
  const levers = ['battery', 'apu', 'engCrank'].map(lever);
  for (const l of levers) group.add(l.pivot);

  // FCS RESET: a push button in its bezel; it sinks and glows when the flight computer is reset.
  const [fx, , fz] = SWITCH_AT.fcsReset;
  const cap = createSolids();
  cap.add(cylinder(0.0075, 0.008, 0.008, 14), 0xb9bdc2, [0, 0.004, 0]);
  const capMaterial = new THREE.MeshLambertMaterial({ vertexColors: true });
  const button = new THREE.Group();
  button.position.set(fx, top + 0.003, fz);
  button.add(cap.mesh(capMaterial));
  group.add(button);

  // Lights: APU READY on the left console, L GEN and R GEN on the right angled panel.
  const lean = COCKPIT.gear.lean;
  const [gx, gy, gz] = LIGHT_AT.genLights;
  const lift = 0.0045; // stands off the angled panel, over the plate printed there
  const place = (dx) => [gx + dx, gy + Math.sin(lean) * lift, gz + Math.cos(lean) * lift];
  const lamps = {
    apuReady: lamp('READY', GREEN, [0.034, 0.014], [LIGHT_AT.apuReady[0], top + 0.002, LIGHT_AT.apuReady[2]]),
    lGen: lamp('L GEN', AMBER, [0.026, 0.016], place(-0.015), [-lean, 0, 0]),
    rGen: lamp('R GEN', AMBER, [0.026, 0.016], place(0.015), [-lean, 0, 0]),
  };
  for (const l of Object.values(lamps)) group.add(l.mesh);

  // args: { master, test, jfs, mfd, ufc, hud, hmcs, inReach, powered, lights, gauges }
  function update({ inReach, lights = {} } = {}) {
    const knobs = lights.knobs ?? {};
    const pose = {
      battery: { x: knobs.battery ? -0.5 : 0.4 },          // ON is away from the pilot
      apu: { x: knobs.apu ? -0.5 : 0.4 },
      engCrank: { z: knobs.crank === 2 ? 0.5 : knobs.crank === 1 ? -0.5 : 0 }, // L, R, OFF in the middle
    };
    for (const { id, pivot, material } of levers) {
      pivot.rotation.set(pose[id].x ?? 0, 0, pose[id].z ?? 0);
      material.emissive.set(inReach === id ? HIGHLIGHT : 0x000000);
    }
    button.position.y = top + (knobs.fcs ? 0.001 : 0.003);
    capMaterial.emissive.set(inReach === 'fcsReset' ? HIGHLIGHT : knobs.fcs ? 0x0f5a1c : 0x000000);
    for (const [name, l] of Object.entries(lamps)) l.set(!!lights[name]);
  }

  return { group, update };
}
