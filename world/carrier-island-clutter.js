// Small things that make the island look lived in: boxes of electronics and aerial bases scattered on
// the roofs that show, and conduit pipes running up the walls. Seeded: the same every run.
import { slab, addWalls, hash } from './carrier-island-soup.js';
import { BLOCKS } from './carrier-island-body.js';

const TINTS = [[0.62, 0.65, 0.68], [0.8, 0.82, 0.84], [0.45, 0.48, 0.5], [0.72, 0.74, 0.7], [0.55, 0.6, 0.55]];

// Roofs: [block, height of roof, how many boxes, spots to keep clear as [a0, a1, c0, c1]].
const ROOFS = [
  ['bridge', 17.2, 9, [[8, 25, 2.5, 11.5]]],
  ['priRoof', 21.6, 8, [[8.5, 12, 5, 9], [11, 23.5, 4.5, 9.5], [22.5, 26, 3, 11]]],
];

function inside(spots, a, c) { return spots.some(([a0, a1, c0, c1]) => a > a0 && a < a1 && c > c0 && c < c1); }

export function buildClutter(wall) {
  let n = 0;
  for (const [name, h, count, keep] of ROOFS) {
    const r = BLOCKS[name].r1;
    for (let i = 0, placed = 0; i < 60 && placed < count; i++, n++) {
      const a = r.a0 + 0.5 + hash(n, 1, 7) * (r.a1 - r.a0 - 1.4), c = r.c0 + 0.5 + hash(n, 2, 7) * (r.c1 - r.c0 - 1.4);
      if (inside(keep, a, c)) continue;
      const w = 0.35 + hash(n, 3, 7) * 0.8, d = 0.35 + hash(n, 4, 7) * 0.7, ht = 0.3 + hash(n, 5, 7) * 0.9;
      const tint = TINTS[Math.floor(hash(n, 6, 7) * TINTS.length)];
      addWalls(wall, slab({ a0: a, a1: a + w, c0: c, c1: c + d }, { a0: a + 0.04, a1: a + w - 0.04, c0: c + 0.04, c1: c + d - 0.04 }, h, h + ht), tint, 90 + n);
      if (hash(n, 8, 7) < 0.4) addWalls(wall, slab({ a0: a + w * 0.4, a1: a + w * 0.6, c0: c + d * 0.4, c1: c + d * 0.6 }, null, h + ht, h + ht + 0.35 + hash(n, 9, 7) * 0.5), [0.3, 0.32, 0.34], 91 + n);
      placed++;
    }
  }
  // Conduits: thin dark pipes up the deck-side and sea-side walls of the base and tier 1.
  for (const [name, runs] of [['base', [[3, 3.5], [9, 3.5], [16, 3.5], [27, 3.5]]], ['tier1', [[10, 4.3], [14, 4.3], [20, 4.3], [25, 4.3]]]]) {
    const b = BLOCKS[name];
    for (const [a, len] of runs) for (const side of [0, 1]) {
      const f = len / (b.h1 - b.h0), from = side ? b.r0.c1 : b.r0.c0, to = from + (side ? b.r1.c1 - b.r0.c1 : b.r1.c0 - b.r0.c0) * f, out = side ? 0.02 : -0.16;
      addWalls(wall, slab({ a0: a, a1: a + 0.14, c0: from + out, c1: from + out + 0.18 }, { a0: a, a1: a + 0.14, c0: to + out, c1: to + out + 0.18 }, b.h0 + 0.2, b.h0 + len), [0.3, 0.32, 0.34], 120 + a, true);
    }
  }
}
