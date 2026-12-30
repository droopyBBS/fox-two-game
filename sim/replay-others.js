// What the crash replay records of the other jets that fight you: where each was and what it was
// doing, its fall once shot down, your own jet's damage and the hits you took. Read back at any time,
// in any order. No graphics code.
import * as sim from './flight.js';
import { kills } from './kills.js';
import { createWreck } from './wrecks.js';
import { wreckPath } from './replay-wreck.js';
import { turn } from './hitbox.js';
import { WRECK } from '../config/wreck.js';

const POSE = [sim.N, sim.E, sim.ALT, sim.Q0, sim.Q1, sim.Q2, sim.Q3];
const FLAGS = ['alive', 'burner', 'firing', 'stage', 'gear'];
const SIZE = POSE.length + FLAGS.length;
const FIRST_FLAG = POSE.length;
const HELD = ['alive', 'burner', 'firing', 'stage'].map((key) => FIRST_FLAG + FLAGS.indexOf(key));
const BURNT_OUT = WRECK.ground.burn; // seconds after striking the ground that a wreck is still drawn

const madeByKills = (id) => (kills.diedAt(id) === null ? null : createWreck(id, kills.diedAt(id)));

export function createOtherJets(timeline, wreckOf = madeByKills) {
  const jets = new Map(); // jet number -> { id, look, track, wreck: { born, path } or null }
  const row = new Float64Array(SIZE), out = new Float64Array(SIZE);
  let mine = null;        // your jet's nozzle and damage: [north, east, altitude, stage]
  const mineRow = new Float64Array(4), mineOut = new Float64Array(4);
  let hits = 0;

  function write(j) {
    let entry = jets.get(j.id);
    if (!entry) {
      entry = { id: j.id, look: j.look, track: timeline.track({ size: SIZE, quat: 3, held: HELD }), wreck: null };
      jets.set(j.id, entry);
    }
    entry.look = j.look;
    entry.here = true;
    POSE.forEach((key, k) => { row[k] = j.state[key]; });
    FLAGS.forEach((key, k) => { row[FIRST_FLAG + k] = Number(j[key]) || 0; });
    entry.track.write(row);
    if (j.alive || entry.wreck) return;
    const wreck = wreckOf(j.id);
    if (wreck) entry.wreck = { born: timeline.now(), path: wreckPath(wreck) };
  }

  // The jet at time t: { north, east, altitude, q, alive, burner, firing, stage, gear } while it
  // flies (or stands), { wreck, age } once shot down, null if there is nothing to see.
  function read(id, t) {
    const entry = jets.get(id);
    if (!entry?.here) return null;
    if (entry.wreck && t >= entry.wreck.born) {
      const age = t - entry.wreck.born, w = entry.wreck.path.at(age);
      return w.down && w.down.age > BURNT_OUT ? null : { wreck: w, age, north: w.n, east: w.e, altitude: w.u };
    }
    if (!entry.track.read(t, out) || !out[FIRST_FLAG]) return null;
    const state = { north: out[0], east: out[1], altitude: out[2], q: [out[3], out[4], out[5], out[6]] };
    FLAGS.forEach((key, k) => { state[key] = out[FIRST_FLAG + k]; });
    return state;
  }

  return {
    // After each physics step of flight. snapshot: opponents.js snapshot(), or null. me: your state.
    step(snapshot, me) {
      if (!snapshot) return;
      for (const j of snapshot.jets) write(j);
      if (me) {
        mine ??= timeline.track({ size: 4, held: [3] });
        const [n, e, d] = turn([me[sim.Q0], me[sim.Q1], me[sim.Q2], me[sim.Q3]], [-9, 0, 0]);
        mineRow.set([me[sim.N] + n, me[sim.E] + e, me[sim.ALT] - d, snapshot.stage]);
        mine.write(mineRow);
      }
      if (snapshot.hits > hits) timeline.event('hit');
      hits = snapshot.hits;
    },
    read,
    // The moments you were hit, after `from` and up to `to`.
    hits: (from, to) => timeline.events(from, to).filter((e) => e.type === 'hit'),
    // Your tail at time t: { north, east, altitude, stage } or null.
    mine(t) {
      if (!mine?.read(t, mineOut)) return null;
      return { north: mineOut[0], east: mineOut[1], altitude: mineOut[2], stage: mineOut[3] };
    },
    wreckOf: (id) => jets.get(id)?.wreck ?? null,
    list: () => [...jets.values()].filter((entry) => entry.here),
    reset() {
      hits = 0;
      for (const entry of jets.values()) { entry.here = false; entry.wreck = null; }
    },
  };
}
