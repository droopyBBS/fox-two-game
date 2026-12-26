// The notch: a pulse-Doppler radar (a jet's, or a radar missile's seeker) tells a jet from the ground by
// how fast the jet itself closes on it. A jet flying across its line of sight hardly does. No graphics code.
// Places and speeds are [north, east, up].
import { NOTCH } from '../config/bvr.js';
import { sky } from './sky.js';

// How fast the jet moves along the line from the radar to it, m/s.
function along(from, at, v) {
  const x = at[0] - from[0], y = at[1] - from[1], z = at[2] - from[2];
  return Math.abs(v[0] * x + v[1] * y + v[2] * z) / Math.max(Math.hypot(x, y, z), 1);
}

// Is the jet flying roughly across the line of sight? (What makes chaff work.)
export const beaming = (from, at, v) => along(from, at, v) < NOTCH.speed;

// Does the notch count now? The radars and the seekers ask before notched().
export const notchApplies = () => NOTCH.always || sky.fighting() || sky.hot();

// Has the radar lost it? Looking down, the ground hides a beaming jet. Against the sky only one that
// is almost exactly on the beam.
export function notched(from, at, v) {
  const range = Math.hypot(at[0] - from[0], at[1] - from[1], at[2] - from[2]);
  const down = at[2] - from[2] < -range * Math.sin((NOTCH.below * Math.PI) / 180);
  return along(from, at, v) < (down ? NOTCH.speed : NOTCH.level);
}
