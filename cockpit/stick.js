// The side-stick. It pivots at its base. The gloved hand wraps the part between heights
// 0.10 and 0.17, so that stays no wider than about 0.022.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { COLORS as C, createSolids, rounded, cylinder, tube } from './parts.js';
import { moulded } from './grip-shapes.js';

const BODY = 0x30343a, EDGE = 0x3d4249, RUBBER = 0x141518, CAP = 0x9aa0a6, BONE = 0xb9ad8c;

// A hat switch: short stem, wide ridged cap.
function hat(solids, x, y, z, color, tilt = [0.55, 0, 0]) {
  const turn = new THREE.Euler(...tilt);
  const up = new THREE.Vector3(0, 1, 0).applyEuler(turn);
  const at = (d) => [x + up.x * d, y + up.y * d, z + up.z * d];
  solids.add(cylinder(0.0028, 0.0034, 0.008, 8), RUBBER, at(0.004), tilt);
  solids.add(cylinder(0.0062, 0.005, 0.0045, 12), color, at(0.01), tilt);
  solids.add(cylinder(0.0025, 0.0025, 0.002, 8), RUBBER, at(0.013), tilt);
}

export function createStick() {
  const { stick } = COCKPIT;
  const stickPivot = new THREE.Group();
  stickPivot.position.set(stick.x, stick.y - 0.065, stick.z);

  const base = createSolids();
  // Ribbed rubber boot, collar and shaft.
  const ribs = [[0.046, 0], [0.047, 0.006], [0.036, 0.01], [0.04, 0.016], [0.029, 0.021], [0.032, 0.027],
    [0.022, 0.033], [0.024, 0.039], [0.015, 0.048], [0.012, 0.056]];
  base.add(new THREE.LatheGeometry(ribs.map(([x, y]) => new THREE.Vector2(x, y)), 24), RUBBER);
  base.add(cylinder(0.011, 0.012, 0.028, 16), C.metal, [0, 0.066, 0]);
  base.add(cylinder(0.017, 0.015, 0.012, 16), EDGE, [0, 0.082, 0]);
  base.add(new THREE.TorusGeometry(0.0145, 0.0022, 8, 24), C.metal, [0, 0.0755, 0], [Math.PI / 2, 0, 0]);

  // Trigger with its guard, in front of the first finger.
  base.add(moulded([[0.132, 0.0035, 0.003, 0.003, -0.022], [0.146, 0.004, 0.005, 0.003, -0.026], [0.158, 0.0035, 0.003, 0.003, -0.022]], 10), C.red);
  base.add(tube([[0, 0.163, -0.018], [0, 0.158, -0.033], [0, 0.143, -0.038], [0, 0.129, -0.031], [0, 0.128, -0.017]], 0.0024, 24), BODY);
  // Paddle for the little finger.
  base.add(rounded(0.012, 0.022, 0.006, 0.003), CAP, [0.002, 0.099, -0.024], [-0.3, 0, 0]);
  // Head controls: weapon release, two hats on top, one on each side, and a thumb button.
  base.add(cylinder(0.0078, 0.0085, 0.006, 16), RUBBER, [-0.012, 0.188, 0.006], [0.55, 0, 0]);
  base.add(cylinder(0.0058, 0.0062, 0.008, 16), C.red, [-0.012, 0.193, 0.009], [0.55, 0, 0]);
  hat(base, 0.009, 0.186, 0.004, CAP);
  hat(base, -0.003, 0.176, 0.021, BONE, [0.9, 0, 0]);
  hat(base, -0.021, 0.163, 0.006, CAP, [0.3, 0, 1.25]);
  hat(base, 0.02, 0.166, 0.002, BONE, [0.3, 0, -1.2]);
  base.add(cylinder(0.004, 0.0045, 0.006, 12), RUBBER, [-0.02, 0.141, 0.008], [0, 0, 1.4]);
  // Screws down the sides.
  for (const [y, x] of [[0.106, 0.0185], [0.152, 0.0195]]) {
    for (const s of [-1, 1]) base.add(cylinder(0.0028, 0.0028, 0.002, 8), C.metal, [s * x, y, 0.008], [0, 0, Math.PI / 2]);
  }
  stickPivot.add(base.mesh());

  const grip = createSolids();
  // The handle, with a groove for each finger down the front.
  grip.add(moulded([
    [0.088, 0.018, 0.02, 0.019, 0], [0.098, 0.019, 0.022, 0.021, 0],
    [0.106, 0.018, 0.016, 0.021, 0], [0.114, 0.019, 0.021, 0.022, 0], [0.122, 0.018, 0.0165, 0.022, 0],
    [0.130, 0.019, 0.021, 0.022, 0], [0.138, 0.018, 0.0165, 0.022, 0], [0.146, 0.019, 0.021, 0.022, 0],
    [0.156, 0.019, 0.018, 0.022, 0.001],
    // The head swells and leans back towards the pilot's thumb.
    [0.164, 0.023, 0.022, 0.024, 0.002], [0.175, 0.025, 0.022, 0.026, 0.003],
    [0.184, 0.022, 0.015, 0.023, 0.006], [0.188, 0.015, 0.008, 0.015, 0.009],
  ]), BODY);
  // Shelf the side of the hand rests on.
  grip.add(moulded([[0.084, 0.024, 0.022, 0.028, 0.004], [0.089, 0.028, 0.025, 0.033, 0.005], [0.094, 0.022, 0.022, 0.026, 0.003]]), EDGE);
  const stickGrip = new THREE.MeshLambertMaterial({ vertexColors: true });
  stickPivot.add(grip.mesh(stickGrip));
  return { stickPivot, stickGrip };
}
