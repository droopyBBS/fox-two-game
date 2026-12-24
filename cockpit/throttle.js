// The throttle. The lever slides; the housing it runs in stays still.
// The gloved hand lies on top, so nothing here stands higher than about 0.062.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { F16 } from '../config/f16.js';
import { COLORS as C, createSolids, rounded, block, cylinder } from './parts.js';
import { sideProfile, moulded } from './grip-shapes.js';

const BODY = 0x30343a, EDGE = 0x3d4249, RUBBER = 0x141518, CAP = 0x9aa0a6, BONE = 0xb9ad8c;
const ACROSS = [0, 0, Math.PI / 2];

export function createThrottle() {
  const { throttle } = COCKPIT;
  const lever = new THREE.Group();
  lever.position.set(throttle.x, throttle.y, throttle.z);

  const base = createSolids();
  // Curved arm going down into the console.
  base.add(sideProfile([[-0.006, -0.05], [0.022, -0.05], [0.03, -0.018], [0.02, 0.012], [-0.012, 0.012], [-0.002, -0.018]], 0.022, 0.004), C.metal);
  base.add(cylinder(0.008, 0.008, 0.034, 12), RUBBER, [0, -0.004, 0.01], ACROSS);
  base.add(rounded(0.042, 0.008, 0.062, 0.003), RUBBER, [0, -0.043, 0.008]);
  // Inboard side (towards the pilot's middle): four-way hat, slide switch, push switch.
  base.add(cylinder(0.0075, 0.0085, 0.006, 14), RUBBER, [0.036, 0.04, -0.018], ACROSS);
  base.add(cylinder(0.0052, 0.0052, 0.008, 12), CAP, [0.042, 0.04, -0.018], ACROSS);
  base.add(block(0.004, 0.012, 0.03), RUBBER, [0.035, 0.033, 0.012]);
  base.add(rounded(0.009, 0.009, 0.011, 0.002), BONE, [0.039, 0.033, 0.017]);
  base.add(cylinder(0.0045, 0.005, 0.009, 12), C.red, [0.036, 0.021, 0.034], ACROSS);
  // Outboard side: ridged wheel.
  base.add(cylinder(0.013, 0.013, 0.008, 20), RUBBER, [-0.037, 0.035, 0.008], ACROSS);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    base.add(block(0.009, 0.004, 0.004), CAP, [-0.037, 0.035 + Math.sin(a) * 0.013, 0.008 + Math.cos(a) * 0.013], [-a, 0, 0]);
  }
  // Front face: thumb cursor and a small button.
  base.add(cylinder(0.006, 0.007, 0.008, 14), BONE, [0.012, 0.036, -0.047], [Math.PI / 2, 0, 0]);
  base.add(cylinder(0.004, 0.004, 0.006, 10), RUBBER, [-0.012, 0.028, -0.048], [Math.PI / 2, 0, 0]);
  for (const x of [-0.033, 0.033]) {
    for (const [y, z] of [[0.018, -0.022], [0.046, 0.024]]) base.add(cylinder(0.0026, 0.0026, 0.002, 8), C.metal, [x, y, z], ACROSS);
  }
  lever.add(base.mesh());

  const grip = createSolids();
  // Handle seen from the side: a hooked nose, a humped back and a flat underside.
  grip.add(sideProfile([[-0.045, 0.016], [-0.048, 0.034], [-0.036, 0.054], [-0.012, 0.058], [0.012, 0.05],
    [0.032, 0.056], [0.048, 0.044], [0.046, 0.022], [0.026, 0.01], [-0.006, 0.012], [-0.028, 0.006]], 0.064, 0.012), BODY);
  // Rim round the bottom and a swelling for the palm.
  grip.add(sideProfile([[-0.034, 0.008], [-0.03, 0.016], [0.03, 0.02], [0.044, 0.016], [0.028, 0.006], [0, 0.007]], 0.072, 0.003), EDGE);
  grip.add(moulded([[0.04, 0.014, 0.014, 0.016, 0.026], [0.052, 0.024, 0.018, 0.022, 0.026], [0.06, 0.012, 0.009, 0.012, 0.026]], 20), EDGE);
  const throttleGrip = new THREE.MeshLambertMaterial({ vertexColors: true });
  lever.add(grip.mesh(throttleGrip));

  return { lever, throttleGrip, housing: createHousing(throttle) };
}

// Raised rails either side of the slot, with marks where the lever is at idle,
// where afterburner starts and where it is full.
function createHousing(throttle) {
  const { throttleTravel } = COCKPIT;
  // A box fixed to the left wall, with its top just under the lever's foot.
  const surface = -0.529 - COCKPIT.seatDrop; // the console top
  const boxTop = throttle.y - 0.05;
  const top = boxTop + 0.008;
  const inner = throttle.x + 0.045, wall = -0.45;
  const housing = createSolids({ shade: true });
  housing.add(rounded(inner - wall, boxTop - surface, 0.28, 0.006), C.grey,
    [(inner + wall) / 2, (boxTop + surface) / 2, throttle.z]);
  housing.add(block(0.03, 0.002, 0.23), C.black, [throttle.x, boxTop + 0.001, throttle.z]); // slot
  // Two rows of buttons on the face below the grip.
  [C.metal, C.red, C.yellow, C.metal].forEach((color, i) => {
    const z = throttle.z - 0.09 + i * 0.06;
    housing.add(cylinder(0.008, 0.008, 0.008, 12), C.black, [inner + 0.003, boxTop - 0.017, z], ACROSS);
    housing.add(cylinder(0.0055, 0.0055, 0.01, 12), color, [inner + 0.006, boxTop - 0.017, z], ACROSS);
    housing.add(block(0.006, 0.01, 0.022), C.metal, [inner + 0.002, boxTop - 0.038, z]);
  });
  for (const s of [-1, 1]) {
    const x = throttle.x + s * 0.036;
    housing.add(rounded(0.012, 0.016, 0.235, 0.004), C.grey, [x, top - 0.003, throttle.z]);
    // Lever height 0 (idle) to 1 (full), and the colour of the mark there.
    for (const [value, color] of [[0, C.metal], [F16.controls.afterburnerAt, C.yellow], [1, C.red]]) {
      housing.add(block(0.01, 0.002, 0.005), color, [x, top + 0.0055, throttle.z + throttleTravel * (0.5 - value)]);
    }
  }
  for (const end of [-1, 1]) {
    housing.add(rounded(0.084, 0.016, 0.014, 0.004), C.grey, [throttle.x, top - 0.003, throttle.z + end * 0.122]);
  }
  return housing.mesh();
}
