// Where the wheels are, used by both the drawing and the ground physics. Metres, in cockpit
// coordinates: right, up, back from the pilot's eye. Positions are estimates.
import { COCKPIT } from './cockpit.js';

export const NOSE = { hinge: [0, -1.5, 0.9], length: 0.95, wheel: 0.23, width: 0.13, fold: 1.6 };
export const MAIN = { x: 0.55, y: -1.35, z: 4.9, out: 0.63, drop: 1.05, wheel: 0.34, width: 0.2 };

// The legs hang level with the fuselage, which sits railDrop lower.
const down = COCKPIT.railDrop;

// The bottom of each tyre when the gear is down.
export const TYRES = {
  nose: [0, NOSE.hinge[1] - NOSE.length - NOSE.wheel - down, NOSE.hinge[2]],
  left: [-MAIN.x - MAIN.out, MAIN.y - MAIN.drop - MAIN.wheel - down, MAIN.z],
  right: [MAIN.x + MAIN.out, MAIN.y - MAIN.drop - MAIN.wheel - down, MAIN.z],
};

// Centre of gravity: a little ahead of the main wheels, so the nose carries about 11%.
export const CG = [0, -1.0, 4.45];

// Parts that must never touch the ground, in three hitbox parts: the main body (nose, intake,
// tail, ventral fins, canopy and fin) and the left and right wings (tips). Given level with the
// pilot's eye, then lowered with the fuselage. Each part can be tuned on its own.
const lowered = (points) => points.map(([x, y, z]) => [x, y - down, z]);
export const HULL_PARTS = {
  body: lowered([
    [0, -1.02, -3.9], [0, -1.8, 0.9], [0, -1.37, 9.9], [-0.8, -1.87, 8.4], [0.8, -1.87, 8.4],
    [0, 0.33, 0], [0, 2.23, 9.8],
  ]),
  leftWing: lowered([[-4.9, -1.07, 6]]),
  rightWing: lowered([[4.9, -1.07, 6]]),
};
export const HULL = [...HULL_PARTS.body, ...HULL_PARTS.leftWing, ...HULL_PARTS.rightWing];
