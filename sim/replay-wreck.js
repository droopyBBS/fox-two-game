// A shot-down jet's fall as the replay needs it: where it was this many seconds after it was hit,
// for any age, in any order. The fall itself is sim/wrecks.js's. No graphics code.
import { fall } from './wrecks.js';

const STEP = 0.1;
const copy = (w) => ({ ...w, down: w.down && { ...w.down } });

// wreck: as createWreck() made it, at the moment of the hit.
export function wreckPath(wreck) {
  const states = [copy(wreck)];
  const last = copy(wreck);
  return {
    // The wreck at this age: { n, e, u, vn, ve, vu, heading, pitch, roll, down, look }.
    at(age) {
      const f = Math.max(0, age) / STEP, i = Math.floor(f);
      while (states.length < i + 2) { fall(last, STEP); states.push(copy(last)); }
      const a = states[i], b = states[i + 1], k = f - i;
      const mix = (key) => a[key] + (b[key] - a[key]) * k;
      const turn = (key) => a[key] + Math.atan2(Math.sin(b[key] - a[key]), Math.cos(b[key] - a[key])) * k;
      return {
        ...a, n: mix('n'), e: mix('e'), u: mix('u'), heading: turn('heading'), pitch: mix('pitch'), roll: mix('roll'),
        down: a.down && { water: a.down.water, age: mix2(a, b, k) },
      };
    },
  };
}
const mix2 = (a, b, k) => a.down.age + (b.down.age - a.down.age) * k;
