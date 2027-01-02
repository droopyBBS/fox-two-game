// What a missile steers for, and what it tells of itself. A radar missile with its own seeker
// (config/missile.js `active`) flies on its launcher's datalink until the seeker is near enough to go
// active; if the launcher loses the target before that, it flies to where the target was expected and
// searches there. No graphics code.
// A jet that flies across the seeker's line of sight is lost to it (sim/notch.js).
//   support(m): true while the launcher (a jet or a ground site) still holds the target.
// The fields it keeps on each missile, for the warning scope and the HUD:
//   supported  the launcher holds the target for it and it still needs that (false once found)
//   active     its own seeker is on
//   found      its own seeker has the target (fire and forget from here)
//   lost       nothing is telling it where the target is
//   toActive   seconds until the seeker goes active, or null (on already, or it has none)
//   toImpact   seconds until it gets there, or null (it has nothing to go to, or cannot reach)
import { NOTCH } from '../config/bvr.js';
import { speedChange } from './missile-motion.js';
import { notched, notchApplies } from './notch.js';
import { MISSILES } from '../config/missile.js';

const RAD = Math.PI / 180;
const H = 0.5; // the step of the time estimate, seconds
const G = 9.80665;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const length = (a) => Math.hypot(a[0], a[1], a[2]);
export const between = (a, b) => Math.acos(Math.min(1, Math.max(-1, dot(a, b) / Math.max(length(a) * length(b), 1e-9))));

// m: the missile. truth: the target now { p, v } (north, east, up), or null when there is none.
// lit: the jet a radar is locked on, for a semi-active missile fired without a support function.
// Returns what to steer for, { p, v }, or null.
export function guide(m, M, truth, seconds, lit) {
  const at = [m.n, m.e, m.u];
  const hidden = !!truth && (M.semiActive || m.active) && notchApplies() && notched(at, truth.p, truth.v);
  if (M.semiActive) {
    m.supported = m.target !== null && !!(m.support ? m.support(m) : m.target === lit);
    if (!m.supported) { m.target = null; return null; } // the lock is gone, and it cannot find the jet again
    if (!hidden && truth) m.memo = { p: truth.p, v: truth.v, at: seconds };
    return !truth ? null : hidden && m.memo ? expect(m.memo, seconds, NOTCH.seekerMemory) : truth;
  }
  if (!M.active) return truth; // a heat seeker is on its own from the start
  if (!hidden) m.hiddenAt = null;
  else {
    m.hiddenAt ??= seconds;
    if (m.found && seconds - m.hiddenAt >= NOTCH.seekerCoast) { m.found = false; m.broke = true; }
  }
  // Who tells it where the jet is: its launcher, or with none, what it was fired with, until it is active.
  const held = !!truth && !m.found && (m.support ? !!m.support(m) : !m.active && !m.broke);
  m.supported = held && !!m.support;
  if (m.found && !hidden && truth) {
    m.memo = { p: truth.p, v: truth.v, at: seconds };
    return truth;
  }
  if (!truth) return null;
  if (held || !m.memo) m.memo = { p: truth.p, v: truth.v, at: seconds };
  // A seeker that had the jet and lost it cannot go on guessing its path for long.
  const expected = expect(m.memo, seconds, m.broke && !held ? NOTCH.seekerMemory : Infinity);
  if (!m.found) {
    const toExpected = sub(expected.p, at), toTruth = sub(truth.p, at);
    if (length(toExpected) < M.active) m.active = true;
    if (m.active && !hidden && length(toTruth) < M.active) {
      // Unsupported, it looks towards where it expects the jet; close to that place, straight ahead.
      const look = length(toExpected) > M.searchNear ? toExpected : [m.vn, m.ve, m.vu];
      if (held || between(look, toTruth) < M.search * RAD) { m.found = true; m.broke = false; }
    }
  }
  return m.found && !hidden ? truth : expected;
}

// Where a jet last seen (memo) should be now, carried on for no more than `most` seconds.
function expect(memo, seconds, most) {
  const age = Math.min(seconds - memo.at, most);
  return { p: memo.p.map((x, k) => x + memo.v[k] * age), v: memo.v };
}

// Fills in lost, toActive and toImpact (the last two up to MISSILES.estimateEvery old). aim: what guide() returned (or a decoy), or null.
export function report(m, M, aim) {
  const datalink = !!(M.active && m.support);
  m.lost = m.target === null || (datalink && !m.found && !m.supported) || (!!M.semiActive && !m.supported);
  if (!aim) { m.toActive = m.toImpact = null; m.estimated = undefined; return; }
  // The estimate is the dear part, so it is not made on every step.
  if (m.estimated === undefined || m.age - m.estimated >= MISSILES.estimateEvery - 1e-9) {
    m.estimated = m.age;
    m.eta = estimate(m, M, aim);
  }
  m.toActive = m.active ? null : m.eta.toActive;
  m.toImpact = m.lost ? null : m.eta.toImpact;
}

// { toActive, toImpact } in seconds, each null if it will not happen.
function estimate(m, M, aim) {
  let toActive = null, toImpact = null;
  const to = sub(aim.p, [m.n, m.e, m.u]);
  let range = length(to);
  const approach = -dot(aim.v, to) / Math.max(range, 1); // how fast the target comes to meet it
  let speed = Math.hypot(m.vn, m.ve, m.vu);
  const whole = Math.max(range, 1);
  const climb = Math.max(-1, Math.min(1, (aim.p[2] - m.u) / whole));
  const load = G * Math.sqrt(1 - climb * climb), drop = M.drop ?? MISSILES.drop;
  for (let t = 0, age = m.age; age < M.life; t += H, age += H) {
    const height = m.u + (aim.p[2] - m.u) * (1 - range / whole); // on the straight line there
    const along = age < drop ? 0 : speedChange(M, age, height, speed, load) - G * climb;
    speed = Math.min(M.topSpeed, Math.max(0, speed + along * H));
    if (age > drop + M.burn && speed < MISSILES.dead) break; // it will not get there
    const next = range - (speed + approach) * H;
    if (M.active && !m.active && toActive === null && next <= M.active) toActive = t + H;
    if (next <= 0) { toImpact = t + (H * range) / (range - next); break; }
    range = next;
  }
  return { toActive, toImpact };
}
