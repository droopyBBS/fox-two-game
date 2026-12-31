// The A-10C's centre stick and twin throttles, matched to photos. The stick grip lies between 0.06 and
// 0.2 above the pivot, where the gloved hand closes; the throttles stay under 0.062 for the same reason.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { createSolids, block, cylinder, rounded } from '../cockpit/parts.js';
import { moulded, sideProfile } from '../cockpit/grip-shapes.js';
import { rod } from './shapes.js';
import { TOP } from '../config/a10-layout.js';

const GRIP = 0x1b1d20, BLACK = 0x101113, COLUMN = 0x1f2124, METAL = 0x8a9096, BRASS = 0x8d7a58,
  WHITE = 0xd4d5d0, RED = 0xb8281c, BONE = 0xb9ad8c, YELLOW = 0xd8b21a, HAT = 0xc9ccce, ACROSS = [0, 0, Math.PI / 2];

// The rubber boot at the floor: a stack of folds, narrowing upward.
function boot() {
  const points = [];
  for (let i = 0; i < 5; i++) {
    const y = i * 0.016, r = 0.058 - i * 0.007;
    points.push(new THREE.Vector2(r, y), new THREE.Vector2(r - 0.011, y + 0.009));
  }
  points.push(new THREE.Vector2(0.024, 0.084));
  return new THREE.LatheGeometry(points, 14);
}

// A tall black grip on a cranked column: a ribbed boot and white ring at the floor, a brass collar and
// yellow paddle under the grip, a shelf for the hand, red release and grey trim hat on the head.
export function createA10Stick() {
  const { stick } = COCKPIT;
  const stickPivot = new THREE.Group();
  stickPivot.position.set(stick.x, stick.y - 0.065, stick.z);
  const base = createSolids();
  rod(base, [0, -0.34, -0.02], [0, -0.17, -0.055], 0.022, COLUMN, 12); // the cranked column
  rod(base, [0, -0.17, -0.055], [0, 0.025, -0.006], 0.022, COLUMN, 12);
  base.add(new THREE.SphereGeometry(0.023, 12, 10), COLUMN, [0, -0.17, -0.055]);
  base.add(boot(), BLACK, [0, -0.375, -0.014]);
  base.add(cylinder(0.031, 0.031, 0.024, 14), WHITE, [0, -0.278, -0.033], [-0.2, 0, 0]);
  base.add(cylinder(0.027, 0.029, 0.026, 14), METAL, [0, -0.25, -0.038], [-0.2, 0, 0]);
  base.add(cylinder(0.026, 0.028, 0.04, 14), BRASS, [0, 0.026, -0.006], [0.24, 0, 0]); // knurled collar
  for (const y of [0.014, 0.038]) base.add(cylinder(0.0295, 0.0295, 0.006, 14), METAL, [0, y, -0.006 + (y - 0.026) * 0.25], [0.24, 0, 0]);
  base.add(rounded(0.018, 0.06, 0.008, 0.003), YELLOW, [0, 0.015, 0.027], [0.35, 0, 0]); // the paddle behind
  base.add(cylinder(0.009, 0.009, 0.012, 12), RED, [-0.014, 0.196, 0.006], [0.45, 0, 0]);
  base.add(cylinder(0.01, 0.011, 0.012, 12), HAT, [0.012, 0.198, 0.004], [0.45, 0, 0]); // trim hat
  base.add(cylinder(0.004, 0.004, 0.006, 8), BLACK, [0.012, 0.206, 0.008], [0.45, 0, 0]);
  base.add(cylinder(0.007, 0.007, 0.01, 10), BLACK, [0.004, 0.182, 0.03], [1.2, 0, 0]);
  base.add(cylinder(0.006, 0.006, 0.008, 10), BLACK, [-0.013, 0.166, 0.031], [1.45, 0, 0]);
  base.add(block(0.008, 0.032, 0.009), METAL, [0, 0.135, -0.025], [0.25, 0, 0]); // trigger
  base.add(rounded(0.012, 0.022, 0.012, 0.004), BLACK, [-0.022, 0.085, 0.012]);  // pinkie lever
  stickPivot.add(base.mesh());
  const grip = createSolids();
  // [height, half width, reach forward, reach back, shift back]
  grip.add(moulded([[0.052, 0.022, 0.022, 0.024, 0], [0.064, 0.029, 0.032, 0.04, 0.008], [0.074, 0.019, 0.02, 0.03, 0.006],
    [0.092, 0.017, 0.019, 0.021, 0.001], [0.101, 0.019, 0.022, 0.022, 0], [0.11, 0.0165, 0.019, 0.022, 0], [0.121, 0.019, 0.022, 0.023, 0],
    [0.131, 0.017, 0.02, 0.023, 0], [0.15, 0.02, 0.022, 0.025, 0.001], [0.167, 0.03, 0.026, 0.032, 0.003],
    [0.185, 0.028, 0.024, 0.029, 0.004], [0.195, 0.018, 0.015, 0.019, 0.004]], 18), GRIP);
  const stickGrip = new THREE.MeshLambertMaterial({ vertexColors: true });
  stickPivot.add(grip.mesh(stickGrip));
  return { stickPivot, stickGrip };
}

