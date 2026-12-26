// The enemy's flying: where it wants its nose, and the stick and throttle that take it there.
// It flies the same F-16 flight model as you do. No graphics code.
import { FIGHT } from '../config/fight.js';
import { F16 } from '../config/f16.js';
import { GUN } from '../config/gun.js';
import { turn } from './hitbox.js';
import { heightAt } from './terrain.js';
import { attack, defend } from './bandit-moves.js';

const G = 9.80665;
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
export const length = (v) => Math.hypot(v[0], v[1], v[2]);
export const angle = (a, b) => Math.acos(clamp((a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (length(a) * length(b) || 1), -1, 1));

// Which skill is picked (the Fighting page's last row).
let picked = 1;
export const skill = {
  get: () => FIGHT.skills[picked],
  name: () => FIGHT.skills[picked].name,
  cycle() { picked = (picked + 1) % FIGHT.skills.length; },
};

// Vectors here are [north, east, down]. me: { q, p: [n, e, d], v, rollRate, speed }. him: { p, v }.
// Returns { to: from me to him, range, off: angle of him from my nose, tail: angle of me off his tail }.
export function geometry(me, him) {
  const to = [him.p[0] - me.p[0], him.p[1] - me.p[1], him.p[2] - me.p[2]];
  return {
    to, range: length(to),
    off: angle(turn(me.q, [1, 0, 0]), to),
    tail: angle(him.v, to), // 0: I am dead behind him
  };
}

// The point to put the gun on so that rounds fired now meet him.
export function gunPoint(me, him, muzzle = GUN.muzzleSpeed) {
  let t = length([him.p[0] - me.p[0], him.p[1] - me.p[1], him.p[2] - me.p[2]]) / (muzzle * 0.9);
  const at = [0, 1, 2].map((k) => him.p[k] + (him.v[k] - me.v[k]) * t);
  at[2] -= 0.5 * G * t * t; // rounds drop, so aim above
  return at;
}

// The stick that brings the nose to a direction d [n, e, d]. g: the most to pull.
export function steer(me, d, g) {
  const [w, x, y, z] = me.q;
  const [fx, fy, fz] = turn([w, -x, -y, -z], d); // forward, right, down of the jet
  const off = angle([fx, fy, fz], [1, 0, 0]);
  const around = Math.atan2(fy, -fz); // roll needed to put it above the nose
  const down = turn([w, -x, -y, -z], [0, 0, 1]);
  let roll, wanted;
  if (off < 0.35 && Math.abs(around) > 2.1) { // a little below: push, rather than roll over
    roll = clamp(Math.atan2(-fy, fz) * 1.5 - me.rollRate * 0.4, -1, 1);
    wanted = clamp(down[2] - off * 8, -1.5, 1);
  } else {
    roll = clamp(around * 1.8 * clamp(off / 0.12, 0, 1) - me.rollRate * 0.35, -1, 1);
    const lined = clamp(1 - (Math.abs(around) - 0.3) / 1.2, 0, 1); // pull once the roll is nearly right
    // Near the nose, ask for what it takes to close the rest of the angle and no more.
    const upright = down[2]; // 1 level, 0 knife edge
    wanted = off < 0.12 ? upright + (Math.atan2(-fz, fx) * 3.5 * me.speed) / G : 1 + (g - 1) * lined * clamp(off / 0.35, 0.3, 1);
    if (lined === 0 && off >= 0.12) wanted = 0.2; // unloaded while it rolls
  }
  wanted = clamp(wanted, -2, g);
  const pitch = wanted >= 1 ? (wanted - 1) / (F16.fcs.maxG - 1) : (wanted - 1) / (1 - F16.fcs.minG);
  return { pitch: clamp(pitch, -1, 1), roll, yaw: off < 0.15 ? clamp(Math.atan2(fy, fx) * 6, -1, 1) : 0 };
}

// Out of a dive: roll the right way up, then pull. Unloaded while upside down, or it would pull
// towards the ground.
export function recover(me, g) {
  const [w, x, y, z] = me.q;
  const down = turn([w, -x, -y, -z], [0, 0, 1]); // which way is down, seen from the jet
  const bank = Math.atan2(down[1], down[2]);
  const wanted = Math.cos(bank) > 0.3 ? 1 + (g - 1) * Math.cos(bank) : 0;
  return {
    pitch: wanted >= 1 ? (wanted - 1) / (F16.fcs.maxG - 1) : (wanted - 1) / (1 - F16.fcs.minG),
    roll: clamp(-bank * 2 - me.rollRate * 0.4, -1, 1), yaw: 0,
  };
}

// What to do this moment. me as above plus { altitude, climb }. memory: a plain object kept between calls.
// plan: from the long-range tactics (sim/bandit-bvr.js), { d, most, throttle } in place of the dogfight.
// Returns { pitch, roll, yaw, throttle, speedBrake }.
export function fly(me, him, S, memory, time, plan = null) {
  if (plan) return command(me, memory, S, plan.d, plan.most, plan.throttle, false);
  const g = geometry(me, him);
  const behindMe = geometry(him, me); // how you see it
  const threatened = behindMe.tail < 1.2 && behindMe.off < 0.7 && g.range < 1800 && g.off > 1.2;
  const closure = g.range > 1 ? -(g.to[0] * (him.v[0] - me.v[0]) + g.to[1] * (him.v[1] - me.v[1]) + g.to[2] * (him.v[2] - me.v[2])) / g.range : 0;
  let most = S.g, throttle = 1, speedBrake = false, d;
  if (threatened) {
    ({ d, throttle, speedBrake } = defend(me, him, g, S, memory, time));
  } else if (g.range < S.gunRange * 1.4 && g.tail < 1.3 && g.off < 1) {
    memory.move = null;
    memory.stuck = time;
    const aim = gunPoint(me, him, S.muzzle); // saddled: track for the gun
    d = [aim[0] - me.p[0], aim[1] - me.p[1], aim[2] - me.p[2]];
  } else {
    ({ d } = attack(me, him, g, S, memory, time));
    // Keep its speed up: a jet that pulls all it can soon cannot turn at all.
    if (me.speed < FIGHT.tactics.slow) most = Math.min(S.g, S.sustain);
  }
  // A jet turns tightest near one speed: in a close fight it holds that, not flat out.
  const over = me.speed - FIGHT.tactics.corner;
  if (g.range < 2500 && over > 0 && !speedBrake) {
    throttle = Math.min(throttle, over > 25 ? 0.3 : 0.75);
    speedBrake = over > 50;
  }
  // Behind and closing fast: go high and slow down rather than shoot past.
  if (g.tail < 0.8 && g.off < 0.8 && g.range < 900 && closure > 40) {
    throttle = 0.35;
    speedBrake = closure > 90;
    d[2] -= length(d) * 0.25;
  }
  // A long way off it cruises rather than run flat out at you.
  if (g.range > FIGHT.cruise.beyond) throttle = clamp(0.6 + (FIGHT.cruise.speed - me.speed) * 0.03, 0.2, 0.77);
  if (me.speed < 150) throttle = 1; // never let it get slow
  // About to run into you: go to its right and high. closure is how fast the gap shrinks.
  if (closure > 0 && g.range < FIGHT.avoid.range + closure * FIGHT.avoid.seconds && g.off < 1) {
    const aside = Math.max(g.range * 0.7, 150) / (Math.hypot(me.v[0], me.v[1]) || 1);
    d = [g.to[0] - me.v[1] * aside, g.to[1] + me.v[0] * aside, g.to[2] - Math.max(g.range * 0.4, 90)];
    most = Math.max(S.g, 6);
  }
  return command(me, memory, S, d, most, throttle, speedBrake);
}

// The stick for that direction, unless it is too slow or too near the ground.
function command(me, memory, S, d, most, throttle, speedBrake) {
  if (me.speed < 150) throttle = 1;
  // Too slow to turn hard: ease the pull and get the nose down to speed up.
  if (me.speed < 140) { most = 3; d[2] += length(d) * 0.3; }

  // The ground comes first. It looks a few seconds ahead.
  // It allows for the roll upright and the arc of the pull out.
  const sink = Math.max(0, -me.climb);
  // The highest ground on its way for the next few seconds: hills rise into the path.
  const ground = Math.max(...[0, 4, 8].map((s) => heightAt(me.p[0] + me.v[0] * s, me.p[1] + me.v[1] * s)));
  const height = me.altitude - ground;
  const careful = FIGHT.careful;
  const limit = height < careful.height && me.strain > careful.strain ? careful.g : Infinity; // a blacked-out pilot flies into the ground
  const needed = sink * 1.5 + (sink * me.speed) / (G * 4);
  memory.recovering = height - needed < FIGHT.floor || (!!memory.recovering && (me.climb < 20 || height < FIGHT.floor * 1.3));
  if (memory.recovering) return { ...recover(me, Math.min(limit, Math.max(S.g, 6))), throttle: me.speed > 260 ? 0.4 : 1, speedBrake: me.speed > 260 };

  return { ...steer(me, d, Math.min(limit, most)), throttle, speedBrake };
}
