// Guided missiles against whoever is in the sky (sim/sky.js): what a seeker can see, the launch, and the flight
// (proportional navigation, limited turn, motor, drag and gravity). North, east, up in metres.
// No graphics code.
import { MISSILES } from '../config/missile.js';
import { sky } from './sky.js';
import { lured, relocks } from './decoy.js';
import { DECOY } from '../config/fight.js';
import { turn } from './hitbox.js';
import { loadout } from './loadout.js';
import { heightAt } from './terrain.js';
import { guide, report, between } from './missile-datalink.js';
import { speedChange, turnLimit } from './missile-motion.js';
import { beaming } from './notch.js';
import * as calls from './missile-calls.js';

const G = 9.80665;
const RAD = Math.PI / 180;
const DT = 0.05; // jets move on a path, so a short step of this size is enough to find the target's speed
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const length = (a) => Math.hypot(a[0], a[1], a[2]);
const scale = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
let launched = 0; // every missile gets its own id

// Jet i now, as { p: [n, e, u], v: [n, e, u] }.
function jetAt(targets, i, seconds) {
  const a = targets.at(i, seconds), b = targets.at(i, seconds + DT);
  const p = [a.north, a.east, a.altitude];
  return { p, v: [(b.north - a.north) / DT, (b.east - a.east) / DT, (b.altitude - a.altitude) / DT] };
}

// The heat seeker's pick: the nearest-to-the-nose jet inside its cone and range, or null.
// own: { q, north, east, up }.
export function seekerPick(own, seconds) {
  const M = MISSILES.aim9;
  const [fn, fe, fd] = turn(own.q, [1, 0, 0]);
  const nose = [fn, fe, -fd];
  let best = null, bestAngle = M.seekerCone * RAD;
  for (let i = 0; i < sky.count(); i++) {
    if (sky.isDown(i, seconds) || sky.at(i, seconds).sheltered) continue; // no heat through a shelter
    const t = jetAt(sky, i, seconds).p;
    const to = [t[0] - own.north, t[1] - own.east, t[2] - own.up];
    const range = length(to);
    if (range > M.seekerRange || range < 1) continue;
    const angle = Math.acos(Math.min(1, Math.max(-1, dot(to, nose) / range)));
    if (angle < bestAngle) { bestAngle = angle; best = i; }
  }
  return best;
}

