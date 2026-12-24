// The Hornet's two throttles: side by side in a quadrant on the left console, joined by a bar. The game
// drives them as one lever (cockpit.js moves `lever` along z), so both grips live in one group whose
// origin is the quadrant's middle, the same convention as the F-16's (cockpit/throttle.js). The gloved
// hand lies on top of both grips, so nothing here stands higher than about 0.062.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { F16 } from '../config/f16.js';
import { COLORS as C, createSolids, rounded, block, cylinder } from '../cockpit/parts.js';
import { sideProfile } from '../cockpit/grip-shapes.js';
import { HOME, THROTTLE as T, TOP, DROP } from './console-numbers.js';
import { addGripDetails } from './throttle-grips.js';

const BODY = 0x30343a, EDGE = 0x3d4249, RUBBER = 0x141518;
const ACROSS = [0, 0, Math.PI / 2];

export function createF18Throttle() {
  const { throttle } = HOME;
  const lever = new THREE.Group();
  lever.position.set(throttle.x, throttle.y, throttle.z);

  const base = createSolids();
  for (const s of [-1, 1]) {
    // Arm going down into the quadrant.
    base.add(rounded(0.014, 0.07, 0.034, 0.005), C.metal, [s * T.gap, -0.017, 0.006]);
    base.add(cylinder(0.007, 0.007, 0.022, 12), RUBBER, [s * T.gap, -0.004, 0.01], ACROSS);
  }
  base.add(rounded(T.gap * 2, 0.012, 0.03, 0.003), C.metal, [0, -0.03, 0.012]);  // the bar joining the two levers
  base.add(rounded(0.07, 0.008, 0.062, 0.003), RUBBER, [0, -0.043, 0.008]);
  lever.add(base.mesh());

  const grip = createSolids();
  for (const s of [-1, 1]) {
    const x = s * T.gap;
    // Handle seen from the side: a hooked nose, a humped back and a flat underside (as the F-16's).
    grip.add(sideProfile([[-0.045, 0.016], [-0.048, 0.034], [-0.036, 0.054], [-0.012, 0.058], [0.012, 0.05],
      [0.032, 0.056], [0.048, 0.044], [0.046, 0.022], [0.026, 0.01], [-0.006, 0.012], [-0.028, 0.006]], T.grip, 0.008), BODY, [x, 0, 0]);
    grip.add(sideProfile([[-0.034, 0.008], [-0.03, 0.016], [0.03, 0.02], [0.044, 0.016], [0.028, 0.006], [0, 0.007]], T.grip + 0.004, 0.0025), EDGE, [x, 0, 0]);
  }
  addGripDetails(grip);
  const throttleGrip = new THREE.MeshLambertMaterial({ vertexColors: true });
  lever.add(grip.mesh(throttleGrip));

  return { lever, throttleGrip, housing: createHousing(throttle) };
}

// The quadrant: a box on the console with two slots, rails between and beside them, and marks where
// the levers are at idle, where afterburner starts and where they are full (and the OFF gate behind idle).
function createHousing(throttle) {
  const { throttleTravel, throttleOff } = COCKPIT;
  const surface = TOP - DROP;                    // the console top (world)
  const boxTop = throttle.y - 0.05;
  const top = boxTop + 0.008;
  const { outer, inner, long } = T.housing;
  const edge = throttle.x + inner;
  const housing = createSolids({ shade: true });
  housing.add(rounded(edge - outer, boxTop - surface, long, 0.006), C.grey, [(edge + outer) / 2, (boxTop + surface) / 2, throttle.z]);
  for (const s of [-1, 1]) {
    const x = throttle.x + s * T.gap;
    housing.add(block(T.slot, 0.002, 0.23), C.black, [x, boxTop + 0.001, throttle.z]); // slot
    for (const [value, color] of [[0, C.metal], [F16.controls.afterburnerAt, C.yellow], [1, C.red]]) {
      housing.add(block(0.011, 0.002, 0.005), color, [x + s * 0.0, top + 0.0005, throttle.z + throttleTravel * (0.5 - value)]);
    }
    housing.add(block(0.011, 0.002, 0.004), C.red, [x, top + 0.0005, throttle.z + throttleTravel * 0.5 + throttleOff]);
  }
  for (const x of [-1.5, 0, 1.5].map((m) => throttle.x + m * T.gap)) {
    housing.add(rounded(0.008, 0.014, 0.235, 0.003), C.grey, [x, top - 0.003, throttle.z]);
  }
  for (const end of [-1, 1]) {
    housing.add(rounded(0.1, 0.016, 0.014, 0.004), C.grey, [throttle.x, top - 0.003, throttle.z + end * 0.122]);
  }
  return housing.mesh();
}
