// Where your jet is against the tanker: the fuel socket, and whether you touch the boom or the
// aircraft. Places are [right, up, aft] of the boom's pivot (sim/tanker.js). No graphics code.
import * as sim from './flight.js';
import { turn, balls } from './hitbox.js';
import { PLAYER_HITBOX } from '../config/hitbox.js';
import { CG } from '../config/landing-gear.js';
import { REFUEL } from '../config/refuel.js';

export const attitudeOf = (s) => [s[sim.Q0], s[sim.Q1], s[sim.Q2], s[sim.Q3]];

// A cockpit point [right, up, back] from the centre of gravity, turned into [north, east, down].
export const fromCG = (q, [x, y, z]) => turn(q, [-(z - CG[2]), x - CG[0], -(y - CG[1])]);

export function socketAt(aircraft, jet, tanker) {
  const s = aircraft.state;
  const [n, e, d] = fromCG(attitudeOf(s), jet.socket);
  return tanker.local(s[sim.N] + n, s[sim.E] + e, -s[sim.ALT] + d);
}

// Distance from point p to the line from a to b.
export function toLine(p, a, b) {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const length = ab[0] * ab[0] + ab[1] * ab[1] + ab[2] * ab[2];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / (length || 1)));
  return Math.hypot(a[0] + ab[0] * t - p[0], a[1] + ab[1] * t - p[1], a[2] + ab[2] * t - p[2]);
}

// Your jet's balls that can strike the boom, in the tanker's frame.
function bumpers(aircraft, jet, tanker) {
  const s = aircraft.state;
  return balls(attitudeOf(s), s[sim.N], s[sim.E], s[sim.ALT], jet.bumps).map(([n, e, d, r]) => ({ at: tanker.local(n, e, d), r }));
}

// Metres between those balls and a boom ending at `nozzle`; below 0 they touch. The tube that
// slides out, past the fixed one's length, is thinner.
function gapTo(list, nozzle) {
  const B = REFUEL.boom;
  const share = Math.min(1, B.length / (Math.hypot(...nozzle) || 1));
  const mouth = nozzle.map((v) => v * share);
  return list.reduce((least, { at, r }) => Math.min(least,
    toLine(at, [0, 0, 0], mouth) - r - B.radius, toLine(at, mouth, nozzle) - r - B.slideRadius), Infinity);
}

// For the boom operator (sim/boom.js): the gap a boom ending at any place would leave.
export function boomGap(aircraft, jet, tanker) {
  const list = bumpers(aircraft, jet, tanker);
  return (nozzle) => gapTo(list, nozzle);
}

// nozzle: the boom's tip in the tanker's frame. Returns { hull, boom }.
export function touches(aircraft, jet, tanker, nozzle) {
  const s = aircraft.state;
  const out = { hull: false, boom: false };
  const t = tanker.state;
  if (Math.hypot(s[sim.N] - t.north, s[sim.E] - t.east, s[sim.ALT] - t.altitude) > 70) return out;
  const q = attitudeOf(s);
  const near = (shape) => balls(q, s[sim.N], s[sim.E], s[sim.ALT], shape).map(([n, e, d, r]) => ({ at: tanker.local(n, e, d), r }));
  out.hull = near(PLAYER_HITBOX.balls).some(({ at, r }) => REFUEL.hull.some(([a, b, width]) => toLine(at, a, b) < r + width));
  out.boom = gapTo(bumpers(aircraft, jet, tanker), nozzle) < 0;
  return out;
}
