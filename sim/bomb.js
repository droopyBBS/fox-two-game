// How a GBU-12 falls and steers, and where one dropped now would land. The same model does both, so
// the "in range" cue keeps its promise. Positions and speeds are [north, east, up]. No graphics code.
import { GBU12 as B } from '../config/gbu12.js';
import { heightAt, TERRAIN } from './terrain.js';

const G = 9.80665;
const PEAK = TERRAIN.hill + TERRAIN.mountain + 50; // no ground is higher, so above it none is looked up
const SEEKER = Math.cos(B.seeker * Math.PI / 180);

// Moves a bomb { p, v, age } on by dt. spot: the lased point [n, e, u], or null when there is no laser.
export function stepBomb(bomb, dt, spot) {
  const { p, v } = bomb;
  bomb.age += dt;
  let an = 0, ae = 0;
  const height = spot ? p[2] - spot[2] : 0;
  if (height > 0 && bomb.age >= B.arm) {
    const to = [spot[0] - p[0], spot[1] - p[1], spot[2] - p[2]];
    const along = (to[0] * v[0] + to[1] * v[1] + to[2] * v[2]) / (Math.hypot(...to) * Math.hypot(...v) || 1);
    if (along > SEEKER) {
      // The time left to fall to the spot's height, and how far wide it would land if left alone.
      const left = Math.max(1, (v[2] + Math.sqrt(v[2] * v[2] + 2 * G * height)) / G);
      an = (B.gain * (to[0] - v[0] * left)) / (left * left);
      ae = (B.gain * (to[1] - v[1] * left)) / (left * left);
      const hard = Math.hypot(an, ae);
      if (hard > B.steer) { an *= B.steer / hard; ae *= B.steer / hard; }
    }
  }
  const drag = (B.drag + (B.steerDrag * Math.hypot(an, ae)) / 1000) * Math.hypot(...v);
  const change = [an - drag * v[0], ae - drag * v[1], -G - drag * v[2]];
  // Moved at the average of the old and new speed, so long steps (the cue) and short ones (flight) agree.
  for (let k = 0; k < 3; k++) { p[k] += (v[k] + (change[k] * dt) / 2) * dt; v[k] += change[k] * dt; }
}

// Where between two points the path meets the ground, or null while it is still above it.
export function groundContact(from, to) {
  if (to[2] > PEAK) return null;
  const above = from[2] - heightAt(from[0], from[1]), below = to[2] - heightAt(to[0], to[1]);
  if (below > 0) return null;
  const share = above > 0 ? above / (above - below) : 0;
  return from.map((x, k) => x + (to[k] - x) * share);
}

// Drops an imaginary bomb from { p, v } at the spot. Returns { at, time, miss, long }: where it lands,
// after how long, how far from the spot, and how far past it (negative: short), seen along its start.
export function predict({ p, v }, spot, dt = 0.1) {
  const bomb = { p: [...p], v: [v[0], v[1], v[2] - B.eject], age: 0 };
  let at = null;
  while (!at && bomb.age < 120) {
    const before = [...bomb.p];
    stepBomb(bomb, dt, spot);
    at = groundContact(before, bomb.p);
  }
  at ??= bomb.p;
  const flat = Math.hypot(spot[0] - p[0], spot[1] - p[1]) || 1;
  return {
    at, time: bomb.age,
    miss: Math.hypot(at[0] - spot[0], at[1] - spot[1]),
    long: ((at[0] - spot[0]) * (spot[0] - p[0]) + (at[1] - spot[1]) * (spot[1] - p[1])) / flat,
  };
}

// The cue: a drop now would land on the spot, and so would one a moment later and one a while ago.
// Past the late edge of the window the miss grows very fast, so this shuts the cue just before it. At
// the early edge a bomb has no steering left over for a lost laser, so the cue opens a little after it.
export function canDrop({ p, v }, spot) {
  const now = predict({ p, v }, spot);
  const hits = (seconds) => predict({ p: p.map((x, k) => x + v[k] * seconds), v }, spot).miss < B.cueMiss;
  return { ...now, ready: now.miss < B.cueMiss && hits(B.margin) && hits(-B.spare) };
}
