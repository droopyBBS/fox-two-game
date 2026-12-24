// Where the land meets the sea: one function for the physics and the drawing. No graphics code.
import { TERRAIN, lattice, ramp } from './terrain-base.js';

// The coastline: how far north the water reaches, this far east. It repeats every WAVE metres (a
// whole number of cells). Three layers: great bays and capes drawn point by point, then coves of
// uneven sizes, then roughness. The drawn water's edge (world/sea.js) is this same function, so it
// is what you crash into.
export const WAVE = 96000;

// The great shape: [metres east, metres north, how rocky and ragged 0 to 1]. North of the usual
// -1600 is a bay, south of it a cape. Keep the airfield, the landing challenge start (north -3150,
// east 0) and the carrier (north -8000) clear: tests/terrain.test.mjs checks them.
const SHAPE = [
  [-45000, -2100, 0.5], [-40500, -3900, 1], [-38800, -3700, 0.9], [-37200, -2300, 0.6],
  [-31000, -900, 0.2], [-25000, 450, 0.1], [-19500, 500, 0.15], [-16200, -700, 0.5],
  [-14300, -2900, 0.9], [-12400, -4050, 1], [-10900, -2700, 0.8], [-9500, -3150, 0.9],
  [-7900, -900, 0.25], [-6400, -1650, 0.9], [-5300, -250, 0.3], [-3900, 150, 0.15], [-2300, -650, 0.25],
  [0, -1575, 0.35], [2200, -2600, 0.7], [3500, -3800, 1], [4600, -2700, 0.8],
  [5900, -1000, 0.3], [7300, -250, 0.2], [8500, -1450, 0.9], [9800, -300, 0.2], [13500, -1500, 0.1], [18500, -450, 0.15],
  [23500, -3000, 0.5], [26500, -2100, 0.4], [28500, -2700, 0.6], [31200, -4150, 1], [32800, -3850, 0.9],
  [34300, -2000, 0.7], [37500, -350, 0.2], [41500, 300, 0.45], [44500, -100, 0.6],
];
const wrap = (east) => ((east % WAVE) + WAVE) % WAVE;

// Smooth curve through the points, going round and round. 'what' is 1 for north, 2 for rockiness.
const KNOTS = SHAPE.map(([east, north, rough]) => [wrap(east), north, rough]).sort((p, q) => p[0] - q[0]);
const knot = (i) => {
  const n = KNOTS.length, k = ((i % n) + n) % n;
  return [KNOTS[k][0] + Math.floor(i / n) * WAVE, KNOTS[k][1], KNOTS[k][2]];
};
function curve(east, what) {
  const at = wrap(east);
  let i = -1;
  while (i + 1 < KNOTS.length && KNOTS[i + 1][0] <= at) i++;
  const p = knot(i - 1), q = knot(i), r = knot(i + 1), s = knot(i + 2);
  const span = r[0] - q[0], u = (at - q[0]) / span;
  const lean = (before, after) => (after[what] - before[what]) / (after[0] - before[0]) * span;
  return q[what] * (1 + 2 * u) * (1 - u) ** 2 + lean(p, r) * u * (1 - u) ** 2
    + r[what] * u * u * (3 - 2 * u) + lean(q, s) * u * u * (u - 1);
}

// Coves and the points between them: no two alike, many shallow and a few deep.
const COVES = (() => {
  const chance = (i, k) => lattice(i, k + 71);
  const list = [];
  for (let from = 0, i = 0; from < WAVE; i++) {
    let length = 700 + 6500 * chance(i, 1) ** 1.6;
    if (WAVE - from - length < 1200) length = WAVE - from;
    const depth = length * (chance(i, 2) < 0.3 ? 0.012 : 0.05 + 0.24 * chance(i, 3) ** 1.3);
    list.push({ from, length, depth: Math.min(depth, 950), lean: 0.65 + 0.8 * chance(i, 4) });
    from += length;
  }
  return list;
})();
// How far into its cove this is: 0 at a point, 1 in the middle.
function cove(east) {
  const at = wrap(east);
  let low = 0, high = COVES.length - 1;
  while (low < high) {
    const mid = (low + high + 1) >> 1;
    if (COVES[mid].from <= at) low = mid; else high = mid - 1;
  }
  const { from, length, depth, lean } = COVES[low];
  const across = Math.min(1, (at - from) / length) ** lean;
  return { depth, bay: (Math.sqrt(Math.sin(Math.PI * across) ** 2 + 0.012) - 0.11) / 0.896 };
}

// 0 on a sandy stretch to 1 on a rocky point.
export function rockiness(east) {
  const { depth, bay } = cove(east);
  return Math.min(1, Math.max(0, curve(east, 2) * 1.25 - 0.35
    + 0.7 * Math.min(1, depth / 180) * (1 - ramp(0.05, 0.5, bay))));
}

const TURN = (2 * Math.PI) / WAVE;
const sine = (east, times, phase) => Math.sin(times * TURN * east + phase);
// Everything smaller than the great shape.
function detail(east) {
  const { depth, bay } = cove(east);
  // Shallow coves just behind the runway, so none reaches up to it.
  const open = 0.25 + 0.75 * ramp(1500, 3500, Math.abs(wrap(east + WAVE / 2) - WAVE / 2));
  const rough = curve(east, 2), jag = 0.1 + 0.9 * rockiness(east);
  // Sandy stretches keep their coves gentle; rocky ones are cut deep.
  return depth * bay * (0.6 + 0.6 * rough) * open
    + (40 + 90 * rough) * sine(east, 61, 1.9) * sine(east, 23, 0.2)
    + jag * (48 * sine(east, 113, 3.3) + 30 * sine(east, 227, 1.1) + 17 * sine(east, 389, 4.6)
      + 9 * sine(east, 661, 2.9));
}
// Behind the runway the water starts just where it always has.
KNOTS[0][1] -= detail(0); // the first knot is the one at east 0
export const shoreline = (east) => curve(east, 1) + detail(east);

// How much wider a strip drawn due north and south must be to stay as wide across a slanting shore.
export const slant = (east) => Math.min(2.4, Math.hypot(1, (shoreline(east + 5) - shoreline(east - 5)) / 10));
// Metres of sand due north of the water's edge: wide in the bays, little on the points.
export const beachWidth = (east) => slant(east) * (1 - 0.8 * rockiness(east))
  * (TERRAIN.beach + 45 * sine(east, 58, 2.0) + 20 * sine(east, 166, 5.0));

// The furthest south and north the water's edge ever gets.
const edges = Array.from({ length: WAVE / 10 }, (_, i) => shoreline(i * 10));
export const COAST_SOUTH = Math.floor(Math.min(...edges)) - 2;
export const COAST_NORTH = Math.ceil(Math.max(...edges)) + 2;
export const inSea = (north, east) => north < COAST_NORTH && (north < COAST_SOUTH || north < shoreline(east));