// targets: who they can chase, as sim/sky.js. stores: where they come from, as sim/loadout.js.
// What each one in flying() tells of itself is listed in sim/missile-datalink.js.
export function createMissiles(targets = sky, stores = loadout) {
  const flying = []; // { id, type, n, e, u, vn, ve, vu, age, target, lure, support }

  // Launch one. own: { q, north, east, up, vn, ve, vu }. target: a jet number. False if none is left.
  // support: optional, support(m) is true while the launcher still holds the target (a datalink or
  // semi-active missile needs it).
  function fire(type, own, target, support = null) {
    if (target === null || target === undefined) return false;
    const rail = stores.take(type); // from the wing that has more
    if (!rail) return false;
    const [sn, se, sd] = turn(own.q, rail.at);
    const [dn, de, dd] = turn(own.q, [0, 0, 1]); // the rack kicks it away from the belly of the jet
    const eject = MISSILES[type].eject ?? MISSILES.eject; // a rail-launched missile has its own
    flying.push({
      id: ++launched, support, supported: !!support, active: false, found: false, lost: false, toActive: null, toImpact: null,
      type, n: own.north + sn, e: own.east + se, u: own.up - sd,
      vn: own.vn + dn * eject, ve: own.ve + de * eject, vu: own.vu - dd * eject, age: 0, target,
    });
    calls.launched(targets === sky, MISSILES[type]);
    return true;
  }

  // Moves every missile on. Returns { bursts, ignited: [[n, e, u]], downed: [{ jet, at }] }.
  // lit: the jet the radar is locked on, which a semi-active missile fired without support needs.
  function step(dt, seconds, lit = null) {
    const out = { bursts: [], downed: [], ignited: [] };
    for (let k = flying.length - 1; k >= 0; k--) {
      const m = flying[k], M = MISSILES[m.type];
      const before = m.age;
      m.age += dt;
      const drop = M.drop ?? MISSILES.drop;
      if (before <= drop && m.age > drop) out.ignited.push([m.n, m.e, m.u]); // the motor lights
      const v = [m.vn, m.ve, m.vu];
      const speed = Math.max(length(v), 1);
      const dir = scale(v, 1 / speed);
      let a = [0, 0, -G]; // gravity only while it drops from the rail
      let ended = m.age > M.life;
      const chasing = m.target !== null && !targets.isDown(m.target, seconds);
      // Is the jet flying across its line of sight? Chaff needs that to fool a radar missile.
      const now0 = chasing ? jetAt(targets, m.target, seconds) : null;
      const across = !!now0 && !!(M.active || M.semiActive) && beaming([m.n, m.e, m.u], now0.p, now0.v);
      // Chaff cannot fool a seeker that is not yet looking.
      if (chasing && !m.lure && m.age > drop && !(M.active && m.support && !m.active)) {
        m.lure = lured(m, targets.at(m.target, seconds), targets.flares(m.target), Math.random, across);
        if (m.lure) { m.until = m.age + DECOY.hold; m.decoyed = true; }
      }
      // Drawn off by a flare or chaff, it steers for that for a moment. Then it may find the jet
      // again; if not, it flies on blind.
      if (m.lure && m.age > m.until) {
        m.lure = null;
        const t = chasing ? jetAt(targets, m.target, seconds).p : null;
        const to = t && [t[0] - m.n, t[1] - m.e, t[2] - m.u];
        const ahead = !!to && between(to, dir) < M.gimbal * RAD;
        if (!relocks(ahead && !across)) m.target = null;
      }
      const f = m.lure;
      const truth = chasing && m.target !== null ? jetAt(targets, m.target, seconds) : null;
      const steer = guide(m, M, truth, seconds, lit);
      const target = f ? { p: f.p, v: f.v } : steer;
      if (m.age > drop) {
        let turning = [0, 0, 0]; // what guidance asks for, across its path
        if (target) {
          const r = [target.p[0] - m.n, target.p[1] - m.e, target.p[2] - m.u];
          const range = Math.max(length(r), 1);
          const los = scale(r, 1 / range);
          const vr = [target.v[0] - v[0], target.v[1] - v[1], target.v[2] - v[2]];
          const spin = scale(cross(r, vr), 1 / (range * range)); // how fast the line of sight turns
          const closing = Math.max(-dot(r, vr) / range, 0);
          const off = Math.acos(Math.min(1, Math.max(-1, dot(los, dir))));
          if (off < M.gimbal * RAD) { // it has not lost sight of the jet
            const cmd = scale(cross(spin, los), M.nav * closing);
            const along = dot(cmd, dir); // fins cannot push it forwards or back
            turning = cmd.map((x, j) => x - dir[j] * along);
          }
        }
        // The body and fins also hold its weight across the path, and that costs drag like any turn. Too
        // slow or too high to pull what it wants, it turns less and sags.
        let lift = turning.map((x, j) => x + G * ((j === 2 ? 1 : 0) - dir[j] * dir[2]));
        const limit = turnLimit(M, m.age, m.u, speed), load = length(lift);
        if (load > limit) lift = scale(lift, limit / load);
        const along = speedChange(M, m.age, m.u, speed, Math.min(load, limit));
        a = a.map((x, j) => x + lift[j] + dir[j] * along);
      }
      const from = [m.n, m.e, m.u];
      m.vn += a[0] * dt; m.ve += a[1] * dt; m.vu += a[2] * dt;
      const now = Math.hypot(m.vn, m.ve, m.vu);
      if (now > M.topSpeed) { const s = M.topSpeed / now; m.vn *= s; m.ve *= s; m.vu *= s; }
      m.n += m.vn * dt; m.e += m.ve * dt; m.u += m.vu * dt;
      let struck = false;
      // Did it pass within fuze distance of the jet during this step?
      if (truth && m.target !== null && !f && m.age > drop) {
        const to = jetAt(targets, m.target, seconds + dt);
        const d = closest(from, [m.n, m.e, m.u], truth.p, to.p);
        if (d < M.fuze) {
          if (targets.hit(m.target, seconds, 999, { missile: true, id: m.id })) out.downed.push({ jet: m.target, at: [m.n, m.e, m.u] });
          out.bursts.push([m.n, m.e, m.u]);
          ended = 'burst';
          struck = true;
        }
      }
      const blind = m.decoyed && (m.target === null || m.lure); // drawn off: it never bursts
      if (!ended && m.u < heightAt(m.n, m.e)) { if (!blind) out.bursts.push([m.n, m.e, m.u]); ended = 'burst'; }
      if (ended) {
        if (ended !== 'burst' && !blind) out.bursts.push([m.n, m.e, m.u]); // burnt out: it blows itself up
        flying.splice(k, 1);
      } else report(m, M, target);
      if (!(m.target !== null && targets.isDown(m.target, seconds)) || struck) { // a jet already down needs no words
        calls.watch(m, M, {
          mine: targets === sky, struck, ended: !!ended,
          range: truth ? Math.hypot(truth.p[0] - m.n, truth.p[1] - m.e, truth.p[2] - m.u) : null,
          coasting: m.age > drop + M.burn && !m.lure,
        });
      }
    }
    return out;
  }

  return {
    fire, step,
    flying: () => flying,
    left: (type) => stores.count(type),
    reset() { stores.rearm(); flying.length = 0; },
  };
}

// Smallest distance between a missile going from a to b and a jet going from c to d over the same step.
function closest(a, b, c, d) {
  const rel0 = [a[0] - c[0], a[1] - c[1], a[2] - c[2]];
  const rel1 = [b[0] - d[0], b[1] - d[1], b[2] - d[2]];
  const dv = [rel1[0] - rel0[0], rel1[1] - rel0[1], rel1[2] - rel0[2]];
  const l2 = dot(dv, dv);
  const t = l2 > 0 ? Math.min(1, Math.max(0, -dot(rel0, dv) / l2)) : 0;
  return length([rel0[0] + dv[0] * t, rel0[1] + dv[1] * t, rel0[2] + dv[2] * t]);
}
