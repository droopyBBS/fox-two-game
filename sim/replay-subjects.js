// What the replay's camera can follow besides your jet: the enemy (the one that got you, else the
// nearest) and the missile that got you. Each is { id, label, from, to, sample(t), exists(t), camera }:
// sample gives [north, east, altitude, q0, q1, q2, q3] at any time, for sim/replay-camera.js.
// No graphics code.
import * as sim from './flight.js';
import { CRASH } from '../config/crash.js';

const V = CRASH.views;

// last: the last opponents' snapshot. me: your state at the end. end: that moment. A jet number or null.
export function pickEnemy(jets, last, me, end) {
  const known = jets.list().filter((entry) => jets.read(entry.id, end));
  if (last?.shooter != null && known.some((entry) => entry.id === last.shooter)) return last.shooter;
  let best = null, nearest = last?.fight ? Infinity : V.enemyRange;
  for (const { id } of known) {
    const at = jets.read(id, end);
    const range = Math.hypot(at.north - me[sim.N], at.east - me[sim.E], at.altitude - me[sim.ALT]);
    if (range <= nearest) { nearest = range; best = id; }
  }
  return best;
}

export function enemySubject(jets, id, from, to) {
  let held = null; // the last pose seen, for a moment when there is none
  return {
    id: 'enemy', label: 'Enemy', from, to, camera: V.enemy,
    exists: (t) => !!jets.read(id, t),
    // How far a falling wreck has gone, [north, east, up], in the seconds the replay has held at its
    // end, for the camera to go with it. Null for a jet that does not fall.
    drift(held) {
      const at = held > 0 ? jets.read(id, to) : null;
      if (!at?.wreck) return null;
      const w = jets.wreckOf(id).path.at(at.age + held);
      return [w.n - at.north, w.e - at.east, w.u - at.altitude];
    },
    sample(t) {
      const at = jets.read(id, t) ?? jets.read(id, to);
      if (!at) return held ?? [0, 0, 0, 1, 0, 0, 0];
      const half = (at.wreck?.heading ?? 0) / 2;
      held = [at.north, at.east, at.altitude, ...(at.q ?? [Math.cos(half), 0, 0, Math.sin(half)])];
      return held;
    },
  };
}

// r: its record in sim/replay-missiles.js. Null if it ended before the replay starts.
export function missileSubject(missiles, r, from, to) {
  const start = Math.max(from, r.born), end = Math.min(to, r.died ?? to);
  if (end <= start) return null;
  return {
    id: 'missile', label: 'Missile', from: start, to: end, camera: V.missile,
    // From its launch until a few seconds after it ends: the camera stays where it hit.
    exists: (t) => t >= r.born && t <= (r.died ?? to) + V.afterHit,
    sample(t) {
      const [north, east, altitude, vn, ve] = missiles.place(r, t);
      const half = Math.atan2(ve, vn) / 2;
      return [north, east, altitude, Math.cos(half), 0, 0, Math.sin(half)];
    },
  };
}
