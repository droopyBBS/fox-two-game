// The F/A-18C's own fixed points, used by both the drawing (game/f18/) and the physics: where its
// wheels are, its centre of gravity, the parts that must not touch the ground, and the gun port.
// Metres in cockpit coordinates: right, up, back from the pilot's eye. y here is before the outside
// is lowered by COCKPIT.railDrop, like f18/exterior-numbers.js. Wheel places and tyre sizes are
// measured off three-view drawings (nose wheel 5.55 m behind the nose tip, wheelbase 5.42 m, track
// 3.11 m, tyres 30 inch main and 22 inch nose); the rest are estimates.
import { COCKPIT } from './cockpit.js';

export const F18_NOSE = { hinge: [0, -1.5, 0.15], length: 0.9, wheel: 0.28, width: 0.17, fold: 1.6 };
// x: the leg's hinge from the middle; out, drop: from the hinge to the middle of the wheel.
export const F18_MAIN = { x: 0.95, y: -1.45, z: 5.57, out: 0.605, drop: 0.91, wheel: 0.38, width: 0.29 };
// The centre of gravity sits this far ahead of the main wheels (more: the nose is harder to raise).
export const F18_MAINS_BEHIND_CG = 0.45;
// Where the rounds leave the gun: the front of the trough on top of the nose. length: of the trough.
export const F18_GUN_PORT = { x: 0.02, y: -0.75, z: -4.3, length: 0.55 };

// The targeting pod on station 4: its middle line, the front of its head and its body's length.
// The tail cone ends 0.35 m behind that. It sits just behind the intake lip, clear of the main leg.
export const F18_POD = { x: -1.12, y: -1.72, nose: 3.1, length: 1.85, radius: 0.17 };

const down = COCKPIT.railDrop;
const podBottom = F18_POD.y - F18_POD.radius, podEnd = F18_POD.nose + F18_POD.length + 0.35;
const lowered = (points) => points.map(([x, y, z]) => [x, y - down, z]);
const bottom = F18_MAIN.y - F18_MAIN.drop - F18_MAIN.wheel;
const track = F18_MAIN.x + F18_MAIN.out;
const cg = [0, -1.0, F18_MAIN.z - F18_MAINS_BEHIND_CG];

export const F18_GROUND = {
  cg,
  // The bottom of each tyre with the gear down.
  tyres: {
    nose: [0, F18_NOSE.hinge[1] - F18_NOSE.length - F18_NOSE.wheel - down, F18_NOSE.hinge[2]],
    left: [-track, bottom - down, F18_MAIN.z],
    right: [track, bottom - down, F18_MAIN.z],
  },
  // Points on the drawn skin that must never touch the ground, the sea or a building.
  hull: {
    body: lowered([
      [0, -1.19, -5.4],                        // nose tip
      [0, -1.47, -3], [0, -1.52, 1.9],         // under the nose and the middle
      [-1.06, -1.62, 3.05], [1.06, -1.62, 3.05], [-1.0, -1.665, 4.7], [1.0, -1.665, 4.7], // intakes
      [-0.7, -1.56, 7.5], [0.7, -1.56, 7.5],   // engine bays
      [0, -1.47, 9.3],                         // the hook's fairing (the hook itself may drag)
      [-0.51, -1.42, 11.1], [0.51, -1.42, 11.1], // nozzles
      [F18_POD.x, podBottom, F18_POD.nose], [F18_POD.x, podBottom, podEnd], // targeting pod
      [-3.02, -1.12, 11.62], [3.02, -1.12, 11.62], [-0.95, -1.06, 10.55], [0.95, -1.06, 10.55], // stabilators
      [0, 0.45, 0],                            // canopy
      [-1.8, 1.92, 9], [1.8, 1.92, 9], [-1.8, 1.9, 9.8], [1.8, 1.9, 9.8], // fin tips
    ]),
    leftWing: lowered([[-5.72, -1.0, 4.2], [-5.72, -1.0, 7.3]]), // the tip rail
    rightWing: lowered([[5.72, -1.0, 4.2], [5.72, -1.0, 7.3]]),
  },
};

// The port as config/gun.js wants it: forward, right, down from the centre of gravity.
export const F18_MUZZLE = [cg[2] - F18_GUN_PORT.z, F18_GUN_PORT.x, cg[1] - (F18_GUN_PORT.y - down)];
