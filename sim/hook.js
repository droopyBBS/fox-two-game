// Where the tail hook's tip is, in the world, from the jet's state. No graphics code.
import { CG } from '../config/landing-gear.js';
import { COCKPIT } from '../config/cockpit.js';
import { HOOK } from '../config/carrier.js';
import { N, E, ALT, Q0, Q1, Q2, Q3 } from './flight.js';

const [hx, hy, hz] = HOOK.at;

// North, east and altitude of the hook tip.
export function hookTip(s) {
  const q0 = s[Q0], q1 = s[Q1], q2 = s[Q2], q3 = s[Q3];
  // Body axes (forward, right, down) from the centre of gravity, as sim/ground.js does for the wheels.
  // CG is read live: each jet has its own.
  const x = CG[2] - hz, y = hx - CG[0], z = CG[1] - (hy - COCKPIT.railDrop);
  const north = (1 - 2 * (q2 * q2 + q3 * q3)) * x + 2 * (q1 * q2 - q0 * q3) * y + 2 * (q1 * q3 + q0 * q2) * z;
  const east = 2 * (q1 * q2 + q0 * q3) * x + (1 - 2 * (q1 * q1 + q3 * q3)) * y + 2 * (q2 * q3 - q0 * q1) * z;
  const down = 2 * (q1 * q3 - q0 * q2) * x + 2 * (q2 * q3 + q0 * q1) * y + (1 - 2 * (q1 * q1 + q2 * q2)) * z;
  return { north: s[N] + north, east: s[E] + east, alt: s[ALT] - down };
}
