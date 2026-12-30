// What the crash replay records of every flare and chaff bundle, yours and the enemy's: when it left
// and the way it flew, worked out as it left so any moment can be read back. No graphics code.
import { createRing } from './replay-ring.js';
import { fall } from './countermeasures.js';
import { CM } from '../config/countermeasures.js';
import { CRASH } from '../config/crash.js';

const STEP = 0.1, FINE = 4; // seconds between kept points, and steps of fall() to each

export function createDecoyLog(timeline) {
  const points = Math.ceil(Math.max(CM.flare.life, CM.chaff.life) / STEP) + 2;
  const SIZE = 2 + points * 3; // born, flare (1) or chaff (0), then the path
  const ring = createRing(CRASH.shots.decoys, SIZE);
  const item = { p: [0, 0, 0], v: [0, 0, 0] };
  const at = [0, 0, 0];

  function launch(source) {
    const k = ring.add(source), d = ring.data;
    d[k] = timeline.now() - (source.age ?? 0);
    d[k + 1] = source.type === 'flare' ? 1 : 0;
    for (let j = 0; j < 3; j++) { item.p[j] = source.p[j]; item.v[j] = source.v[j]; }
    for (let n = 0; n < points; n++) {
      for (let j = 0; j < 3; j++) d[k + 2 + n * 3 + j] = item.p[j];
      for (let f = 0; f < FINE; f++) fall(item, CM[source.type].drag, STEP / FINE);
    }
  }

  return {
    // After each physics step of flight. lists: every set of chaff and flares in the air.
    step(lists) {
      for (const list of lists) for (const source of list) if (ring.find(source) < 0) launch(source);
    },
    count: ring.count,
    // Decoy i: when it left, whether it is a flare, and its number (for a repeatable scatter).
    born: (i) => ring.data[i * SIZE],
    flare: (i) => ring.data[i * SIZE + 1] === 1,
    serial: ring.serialAt,
    // Where decoy i was at this age: [north, east, up]. The array is reused.
    place(i, age) {
      const d = ring.data, f = Math.min(points - 1.001, Math.max(0, age / STEP)), n = Math.floor(f), m = f - n;
      const k = i * SIZE + 2 + n * 3;
      for (let j = 0; j < 3; j++) at[j] = d[k + j] + (d[k + 3 + j] - d[k + j]) * m;
      return at;
    },
    reset: ring.clear,
  };
}