// Two rounded black grips side by side on curved arms, moved as one, over two slots in the quadrant.
export function createA10Throttle() {
  const { throttle, throttleTravel } = COCKPIT;
  const lever = new THREE.Group();
  lever.position.set(throttle.x, throttle.y, throttle.z);
  const arms = createSolids(), grips = createSolids();
  const arm = sideProfile([[-0.012, -0.082], [0.014, -0.082], [0.028, -0.048], [0.02, 0.012], [-0.014, 0.012], [0.002, -0.042]], 0.009, 0.002);
  // Seen from the side: a blunt front, a humped back and a flat underside, fatter than the arm.
  const head = sideProfile([[-0.04, 0.012], [-0.046, 0.034], [-0.034, 0.055], [-0.004, 0.061], [0.028, 0.056],
    [0.046, 0.036], [0.04, 0.014], [0.014, 0.006], [-0.02, 0.006]], 0.041, 0.012);
  for (const x of [-0.022, 0.022]) {
    arms.add(arm, COLUMN, [x, 0, 0]);
    arms.add(cylinder(0.009, 0.009, 0.012, 10), METAL, [x, -0.074, 0.002], ACROSS);
    grips.add(head, GRIP, [x, 0, 0]);
    arms.add(block(0.004, 0.003, 0.05), METAL, [x, 0.0615, 0.004]); // the seam along the top
  }
  // Inboard face of the right grip: the microphone rocker, speed brake and boat switches.
  arms.add(cylinder(0.012, 0.012, 0.01, 14), BLACK, [0.045, 0.038, -0.014], ACROSS);
  arms.add(cylinder(0.006, 0.006, 0.012, 10), HAT, [0.047, 0.038, -0.014], ACROSS);
  for (const z of [0.006, 0.024]) arms.add(rounded(0.008, 0.017, 0.012, 0.002), HAT, [0.0435, 0.028, z]);
  // Front faces: a button on each, and the red one behind.
  for (const x of [-0.022, 0.022]) arms.add(cylinder(0.006, 0.007, 0.008, 10), x < 0 ? BONE : BLACK, [x, 0.03, -0.047], [Math.PI / 2, 0, 0]);
  arms.add(block(0.012, 0.01, 0.008), RED, [0.026, 0.052, 0.038], [0.7, 0, 0]);
  arms.add(block(0.026, 0.007, 0.012), BONE, [-0.022, 0.06, -0.02], [-0.2, 0, 0]);
  lever.add(arms.mesh());
  const throttleGrip = new THREE.MeshLambertMaterial({ vertexColors: true });
  lever.add(grips.mesh(throttleGrip));

  // The quadrant: two slots with raised guides, end plates and the friction knob.
  const box = createSolids({ shade: true });
  const long = throttleTravel + 0.09;
  for (const x of [-0.022, 0.022]) box.add(block(0.013, 0.004, long), BLACK, [throttle.x + x, TOP + 0.002, throttle.z]);
  for (const x of [-0.044, 0, 0.044]) box.add(block(0.008, 0.012, long), 0x6b7076, [throttle.x + x, TOP + 0.006, throttle.z]);
  for (const s of [-1, 1]) box.add(block(0.096, 0.012, 0.012), 0x6b7076, [throttle.x, TOP + 0.006, throttle.z + s * (long / 2 + 0.006)]);
  box.add(cylinder(0.011, 0.012, 0.016, 12), METAL, [throttle.x + 0.035, TOP + 0.008, throttle.z + long / 2 + 0.022]);
  return { lever, throttleGrip, housing: box.mesh() };
}
