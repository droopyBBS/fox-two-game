// The rest of the empty jet's fall, for the replay of an ejection that killed you: the recording
// ends when you die, so the jet is flown on by itself (on the black screen) until it hits. Read at
// any time after your death, in any order. No graphics code.
import * as sim from './flight.js';

const POSE = [sim.N, sim.E, sim.ALT, sim.Q0, sim.Q1, sim.Q2, sim.Q3];
const EVERY = 6; // physics steps between kept poses

// The jet as it is now, with nobody in it: a copy, which the live one no longer touches.
export const leftJet = (aircraft, input) => ({ aircraft: structuredClone(aircraft), input: { ...input } });

// left: leftJet(), used up. seconds: the longest it is flown.
// Returns { hit: { after, burst } or null if still flying then, pose(after) }. burst: false if it
// flew off the map.
export function flyOn({ aircraft, input }, seconds) {
  const poses = [], times = [];
  const keep = (t) => { times.push(t); poses.push(POSE.map((key) => aircraft.state[key])); };
  keep(0);
  let hit = null;
  for (let i = 1; i <= seconds / sim.STEP && !hit; i++) {
    sim.step(aircraft, input, sim.STEP);
    if (aircraft.event) hit = { after: i * sim.STEP, burst: aircraft.event === 'crash' };
    if (hit || i % EVERY === 0) keep(i * sim.STEP);
  }

  return {
    hit,
    // [north, east, altitude, q0, q1, q2, q3], that long after your death.
    pose(after) {
      let j = 1;
      while (j < times.length - 1 && times[j] < after) j++;
      const a = poses[j - 1] ?? poses[0], b = poses[j] ?? a;
      const span = (times[j] ?? 0) - (times[j - 1] ?? 0);
      const k = span > 0 ? Math.min(1, Math.max(0, (after - times[j - 1]) / span)) : 0;
      // A turn and its negative are the same turn: blend towards the nearer one.
      const sign = a[3] * b[3] + a[4] * b[4] + a[5] * b[5] + a[6] * b[6] < 0 ? -1 : 1;
      const out = a.map((v, n) => v + (b[n] * (n >= 3 ? sign : 1) - v) * k);
      const length = Math.hypot(out[3], out[4], out[5], out[6]) || 1;
      for (let n = 3; n < 7; n++) out[n] /= length;
      return out;
    },
  };
}
