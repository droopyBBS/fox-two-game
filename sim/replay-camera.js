// The replay's chase camera: behind and a little above the jet it follows, horizon level, only ever
// turning left and right. The whole path is worked out from the recording before it is shown, so it
// can look ahead: it turns gently, does not lag at the end, never goes under the ground, and can be
// read at any time, forwards or backwards. No graphics code.

const RAD = Math.PI / 180;
const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const turnTo = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle)); // the short way round

// Each value averaged with up to `half` on each side (fewer near the ends, the same both sides).
function average(values, half) {
  return values.map((_, i) => {
    const w = Math.min(half, i, values.length - 1 - i);
    let sum = 0;
    for (let k = i - w; k <= i + w; k++) sum += values[k];
    return sum / (2 * w + 1);
  });
}
const highest = (values, half) => values.map((_, i) => Math.max(...values.slice(Math.max(0, i - half), i + half + 1)));

// sample(t): the followed thing's [north, east, altitude, q0, q1, q2, q3] at time t.
// from, to: the times the replay covers. C: CRASH.replay. groundAt(north, east): land height.
// C.from, if given: { distance, height, until, seconds }: it is that far and high up to time until,
// and closes to C's over the seconds after.
export function createChasePath(sample, from, to, C, groundAt) {
  const count = Math.max(2, Math.ceil((to - from) * C.rate) + 1);
  const step = (to - from) / (count - 1);
  const samples = (seconds) => (step > 0 ? Math.round(seconds / step) : 0);
  const poses = Array.from({ length: count }, (_, i) => Array.from(sample(from + i * step)));

  // Which way it was going: over the ground, or where the nose points when it is barely moving
  // over the ground (parked, or going straight up or down the nose decides nothing: keep the last).
  const look = Math.max(1, samples(C.look));
  const wanted = poses.map((p, i) => {
    const a = Math.max(0, i - look), b = Math.min(count - 1, i + look);
    const north = poses[b][0] - poses[a][0], east = poses[b][1] - poses[a][1];
    if (step > 0 && Math.hypot(north, east) / ((b - a) * step) > C.minSpeed) return Math.atan2(east, north);
    const [, , , q0, q1, q2, q3] = p;
    const nn = 1 - 2 * (q2 * q2 + q3 * q3), ne = 2 * (q1 * q2 + q0 * q3);
    return Math.hypot(nn, ne) > 0.5 ? Math.atan2(ne, nn) : null;
  });
  // Turn towards it no faster than the limit, then ease the starts and stops of each turn.
  const most = C.maxTurn * RAD * step;
  let turned = wanted.find((h) => h !== null) ?? 0;
  const limited = wanted.map((h) => {
    if (h !== null) turned += Math.min(most, Math.max(-most, turnTo(h - turned)));
    return turned;
  });
  const headings = average(limited, samples(C.ease)).map((h) => h + C.side * RAD);

  const half = samples(C.smooth);
  const [north, east, altitude] = [0, 1, 2].map((k) => average(poses.map((p) => p[k]), half));

  // How far behind and above, at each point.
  const reach = (key) => north.map((_, i) => (C.from
    ? C.from[key] + (C[key] - C.from[key]) * smooth((from + i * step - C.from.until) / C.from.seconds) : C[key]));
  const distances = reach('distance'), heights = reach('height');

  // How much higher the camera must be for it, and its view of the jet, to clear the ground.
  const need = headings.map((h, i) => {
    const n = north[i] - Math.cos(h) * distances[i], e = east[i] - Math.sin(h) * distances[i];
    const high = altitude[i] + heights[i];
    const middle = groundAt((n + north[i]) / 2, (e + east[i]) / 2) + 1 - (high + altitude[i]) / 2;
    return Math.max(0, groundAt(n, e) + C.minAbove - high, 2 * middle);
  });
  const spread = samples(C.liftSpread);
  const lift = average(highest(need, spread), spread); // never less than needed, and no steps

  return {
    // The camera at time t. after: seconds since the replay ended, over which it draws back.
    // heading: radians from north, clockwise; the camera looks that way.
    // orbit: the right stick's { around, raise } in radians (sim/replay-orbit.js). Around: to the
    // camera's right. Raise: up, at the same distance from what it follows.
    at(t, after = 0, orbit = null) {
      const f = step > 0 ? Math.min(count - 1, Math.max(0, (t - from) / step)) : 0;
      const i = Math.floor(f), j = Math.min(i + 1, count - 1), k = f - i;
      const mix = (values) => values[i] + (values[j] - values[i]) * k;
      const heading = mix(headings) - (orbit?.around ?? 0);
      const base = mix(distances);
      const distance = base + (C.pullBack.distance - base) * smooth(after / C.pullBack.seconds);
      let back = distance, up = mix(heights) * (distance / base);
      if (orbit?.raise) {
        const reach = Math.hypot(back, up), angle = Math.atan2(up, back) + orbit.raise;
        back = reach * Math.cos(angle);
        up = reach * Math.sin(angle);
      }
      const n = mix(north) - Math.cos(heading) * back, e = mix(east) - Math.sin(heading) * back;
      const high = mix(altitude) + up + mix(lift);
      return { north: n, east: e, altitude: Math.max(high, groundAt(n, e) + C.minAbove), heading };
    },
  };
}
