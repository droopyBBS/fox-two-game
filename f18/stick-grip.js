// The buttons on the Hornet stick grip (layout-notes.md, "Stick and seat"): trigger, red weapon
// release, pitch/roll trim hat, sensor control switch, weapon select switch, undesignate / nosewheel
// steering button, and the paddle switch under the grip. Positions are estimates; heights are measured
// from the stick's pivot. The grip's head leans back to the thumb.
import * as THREE from 'three';
import { COLORS as C, cylinder, rounded, tube } from '../cockpit/parts.js';
import { moulded } from '../cockpit/grip-shapes.js';

const BODY = 0x30343a, RUBBER = 0x141518, CAP = 0x9aa0a6, BONE = 0xb9ad8c;

// A hat switch: short stem, wide ridged cap.
function hat(solids, x, y, z, color, tilt = [0.55, 0, 0]) {
  const up = new THREE.Vector3(0, 1, 0).applyEuler(new THREE.Euler(...tilt));
  const at = (d) => [x + up.x * d, y + up.y * d, z + up.z * d];
  solids.add(cylinder(0.0028, 0.0034, 0.008, 8), RUBBER, at(0.004), tilt);
  solids.add(cylinder(0.0062, 0.005, 0.0045, 12), color, at(0.01), tilt);
  solids.add(cylinder(0.0025, 0.0025, 0.002, 8), RUBBER, at(0.013), tilt);
}

export function addGripControls(base) {
  // Trigger with its guard, in front of the first finger.
  base.add(moulded([[0.132, 0.0035, 0.003, 0.003, -0.022], [0.146, 0.004, 0.005, 0.003, -0.026], [0.158, 0.0035, 0.003, 0.003, -0.022]], 10), C.red);
  base.add(tube([[0, 0.163, -0.018], [0, 0.158, -0.033], [0, 0.143, -0.038], [0, 0.129, -0.031], [0, 0.128, -0.017]], 0.0024, 24), BODY);
  // Paddle switch under the head, in front of the little finger.
  base.add(rounded(0.016, 0.02, 0.005, 0.0025), CAP, [0, 0.1, -0.025], [-0.25, 0, 0]);
  // Head, seen from above: weapon release (red) at the front left, trim hat at the left back, weapon
  // select at the front right, sensor control at the back right (under the thumb).
  base.add(cylinder(0.0078, 0.0085, 0.006, 16), RUBBER, [-0.013, 0.1955, -0.006], [0.45, 0, 0]);
  base.add(cylinder(0.0058, 0.0062, 0.008, 16), C.red, [-0.013, 0.2, -0.0045], [0.45, 0, 0]);
  hat(base, -0.011, 0.1935, 0.012, CAP, [0.45, 0, 0]);       // pitch / roll trim
  hat(base, 0.012, 0.1935, -0.006, BONE, [0.45, 0, 0]);      // weapon select
  hat(base, 0.008, 0.18, 0.027, CAP, [1.1, 0, 0]);           // sensor control
  // Undesignate / nosewheel steering button on the left side, and the screws down the sides.
  base.add(cylinder(0.0045, 0.005, 0.006, 12), RUBBER, [-0.0235, 0.158, 0.006], [0, 0, 1.4]);
  for (const [y, x] of [[0.106, 0.0185], [0.152, 0.0195]]) {
    for (const s of [-1, 1]) base.add(cylinder(0.0028, 0.0028, 0.002, 8), C.metal, [s * x, y, 0.008], [0, 0, Math.PI / 2]);
  }
}
