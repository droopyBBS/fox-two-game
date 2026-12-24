// Where the cannon's rounds will meet a target, for the gun sight. No graphics code.
// The sight assumes a target flying alongside you on the same turn (so it holds still as you see
// it): the round flies straight under gravity and drag, while your own jet curves and turns on
// round it. The path is the spot, for each range, where the target must be seen now to be hit.
import { GUN } from '../config/gun.js';
import { CG } from '../config/landing-gear.js';

const G = 9.80665;
const DT = 0.01;

// Turn v about a unit axis by an angle (Rodrigues).
function rotate(v, axis, angle) {
  const c = Math.cos(angle), s = Math.sin(angle);
  const k = axis[0] * v[0] + axis[1] * v[1] + axis[2] * v[2];
  const cross = [axis[1] * v[2] - axis[2] * v[1], axis[2] * v[0] - axis[0] * v[2], axis[0] * v[1] - axis[1] * v[0]];
  return v.map((x, i) => x * c + cross[i] * s + axis[i] * k * (1 - c));
}

// input: { velocity: [forward, right, down] m/s, rates: [roll, pitch, yaw] rad/s, g: load factor,
//   pitch, bank: degrees }.
// Returns samples { t, range, x, y, at }: seconds of flight, distance from the eye, the place seen
// as slopes (x right, y up) from the nose direction, and at = the spot the round meets, from the
// centre of gravity (forward, right, down), where a target held in the jet's own frame is hit.
export function aimPath(input) {
  const { velocity, rates, g } = input;
  const EYE = [CG[2], -CG[0], CG[1]]; // the pilot's eye from the centre of gravity (forward, right, down), read live: each jet has its own
  const pitch = input.pitch * Math.PI / 180, bank = input.bank * Math.PI / 180;
  const down = [-G * Math.sin(pitch), G * Math.sin(bank) * Math.cos(pitch), G * Math.cos(bank) * Math.cos(pitch)];
  // The jet's own acceleration: the lift it feels (up through its roof), plus gravity.
  const own = [down[0], down[1], down[2] - g * G];
  const turnRate = Math.hypot(...rates);
  const axis = turnRate > 1e-9 ? rates.map((r) => r / turnRate) : [1, 0, 0];
  const p = [...GUN.muzzle];
  const v = [velocity[0] + GUN.muzzleSpeed, velocity[1], velocity[2]];
  const out = [];
  for (let t = DT; t < 4; t += DT) {
    const slow = GUN.drag * Math.hypot(...v) * DT;
    for (let i = 0; i < 3; i++) { v[i] -= v[i] * slow; v[i] += down[i] * DT; p[i] += v[i] * DT; }
    const rel = p.map((x, i) => x - velocity[i] * t - 0.5 * own[i] * t * t);
    const at = rotate(rel, axis, -turnRate * t); // seen from the jet as it will then be turned
    const d = at.map((x, i) => x - EYE[i]);
    const range = Math.hypot(...d);
    if (d[0] <= 1) continue;
    out.push({ t, range, x: d[1] / d[0], y: -d[2] / d[0], at });
    if (range > GUN.sight.far) break;
  }
  return out;
}

// The sample at a range (metres from the eye), found between its neighbours.
export function atRange(path, range) {
  const i = path.findIndex((s) => s.range >= range);
  if (i < 0) return path[path.length - 1];
  if (i === 0) return path[0];
  const a = path[i - 1], b = path[i], f = (range - a.range) / (b.range - a.range);
  return { t: a.t + (b.t - a.t) * f, range, x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, at: a.at.map((v, k) => v + (b.at[k] - v) * f) };
}
