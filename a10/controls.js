// What the A-10 pilot holds or pulls: the centre stick and two throttles (grips.js), and here the gear
// handle and the canopy switch. Same interfaces as the other jets' (see a10/cockpit.js).
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { SWITCHES } from '../config/switches.js';
import { createSolids, block, cylinder, rounded } from '../cockpit/parts.js';
import { rod } from './shapes.js';
import { plate } from './labels.js';

export { createA10Stick, createA10Throttle } from './grips.js';

const BLACK = 0x101113, METAL = 0x8a9096, YELLOW = 0xd8b21a;

// The gear handle on the panel's lower left, with its wheel-shaped knob (red while the wheels
// travel) and the three green wheel lights above it.
export function createA10GearLever() {
  const { plate: at, lean, pivot } = COCKPIT.gear;
  const group = new THREE.Group(); // lies flat on the panel: x right, y up, z out to the pilot
  group.position.set(at.x, at.y, at.z);
  group.rotation.x = -lean;
  const lever = new THREE.Group();
  lever.position.set(...pivot);
  const stem = createSolids();
  stem.add(block(0.009, 0.012, 0.046), METAL, [0, 0, 0.022]);
  stem.add(cylinder(0.008, 0.008, 0.02, 10), BLACK, [0, 0, 0.004], [0, 0, Math.PI / 2]); // the pivot
  stem.add(cylinder(0.0065, 0.008, 0.012, 10), METAL, [0, 0, 0.043], [Math.PI / 2, 0, 0]);
  lever.add(stem.mesh());
  const wheel = createSolids();
  // A clear wheel-shaped knob: a fat tyre, spokes and a hub with the red lamp's lens.
  wheel.add(new THREE.TorusGeometry(0.0165, 0.0065, 8, 20), 0xd4d8d2, [0, 0, 0.055], [0, Math.PI / 2, 0]);
  wheel.add(cylinder(0.014, 0.014, 0.008, 18), 0xaab2ac, [0, 0, 0.055], [0, 0, Math.PI / 2]);
  for (const a of [0, Math.PI / 2]) wheel.add(block(0.01, 0.03, 0.005), 0xc4cac4, [0, 0, 0.055], [a, 0, 0]);
  wheel.add(cylinder(0.006, 0.006, 0.014, 10), 0xc86a5c, [0, 0, 0.055], [0, 0, Math.PI / 2]);
  const knob = new THREE.MeshLambertMaterial({ vertexColors: true });
  lever.add(wheel.mesh(knob));
  group.add(lever);
  const slot = createSolids(); // the gate the handle travels in
  slot.add(block(0.014, 0.075, 0.002), BLACK, [0, 0, 0.001]);
  for (const s of [-1, 1]) slot.add(block(0.004, 0.075, 0.008), METAL, [s * 0.009, 0, 0.003]);
  group.add(slot.mesh());
  const lamps = new THREE.MeshBasicMaterial({ color: 0x123018 });
  for (const [x, y] of [[0, 0.064], [-0.016, 0.047], [0.016, 0.047]]) {
    const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.0062, 14), lamps);
    lamp.position.set(x, y, 0.004);
    group.add(lamp);
  }

  let down = 0; // 0 handle up, 1 handle down
  function update({ gear, selected, inReach, powered = true, dt }) {
    down += THREE.MathUtils.clamp((selected ? 1 : 0) - down, -dt / 0.2, dt / 0.2);
    lever.rotation.x = 0.6 * (2 * down - 1);
    const moving = Math.abs(gear - (selected ? 1 : 0)) > 0.001;
    knob.emissive.set(moving && powered ? 0xb01810 : inReach ? 0x1f6f2a : 0x000000);
    lamps.color.set(gear > 0.999 && powered ? 0x35ff50 : 0x123018);
  }
  return { group, update };
}

// The canopy switch up on the right sill. Forward (up) is open.
export function createA10CanopyLever() {
  const [x, y, z] = SWITCHES.find((s) => s.id === 'canopy').at;
  const group = new THREE.Group();
  group.position.set(x, y, z);
  const pivot = new THREE.Group();
  pivot.position.x = 0.03;
  const stem = createSolids();
  rod(stem, [0, 0, 0], [-0.03, 0, 0], 0.005, METAL);
  pivot.add(stem.mesh());
  const solids = createSolids();
  solids.add(rounded(0.022, 0.012, 0.032, 0.005), 0xc9ccce, [-0.038, 0, 0]); // a flat paddle
  solids.add(cylinder(0.008, 0.008, 0.012, 10), METAL, [-0.022, 0, 0], [0, 0, Math.PI / 2]);
  const knob = new THREE.MeshLambertMaterial({ vertexColors: true });
  pivot.add(solids.mesh(knob));
  group.add(pivot);
  // The switch's guard: a plate with a yellow edge each side of its travel.
  const guard = createSolids();
  for (const s of [-1, 1]) {
    guard.add(block(0.03, 0.04, 0.004), BLACK, [0.018, 0, s * 0.024]);
    guard.add(block(0.03, 0.005, 0.006), YELLOW, [0.018, 0.022, s * 0.024]);
  }
  group.add(guard.mesh());
  const label = plate('CANOPY', [0.0, -0.036, 0.04], { width: 0.05 });
  group.add(label);
  function update(selectedOpen, inReach) {
    pivot.rotation.z = selectedOpen ? -0.45 : 0.45;
    knob.emissive.set(inReach ? 0x2f8f3a : 0x000000);
  }
  return { group, update };
}
