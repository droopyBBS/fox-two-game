// The enemy's tactics: what it does with you on its tail, and how it works round to yours. Each
// answers with a direction to put the nose [north, east, down] and how to fly there. No graphics code.
import { FIGHT } from '../config/fight.js';
import { heightAt } from './terrain.js';

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const size = (v) => Math.hypot(v[0], v[1], v[2]);

// Where the nose goes for a turn: so many radians right (side 1) or left (-1) of the way it is
// flying now, and this far up or down. Taken afresh every step, so it keeps turning.
function turning(me, side, around, climb) {
  const way = Math.atan2(me.v[1], me.v[0]) + side * around;
  return [Math.cos(way) * Math.cos(climb), Math.sin(way) * Math.cos(climb), -Math.sin(climb)];
}

// 1 if that point is to the right of where it is going, -1 to the left.
const sideOf = (me, to) => (me.v[0] * to[1] - me.v[1] * to[0] >= 0 ? 1 : -1);

// The defensive moves. turn: radians from its heading; climb: radians. can: when it makes sense.
const MOVES = {
  break: { turn: 1.5, climb: -0.15, can: () => true },               // hard, level, into you
  high: { turn: 1.2, climb: 0.6, can: (c) => c.speed > 200 },        // up and over
  slice: { turn: 1.4, climb: -0.6, can: (c) => c.height > 2000 },    // down, to get its speed back
  reverse: { turn: -1.5, climb: 0.1, can: (c) => c.range < 1200 },   // the other way: a scissors
  jink: { turn: 1.0, climb: 0, weave: 0.7, can: (c) => c.range < 1000 }, // out of your gun sight
  brake: { turn: 1.5, climb: 0.35, slow: true, can: (c) => c.range < 700 && c.closure > 30 }, // make you fly past
};

// You are behind it. It picks a move, holds it a few seconds, then picks a different one.
export function defend(me, him, g, S, memory, time, random = Math.random) {
  const closure = g.range > 1 ? -(g.to[0] * (him.v[0] - me.v[0]) + g.to[1] * (him.v[1] - me.v[1]) + g.to[2] * (him.v[2] - me.v[2])) / g.range : 0;
  if (!memory.move || time > memory.until) {
    const now = { speed: me.speed, range: g.range, closure, height: me.altitude - heightAt(me.p[0], me.p[1]) };
    const open = S.moves.filter((name) => name !== memory.move && MOVES[name].can(now));
    memory.move = open.includes('brake') && random() < 0.6 ? 'brake' : open[Math.floor(random() * open.length)] ?? 'break';
    memory.side = sideOf(me, g.to);
    memory.until = time + S.hold * (0.6 + random() * 0.8);
  }
  const m = MOVES[memory.move];
  const climb = m.weave ? (Math.floor(time / 1.2) % 2 ? m.weave : -m.weave) : m.climb;
  return { d: turning(me, memory.side, m.turn, climb), throttle: m.slow ? 0.1 : 1, speedBrake: !!m.slow };
}

// Nobody has the other yet: work round to your tail.
export function attack(me, him, g, S, memory, time) {
  memory.move = null;
  const T = FIGHT.tactics;
  // You are behind its wing line: come round in a turn, not a loop straight back at you.
  if (g.off > 1.9) {
    if (!memory.turn || time > memory.turn.until) memory.turn = { side: sideOf(me, g.to), until: time + 4 };
    const rise = Math.atan2(-g.to[2], Math.hypot(g.to[0], g.to[1]));
    // Fast, it turns upward; slow, downward.
    const energy = me.speed > T.fast ? 0.35 : me.speed < T.slow ? -0.35 : 0;
    return { d: turning(me, memory.turn.side, 1.4, clamp(rise + energy, -0.5, 0.6)) };
  }
  memory.turn = null;
  // Close in and not yet round behind you, it goes nearly straight for where you are, so it turns
  // across your tail; otherwise it leads you, to cut you off.
  const lead = g.tail > 0.7 && g.range < 3000 ? 0.3 : clamp(g.range / 500, 0, 3) * 0.6;
  const aim = [0, 1, 2].map((k) => him.p[k] + him.v[k] * lead);
  const d = [aim[0] - me.p[0], aim[1] - me.p[1], aim[2] - me.p[2]];
  // Circling with nothing gained: change the plane, low for speed then high to cut inside.
  if (g.off < 0.6 && g.tail < 1.3) memory.stuck = time;
  memory.stuck ??= time;
  const waited = time - memory.stuck;
  if (S.yoyo && waited > T.patience && g.range < 3000) {
    const low = (waited - T.patience) % 10 < 5;
    d[2] += size(d) * (low ? 0.45 : -0.45);
  }
  return { d };
}
