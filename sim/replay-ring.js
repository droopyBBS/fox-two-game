// Two small stores the crash replay records into. A ring: the newest `capacity` rows of numbers,
// for things born by the hundred (tracers, flares). A history: what something was from each moment
// on, for things that seldom change. No graphics code.

let serial = 0; // never reused, so a mark left on an object from an earlier flight is seen as stale

export function createRing(capacity, size) {
  const data = new Float64Array(capacity * size);
  const serials = new Float64Array(capacity);
  let next = 0, count = 0;
  return {
    data,
    size,
    count: () => count,
    // A new row for `owner`: returns where it starts in data. The owner is marked with it.
    add(owner) {
      const slot = next;
      next = (next + 1) % capacity;
      if (count < capacity) count++;
      serials[slot] = ++serial;
      owner.replaySlot = slot;
      owner.replaySerial = serial;
      return slot * size;
    },
    // Where the owner's row starts, or -1 if it has none (or it has been written over).
    find: (owner) => (owner.replaySerial !== undefined && serials[owner.replaySlot] === owner.replaySerial ? owner.replaySlot * size : -1),
    serialAt: (i) => serials[i],
    clear() { next = count = 0; serials.fill(0); },
  };
}

export function createHistory() {
  const times = [], values = [], keys = [];
  return {
    // From time t on it is `value`. Kept only if `key` (the value itself if left out) has changed.
    set(t, value, key = value) {
      if (keys.length && keys[keys.length - 1] === key) return;
      times.push(t);
      values.push(value);
      keys.push(key);
    },
    // What it was at time t; before the first record, the first value.
    at(t) {
      let i = times.length - 1;
      while (i > 0 && times[i] > t + 1e-9) i--;
      return values[i];
    },
    empty: () => !times.length,
    clear() { times.length = values.length = keys.length = 0; },
  };
}
