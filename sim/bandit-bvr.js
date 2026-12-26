// The enemy pilot in a long-range radar fight. It flies on what it knows of you, not on where you are:
// its own radar, its eyes close in, and its warning receiver (your radar lock; your AIM-120 only once
// that is active). It closes, cranks while its missile needs the lock, defends, and comes back for more.
// Close in it hands over to the dogfight flying (sim/bandit-pilot.js). No graphics code.
// Numbers: TACTICS in config/bvr.js.
import { TACTICS as T } from '../config/bvr.js';
import { heightAt } from './terrain.js';
import { closing } from './missile-warning.js';

// Which jet your radar is locked on (weapon-flight.js keeps it up to date), or null.
export const yourLock = { id: null };

const RAD = Math.PI / 180;
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const flat = (from, to) => Math.hypot(to[0] - from[0], to[1] - from[1]);
const bearing = (from, to) => Math.atan2(to[1] - from[1], to[0] - from[0]);

// Where the nose goes to get round to a heading: part of the way at a time, so it turns level
// and does not pull through the ground to get there. climb: radians.
function toward(me, heading, climb) {
  const now = Math.atan2(me.v[1], me.v[0]);
  const way = now + clamp(wrap(heading - now), -1.4, 1.4);
  return [Math.cos(way) * Math.cos(climb), Math.sin(way) * Math.cos(climb), -Math.sin(climb)];
}

