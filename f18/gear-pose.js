// How the Hornet's main gear legs move, and the parts that move with them: numbers only, no drawing,
// so gear.js draws from them and tests/f18-fit.test.mjs checks them against the targeting pod.
import { F18_MAIN as MAIN } from '../config/f18-body.js';

const SHORTEN = 0.1;   // how much shorter a main leg is while folding (more, and its wheel hits the pod)
const STOW_IN = 0.18;  // how far a stowed main leg is drawn inwards, so its wheel stays inside the engine bay
export const SWING = 0.55; // share of the legs' travel spent swinging out; the rest extends them
const LIFT = 0.18;     // how far the stowed legs are drawn up, so they clear the shut doors

export const LEG_LENGTH = Math.hypot(MAIN.out, MAIN.drop);
const SPLAY = Math.atan2(MAIN.out, MAIN.drop);
const smooth = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };

// side: -1 left, 1 right. legs: 0 stowed, 1 down. The hinge's place and turn, how far up the lower
// leg has slid, and the wheel's own turn (three.js Euler order, x then y then z).
export function mainPose(side, legs) {
  const swung = smooth(legs / SWING), extended = smooth((legs - SWING) / (1 - SWING));
  return {
    at: [side * (MAIN.x - STOW_IN * (1 - smooth(legs / 0.2))), MAIN.y + LIFT * (1 - swung), MAIN.z],
    turn: [-Math.PI / 2 * (1 - swung), 0, side * SPLAY * swung], // swings down from aft
    slide: SHORTEN * (1 - extended),
    spin: [0, Math.PI / 2 * (1 - swung), -side * SPLAY * swung], // level when down
  };
}

// The leg's bars, from the hinge downwards: a, b ends, r radius. `upper` is the sleeve and its
// braces, `lower` slides in it and carries the wheel at its end. `panel` is the door on the outside.
export function mainParts(side) {
  const L = LEG_LENGTH;
  const bar = (a, b, r, colour, sides = 8) => ({ a, b, r, colour, sides });
  const along = (from, to, r, colour, sides) => bar([0, -from, 0], [0, -to, 0], r, colour, sides);
  return {
    upper: [
      along(0, L * 0.55, 0.085, 'white', 14),
      along(0, 0.16, 0.11, 'white', 12),
      bar([0, -L * 0.45, 0], [-side * 0.02, -L * 0.08, -0.3], 0.032, 'brace'),   // drag brace, forward
      bar([0, -L * 0.45, 0], [-side * 0.03, -L * 0.05, 0.34], 0.024, 'brace'),   // side brace
      bar([side * 0.07, -L * 0.06, 0.06], [side * 0.05, -L * 0.55, 0.09], 0.018, 'chrome'), // actuator
    ],
    panel: { size: [0.03, L * 0.42, MAIN.wheel * 1.5], at: [side * 0.11, -L * 0.26, 0.08] },
    lower: [
      along(L * 0.38, L, 0.055, 'chrome', 12),
      along(L * 0.93 - 0.06, L * 0.93 + 0.06, 0.075, 'white', 12),
      bar([0, -L * 0.6, 0.05], [0, -L * 0.74, 0.17], 0.022, 'white'),            // torque links
      bar([0, -L * 0.74, 0.17], [0, -L * 0.9, 0.05], 0.022, 'white'),
    ],
  };
}
