// Keeps the last seconds of the jet's flight so a crash can be replayed, and says which part of a
// crash is on. No graphics code.
import { STEP, N, E, ALT, Q0, Q1, Q2, Q3 } from './flight.js';
import { CRASH } from '../config/crash.js';

const KEYS = [N, E, ALT, Q0, Q1, Q2, Q3]; // a pose is these seven numbers, in this order

export function createRecorder(seconds) {
  const capacity = Math.ceil(seconds / STEP) + 1;
  const data = new Float64Array(capacity * KEYS.length);
  let count = 0, next = 0;
  const rowOf = (i) => ((next - count + i) % capacity + capacity) % capacity * KEYS.length;

  return {
    record(state) {
      KEYS.forEach((key, j) => { data[next * KEYS.length + j] = state[key]; });
      next = (next + 1) % capacity;
      count = Math.min(count + 1, capacity);
    },
    clear() { count = next = 0; },
    // How much flight is kept, up to the length asked for.
    seconds: () => Math.max(0, (count - 1) * STEP),
    // The pose t seconds after the oldest one kept, written into out.
    at(t, out) {
      if (!count) return out;
      const f = Math.min(count - 1, Math.max(0, t / STEP));
      const i = Math.floor(f), k = f - i;
      const a = rowOf(i), b = rowOf(Math.min(i + 1, count - 1));
      for (let j = 0; j < KEYS.length; j++) out[j] = data[a + j] + (data[b + j] - data[a + j]) * k;
      const length = Math.hypot(out[3], out[4], out[5], out[6]) || 1;
      for (let j = 3; j < 7; j++) out[j] /= length;
      return out;
    },
  };
}

// Which part of a crash is on, `time` seconds after it, with a replay of `replay` seconds.
export function phaseAt(time, replay) {
  const { fire, black, hold } = CRASH;
  if (time < fire) return 'fire';
  if (time < fire + black) return 'black';
  if (time < fire + black + replay) return 'replay';
  if (time < fire + black + replay + hold) return 'hold';
  return 'done';
}
