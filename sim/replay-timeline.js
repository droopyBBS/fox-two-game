// The recording behind the crash replay: the last seconds, as tracks (numbers that change smoothly,
// such as where a jet was) and events (things that happened at one moment, such as a wing coming off).
// Both can be read back at any time, forwards or backwards. It knows nothing of what is recorded:
// each thing that is replayed makes its own track here, from its own file. No graphics code.

const GAP = 0.25; // a track with no sample this long after its last one (or before its first) is not there

// size: numbers in a sample. held: which of them jump rather than change smoothly.
// quat: where a turn (four numbers) starts, or -1.
function createTrack(capacity, clock, { size, held = [], quat = -1 }) {
  const times = new Float64Array(capacity);
  const data = new Float64Array(capacity * size);
  const jumps = Array.from({ length: size }, (_, j) => held.includes(j));
  let count = 0, next = 0;
  const row = (i) => (next - count + i + capacity) % capacity; // i-th oldest sample

  return {
    // at: the moment the sample belongs to; the recording's time if left out.
    write(values, at = clock()) {
      const last = count ? times[row(count - 1)] : -Infinity;
      if (at < last - 1e-9) return;
      const same = at - last < 1e-9;
      const slot = same ? row(count - 1) : next;
      times[slot] = at;
      for (let j = 0; j < size; j++) data[slot * size + j] = values[j];
      if (same) return;
      next = (next + 1) % capacity;
      count = Math.min(count + 1, capacity);
    },
    // The sample at time t, written into out. False if there is nothing then.
    read(t, out) {
      if (!count || t < times[row(0)] - GAP || t > times[row(count - 1)] + GAP) return false;
      let low = 0, high = count - 1;
      while (low < high) {
        const middle = (low + high + 1) >> 1;
        if (times[row(middle)] <= t + 1e-9) low = middle; else high = middle - 1;
      }
      const a = row(low), b = row(Math.min(low + 1, count - 1));
      const k = times[b] > times[a] ? Math.min(1, Math.max(0, (t - times[a]) / (times[b] - times[a]))) : 0;
      // A turn and its negative are the same turn: blend towards the nearer one.
      let sign = 1;
      if (quat >= 0) {
        let dot = 0;
        for (let j = quat; j < quat + 4; j++) dot += data[a * size + j] * data[b * size + j];
        sign = dot < 0 ? -1 : 1;
      }
      for (let j = 0; j < size; j++) {
        const from = data[a * size + j];
        const to = data[b * size + j] * (quat >= 0 && j >= quat && j < quat + 4 ? sign : 1);
        out[j] = jumps[j] ? (k < 1 ? from : to) : from + (to - from) * k;
      }
      if (quat >= 0) {
        const length = Math.hypot(out[quat], out[quat + 1], out[quat + 2], out[quat + 3]) || 1;
        for (let j = quat; j < quat + 4; j++) out[j] /= length;
      }
      return true;
    },
    clear() { count = next = 0; },
  };
}

// seconds: how much of the past is kept. step: the shortest time between samples.
export function createTimeline(seconds, step) {
  const capacity = Math.ceil(seconds / step) + 120; // a second spare
  const tracks = [];
  let events = [];
  let now = 0; // seconds since the last clear()
  const clock = () => now;

  return {
    now: clock,
    // The oldest moment that can be shown.
    start: () => Math.max(0, now - seconds),
    tick(dt) { now += dt; },
    track(shape) {
      const track = createTrack(capacity, clock, shape);
      tracks.push(track);
      return track;
    },
    // Something that happened now. keep: it still matters once it is older than the recording
    // (a part that came off stays off).
    event(type, data = {}, { keep = false } = {}) {
      events = events.filter((e) => e.keep || e.t >= now - seconds);
      const event = { t: now, type, data, keep };
      events.push(event);
      return event;
    },
    // What happened after `from`, up to and at `to`.
    events: (from, to) => events.filter((e) => e.t > from && e.t <= to),
    clear() {
      now = 0;
      events = [];
      for (const track of tracks) track.clear();
    },
  };
}
