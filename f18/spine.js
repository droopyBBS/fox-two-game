// The dorsal spine: the long hump along the back of the Hornet, from the back of the canopy to the
// engines. In photos it is about as wide as the canopy, flat-topped, level behind the cockpit and
// dropping away between the tail fins. Shape: F18.spine, a list of [z, half width, top height].
import { F18 } from './exterior-numbers.js';
import { PAINT, skin } from './shapes.js';
import { loft, tone, seam, rowAt, BODY } from './loft.js';

// Height of the top line of the fuselage proper at z, from its stations.
function bodyTop(z) {
  const rows = F18.body, i = Math.max(1, rows.findIndex((r) => r[0] >= z));
  const [a, b] = [rows[i - 1], rows[i]], f = Math.min(1, Math.max(0, (z - a[0]) / ((b[0] - a[0]) || 1)));
  return a[2] + (b[2] - a[2]) * f;
}

// Smooth value k (1 half width, 2 top) of the spine at z (Catmull-Rom between the listed stations).
function spineAt(z, k) {
  const rows = F18.spine.stations, last = rows.length - 1;
  const next = rows.findIndex((r) => r[0] > z), i = next < 0 ? last - 1 : Math.max(0, next - 1);
  const p = (j) => rows[Math.min(last, Math.max(0, j))][k];
  const t = (z - rows[i][0]) / (rows[i + 1][0] - rows[i][0]), t2 = t * t, t3 = t2 * t;
  return 0.5 * (2 * p(i) + (-p(i - 1) + p(i + 1)) * t + (2 * p(i - 1) - 5 * p(i) + 4 * p(i + 1) - p(i + 2)) * t2
    + (-p(i - 1) + 3 * p(i) - 3 * p(i + 1) + p(i + 2)) * t3);
}

// The height of the jet's back at (x, z): the spine's hump, or the fuselage beside it.
export function surfaceAt(x, z) {
  const [, half, top, bottom, n] = rowAt(BODY, z), mid = (top + bottom) / 2;
  let y = mid + (top - mid) * Math.max(0, 1 - Math.abs(x / half) ** n) ** (1 / n);
  const rows = F18.spine.stations, { corner } = F18.spine;
  if (z >= rows[0][0] && z <= rows[rows.length - 1][0]) {
    const c = (Math.abs(x) / spineAt(z, 1)) ** (1 / corner), base = bodyTop(z) - 0.1;
    if (c < 1) y = Math.max(y, base + Math.sqrt(1 - c * c) ** corner * (spineAt(z, 2) - base));
  }
  return y;
}

export function buildSpine(solids) {
  const { stations, steps, sides, corner } = F18.spine;
  const [start, end] = [stations[0][0], stations[stations.length - 1][0]];
  const rows = [];
  for (let i = 0; i <= steps; i++) {
    const z = start + (end - start) * (i / steps);
    const half = spineAt(z, 1), top = spineAt(z, 2), base = bodyTop(z) - 0.1;
    rows.push(Array.from({ length: sides + 1 }, (_, j) => {
      const a = Math.PI * (1 - j / sides);   // left edge over the top to the right edge
      const c = Math.cos(a), n = Math.sin(a);  // corner < 1 makes the top flatter and the sides steeper
      return [Math.sign(c) * Math.abs(c) ** corner * half, base + n ** corner * (top - base), z];
    }));
  }
  loft(solids, rows, (r, c) => tone(PAINT.top, Math.floor(rows[r][0][2] / 0.9) + 3, Math.floor(c / 5)));
  for (const z of [2.6, 3.5, 5.1, 6.6]) {
    const half = spineAt(z, 1), top = spineAt(z, 2), base = bodyTop(z) - 0.1;
    seam(solids, (t) => {
      const c = -Math.cos(Math.PI * t), n = Math.sin(Math.PI * t);
      return [Math.sign(c) * Math.abs(c) ** corner * (half + 0.004), base + n ** corner * (top - base + 0.004), z];
    }, [0, 0, 0.012], PAINT.line, sides);
  }
  // The front end is closed, or you see into the hump from the cockpit.
  solids.add(skin([rows[0], rows[0].map(([x]) => [x, bodyTop(start) - 0.1, start])]), PAINT.top);
}
