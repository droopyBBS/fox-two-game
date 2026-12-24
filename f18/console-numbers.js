// Numbers for the Hornet's side consoles, circuit breaker walls, stick, throttles and canopy lever.
// ALL OF THEM ARE ESTIMATES unless f18/layout-notes.md gives them (it lists where the controls
// are, not how big they are). Kept apart from cockpit-numbers.js, which another session edits.
// Where a control stands comes from F18_LAYOUT (config/f18-layout.js); build coordinates below are
// "before the seat drop": cockpit/cockpit.js lowers everything built by `buildF18Consoles` by DROP.
import { COCKPIT } from '../config/cockpit.js';
import { F18_LAYOUT } from '../config/f18-layout.js';
import { HORNET } from './cockpit-numbers.js';
import { LEFT_PANELS } from './console-panels-left.js';
import { RIGHT_PANELS } from './console-panels-right.js';

export { HORNET, LEFT_PANELS, RIGHT_PANELS };
export const DROP = COCKPIT.seatDrop;
export const TOP = -0.529;                  // console top, before the drop (world -0.729)
export const HOME = F18_LAYOUT.cockpit;     // where the stick and throttle stand
export const SWITCH_AT = Object.fromEntries(F18_LAYOUT.switches.map((s) => [s.id, s.at]));
export const LIGHT_AT = Object.fromEntries(F18_LAYOUT.indicators.map((s) => [s.id, s.at]));
export const DENSITY = 2000;                // pixels per metre of a panel picture
export const WALL_X = 0.42;                 // inside face of each side wall

export const PAPER = { panel: '#1d2125', edge: '#3a4047', text: '#e6e6e0', dim: '#8d949b', yellow: '#e8c13a', red: '#d0392e' };

// Console body: x from the inner rail outwards, z from the front to the back.
export const BODY = { inner: 0.2125, outer: 0.4375, front: -0.57, back: 0.23, lip: 0.002 };

// The two armrest/hand areas that stay clear of anything tall.
export const ARMREST = { x: 0.385, z: -0.03, size: [0.09, 0.03, 0.17] };

// The stick: a fixed post from the floor, bent back so it clears the seat's yellow eject loop.
export const POST = {
  floor: -1.12,                             // world y of the floor under the stick
  pivotDrop: 0.065,                         // pivot is this far under COCKPIT.stick.y (as the F-16's)
  radius: 0.012,
  // [world y, z shift back from the stick's z]: the eject loop's lowest point is near y -0.92.
  path: [[0.0, 0], [-0.05, 0.01], [-0.1, 0.04], [-0.15, 0.07], [-0.22, 0.09], [-0.355, 0.1]],
};

// The throttles: two grips side by side on the left console, joined by a bar.
export const THROTTLE = {
  gap: 0.02,                                // each grip this far either side of the quadrant's middle
  grip: 0.034,                              // width of one grip
  housing: { outer: -0.42, inner: 0.04, long: 0.28 },  // inner = metres past the lever towards the middle
  slot: 0.013,
};

// The canopy lever on the right wall.
export const LEVER = { swing: 0.3, length: 0.02, wall: 0.425, plate: [0.006, 0.03, 0.17] };
