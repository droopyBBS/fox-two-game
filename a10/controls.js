// What the A-10 pilot holds or pulls: the centre stick, the two throttles, the gear handle and the
// canopy handle. Same interfaces as the other jets' (see a10/cockpit.js).
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { SWITCHES } from '../config/switches.js';
import { createSolids, block, cylinder, rounded } from '../cockpit/parts.js';
import { rod } from './shapes.js';
import { plate } from './labels.js';
import { TOP } from '../config/a10-layout.js';

const GRIP = 0x1b1d20, BLACK = 0x101113, METAL = 0x8a9096, RED = 0xb8281c, BONE = 0xb9ad8c;

// The stick grip lies between 0.09 and 0.19 above the pivot, where the gloved hand closes. The
// A-10's: a tall black grip on a cranked column, red weapon release and a grey trim hat on top.
export function createA10Stick() {
  const { stick } = COCKPIT;
  const stickPivot = new THREE.Group();
  stickPivot.position.set(stick.x, stick.y - 0.065, stick.z);
  const base = createSolids();
  rod(base, [0, -0.34, -0.02], [0, -0.17, -0.055], 0.022, 0x1d1f22, 12); // the cranked column
  rod(base, [0, -0.17, -0.055], [0, 0.04, -0.004], 0.022, 0x1d1f22, 12);
  base.add(new THREE.SphereGeometry(0.023, 12, 10), 0x1d1f22, [0, -0.17, -0.055]);
  base.add(cylinder(0.03, 0.055, 0.1, 14), BLACK, [0, -0.33, -0.022]);   // boot at the floor
  base.add(cylinder(0.027, 0.027, 0.03, 14), METAL, [0, 0.042, -0.004]); // the collar under the grip
  base.add(cylinder(0.009, 0.009, 0.012, 12), RED, [-0.014, 0.196, 0.006], [0.45, 0, 0]);
  base.add(cylinder(0.01, 0.011, 0.012, 12), 0xc9ccce, [0.012, 0.198, 0.004], [0.45, 0, 0]); // trim hat
  base.add(cylinder(0.007, 0.007, 0.01, 10), BLACK, [0.004, 0.182, 0.028], [1.2, 0, 0]);
  base.add(block(0.008, 0.03, 0.009), METAL, [0, 0.135, -0.028], [0.25, 0, 0]); // trigger
  base.add(rounded(0.012, 0.022, 0.012, 0.004), BLACK, [-0.022, 0.085, 0.012]);  // pinkie lever
  stickPivot.add(base.mesh());
  const grip = createSolids();
  grip.add(rounded(0.034, 0.11, 0.044, 0.016), GRIP, [0, 0.122, 0], [0.06, 0, 0]);
  grip.add(rounded(0.056, 0.045, 0.058, 0.018), GRIP, [0, 0.172, 0.002], [0.2, 0, 0]);
  grip.add(rounded(0.052, 0.014, 0.066, 0.006), GRIP, [0.004, 0.066, 0.006]);
  const stickGrip = new THREE.MeshLambertMaterial({ vertexColors: true });
  stickPivot.add(grip.mesh(stickGrip));
  return { stickPivot, stickGrip };
}

// Two chunky black throttle grips side by side on flat arms, moved as one, over two slots.
export function createA10Throttle() {
  const { throttle, throttleTravel } = COCKPIT;
  const lever = new THREE.Group();
  lever.position.set(throttle.x, throttle.y, throttle.z);
  const arms = createSolids(), grips = createSolids();
  for (const x of [-0.022, 0.022]) {
    arms.add(block(0.007, 0.095, 0.034), 0x1d1f22, [x, -0.035, 0.012]);
    grips.add(rounded(0.04, 0.056, 0.082, 0.016), GRIP, [x, 0.032, 0]);
  }
  // Switches on the right grip's inboard face and the left grip's front.
  arms.add(cylinder(0.012, 0.012, 0.01, 14), BLACK, [0.045, 0.036, -0.012], [0, 0, Math.PI / 2]);
  for (const [z, c] of [[0.01, 0xc9ccce], [0.028, 0xc9ccce]]) arms.add(block(0.008, 0.016, 0.012), c, [0.045, 0.026, z]);
  arms.add(block(0.012, 0.012, 0.008), RED, [0.026, 0.062, 0.02]);
  arms.add(block(0.03, 0.008, 0.012), BONE, [-0.022, 0.062, -0.012]);
  lever.add(arms.mesh());
  const throttleGrip = new THREE.MeshLambertMaterial({ vertexColors: true });
  lever.add(grips.mesh(throttleGrip));

  // The slots they slide in, with the raised guides between.
  const box = createSolids({ shade: true });
  for (const x of [-0.022, 0.022]) box.add(block(0.013, 0.004, throttleTravel + 0.09), BLACK, [throttle.x + x, TOP + 0.002, throttle.z]);
  for (const x of [-0.044, 0, 0.044]) box.add(block(0.008, 0.012, throttleTravel + 0.09), 0x6b6f66, [throttle.x + x, TOP + 0.006, throttle.z]);
  return { lever, throttleGrip, housing: box.mesh() };
}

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
  stem.add(block(0.01, 0.012, 0.05), METAL, [0, 0, 0.024]);
  lever.add(stem.mesh());
  const wheel = createSolids();
  wheel.add(cylinder(0.019, 0.019, 0.022, 18), 0xd4d8d2, [0, 0, 0.055], [0, 0, Math.PI / 2]);
  wheel.add(new THREE.TorusGeometry(0.019, 0.003, 8, 20), 0x9aa09a, [0, 0, 0.055], [0, Math.PI / 2, 0]);
  const knob = new THREE.MeshLambertMaterial({ vertexColors: true });
  lever.add(wheel.mesh(knob));
  group.add(lever);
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
  solids.add(rounded(0.022, 0.026, 0.03, 0.007), 0xc9ccce, [-0.038, 0, 0]);
  const knob = new THREE.MeshLambertMaterial({ vertexColors: true });
  pivot.add(solids.mesh(knob));
  group.add(pivot);
  const label = plate('CANOPY', [0.0, -0.036, 0.04], { width: 0.05 });
  group.add(label);
  function update(selectedOpen, inReach) {
    pivot.rotation.z = selectedOpen ? -0.45 : 0.45;
    knob.emissive.set(inReach ? 0x2f8f3a : 0x000000);
  }
  return { group, update };
}