export function createBvr(random = Math.random) {
  let known;    // { p, v, at }: where it last had you, [north, east, down]
  let threats;  // missile -> { since, noticed }: each of your active missiles it has been warned of
  let dodge;    // the side it beams to, while it defends
  let busy;     // it was defending against one a moment ago
  let cold;     // { until, side }: turned away from your lock for a moment
  let lockFor, rest, colds, carried, orbit, crank, mode;

  function reset() {
    known = cold = null;
    threats = new WeakMap();
    dodge = 0;
    busy = false;
    lockFor = rest = colds = 0;
    carried = orbit = crank = 0;
    mode = 'approach';
  }
  reset();

  // Turned so your bearing is at 3 or 9 o'clock, whichever is the shorter way round.
  const beamSide = (me, to) => (wrap(Math.atan2(me.v[1], me.v[0]) - to) >= 0 ? 1 : -1);

  // Seconds until a missile gets here, at the rate it is closing now.
  function arrival(me, m) {
    const rel = [m.n - me.p[0], m.e - me.p[1], -m.u - me.p[2]], v = [m.vn - me.v[0], m.ve - me.v[1], -m.vu - me.v[2]];
    const range = Math.hypot(...rel);
    return range / Math.max(-(rel[0] * v[0] + rel[1] * v[1] + rel[2] * v[2]) / range, 1);
  }

  // me, him: bodies (him: the truth, used only for what it could see). intel: fight-radar.js.
  // missile: your radar missiles that are active on it (one, a list, or null). level: 'Rookie' ... S: that skill.
  // Returns { him: where it thinks you are, plan: how to fly or null to dogfight, chaff }.
  function step(dt, me, him, { intel, missile, level, S, time }) {
    const K = T.skills[level];
    const range = Math.hypot(him.p[0] - me.p[0], him.p[1] - me.p[1], him.p[2] - me.p[2]);
    const height = me.altitude - heightAt(me.p[0], me.p[1]);
    const low = height < T.low;
    carried = Math.max(carried, intel.left);
    lockFor = intel.locked ? lockFor + dt : 0;

    // What it knows. At the start ground control tells it, and again if it has had nothing for long.
    const sees = intel.sees || range < T.visual;
    if (!known || sees || time - known.at > T.control) known = { p: [...him.p], v: [...him.v], at: time };
    else if (lockFor > K.react) {
      // Its warning receiver shows which way your radar is, not how far.
      const way = bearing(me.p, him.p), far = flat(me.p, known.p);
      known.p = [me.p[0] + Math.cos(way) * far, me.p[1] + Math.sin(way) * far, known.p[2]];
    }
    const carry = Math.min(time - known.at, T.carry);
    const believed = { p: known.p.map((x, k) => x + known.v[k] * carry), v: known.v, q: him.q };
    const to = bearing(me.p, believed.p);
    const speed = (wanted) => clamp(0.77 + (wanted - me.speed) * 0.02, 0.25, 1);

    // Your missiles, each once its warning receiver has it and it has taken that in. It defends
    // against the one that gets here first.
    const coming = [].concat(missile ?? []).filter((m) => closing(m, me));
    const taken = (m) => { const t = threats.get(m); return !!t?.noticed && time - t.since >= K.react; };
    for (const m of coming) {
      if (threats.has(m)) continue;
      const alert = busy || coming.some(taken); // already busy with one, it does not miss the next
      threats.set(m, { since: alert ? time - K.react : time, noticed: alert || random() < K.notice });
    }
    if (!coming.length) dodge = 0;
    const [first] = coming.filter(taken).sort((a, b) => arrival(me, a) - arrival(me, b));
    busy = !!first;
    const at = first && [first.n, first.e, -first.u];
    let defending = !!first;
    const away = defending ? Math.hypot(at[0] - me.p[0], at[1] - me.p[1], at[2] - me.p[2]) : Infinity;
    // Its own missile still needs the lock: the good ones hold on while yours is far enough off.
    if (defending && intel.support && away > K.abandon) defending = false;

    let plan = null, chaff = false;
    const pulse = time % T.chaffEvery < 0.1;
    // Flies across the line from a point, a little low, dropping chaff: the notch.
    const notch = (from, side) => {
      const way = bearing(me.p, from);
      chaff = pulse && Math.abs(Math.abs(wrap(Math.atan2(me.v[1], me.v[0]) - way)) - Math.PI / 2) < T.beam * RAD;
      return { d: toward(me, way + side * Math.PI / 2, low ? 0 : -K.dive * RAD), most: S.sustain, throttle: 0.8 };
    };
    const drag = (from) => ({ d: toward(me, bearing(me.p, from) + Math.PI, low ? 0 : -K.dive * RAD), most: S.sustain, throttle: 1 });

    if (defending) {
      cold = null;
      dodge ||= beamSide(me, bearing(me.p, at));
      if (away < K.breakAt) {
        // The last moment: all the g it has, across the missile and out of its plane.
        mode = 'break';
        chaff = K.notches && pulse;
        plan = { d: toward(me, bearing(me.p, at) + dodge * Math.PI / 2, low ? 0.5 : K.breakClimb * RAD), most: S.g, throttle: 1 };
      } else if (!K.notches || away > K.dragBeyond) {
        mode = 'drag'; // a long shot: run it out of speed
        plan = drag(at);
      } else {
        mode = 'notch';
        plan = notch(at, dodge);
      }
    } else {
      // Your lock alone. Having shot, it does not sit and wait to be shot at.
      if (cold && time > cold.until) { cold = null; rest = time + K.again; }
      if (!cold && lockFor > K.react && range < K.wary && range > T.merge && !intel.support
        && intel.left < carried && colds < K.times && time > rest) {
        colds++;
        cold = { until: time + K.cold, side: beamSide(me, to) };
      }
      if (range <= T.merge) {
        mode = 'dogfight';
      } else if (cold) {
        mode = 'cold';
        plan = notch(believed.p, cold.side);
      } else if (intel.support && K.crank) {
        // Crank: as far off to one side as its radar will still hold you.
        mode = 'crank';
        crank ||= beamSide(me, to) * -1;
        plan = { d: toward(me, to + crank * K.crank * RAD, low ? 0 : -K.crankDive * RAD), most: S.sustain, throttle: speed(K.speed) };
      } else {
        if (sees) orbit = 0;
        else if (!orbit && flat(me.p, believed.p) < T.arrive) orbit = beamSide(me, to);
        if (orbit) {
          mode = 'search'; // there, and nothing: it turns and looks
          plan = { d: toward(me, Math.atan2(me.v[1], me.v[0]) + orbit, 0), most: 3, throttle: speed(K.speed) };
        } else {
          mode = sees ? 'approach' : 'last known';
          const climb = clamp(Math.atan2(me.p[2] - believed.p[2], flat(me.p, believed.p)), -T.steep * RAD, T.steep * RAD);
          plan = { d: toward(me, to, climb), most: S.sustain, throttle: speed(K.speed) };
        }
      }
      if (!intel.support) crank = 0;
    }
    return { him: believed, plan, chaff };
  }

  return { step, reset, mode: () => mode };
}
