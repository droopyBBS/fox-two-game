// The Ford island's top: a tall sensor house carrying the Dual Band Radar (six flat arrays flush in its faces,
// two on each long side and one at each end), a slender composite mast behind it, a white radome and whips.
// Public sources: six flush-mounted array panels; the rest is estimated from photographs.
import { slab, addWalls, addRound, addOnSide, addPlane, cellUv } from './carrier-island-soup.js';

const WHITE = [1.15, 1.15, 1.12], GREY = [0.62, 0.65, 0.68], DARK = [0.34, 0.36, 0.38], PALE = [0.86, 0.88, 0.9];

// A dome: a few rings of shrinking radius.
function dome(wall, a, c, h, r, tint) {
  const rings = [[0, 1], [0.35, 0.94], [0.7, 0.74], [0.93, 0.4], [1, 0.0]];
  for (let i = 0; i < rings.length - 1; i++) addRound(wall, a, c, h + r * rings[i][0], h + r * rings[i + 1][0], r * rings[i][1], r * rings[i + 1][1], 12, tint, false);
}

export function buildMasts(wall, decal, soft) {
  // The sensor house on the tower: raked faces, the six arrays, a dark roof.
  const house = slab({ a0: 11.4, a1: 22.6, c0: 4.5, c1: 9.5 }, { a0: 12.4, a1: 21.6, c0: 5.1, c1: 8.9 }, 24, 31);
  addWalls(wall, house, [0.78, 0.82, 0.86], 401);
  const array = cellUv('array');
  for (const [d0, d1] of [[0.6, 5.2], [5.8, 10.4]]) for (const side of [0, 2]) addOnSide(decal, house, side, d0, d1, 24.9, 30.1, array, 0.05);
  for (const side of [1, 3]) addOnSide(decal, house, side, 0.4, 4.6, 24.9, 30.1, array, 0.05);
  addWalls(wall, slab({ a0: 11.8, a1: 22.2, c0: 4.9, c1: 9.1 }, null, 31, 31.5), [0.4, 0.42, 0.44], 402);
  // Platform round the waist of the tower, and a short mast on the house with a radome on top.
  addWalls(wall, slab({ a0: 11, a1: 23, c0: 4.3, c1: 9.7 }, null, 24, 24.25), [0.45, 0.47, 0.5], 403, true);
  addRound(wall, 17, 7, 31.5, 36, 0.25, 0.12, 8, GREY);
  dome(wall, 17, 7, 33.6, 1.0, WHITE);
  addRound(wall, 17, 7, 35, 38.5, 0.05, 0.02, 4, DARK, false);
  // The composite mast aft of the house: a tapering four-sided column with platforms and a yard arm.
  const mast = slab({ a0: 9.2, a1: 11, c0: 6.1, c1: 7.9 }, { a0: 9.7, a1: 10.5, c0: 6.5, c1: 7.5 }, 21.6, 39);
  addWalls(wall, mast, PALE, 410);
  for (const h of [27, 33]) addWalls(wall, slab({ a0: 8.6, a1: 11.6, c0: 5.6, c1: 8.4 }, null, h, h + 0.22), [0.4, 0.42, 0.44], 411 + h, true);
  addPlane(decal, [10.1, 4.2], [10.1, 9.8], 35, 35.3, cellUv('cables'));
  addRound(wall, 10.1, 7, 39, 43, 0.06, 0.02, 4, DARK, false);
  addRound(wall, 10.1, 7, 41, 41.4, 0.0, 0.0, 4, [1.6, 0.3, 0.25], false);
  // A white radome and a rotating dish on the Pri-Fly roof, and whips round it.
  dome(wall, 24.4, 8.8, 21.6, 1.1, WHITE);
  addRound(wall, 24.4, 5.2, 21.6, 22.5, 0.3, 0.25, 8, GREY);
  addPlane(decal, [24.4, 3.9], [24.4, 6.5], 22.5, 24.2, cellUv('bedspring'));
  for (const [a, c, h0, len] of [[9, 3.4, 21.6, 5], [25.5, 10.5, 21.6, 6], [23, 3.2, 21.6, 3.5], [5.5, 2, 13, 5], [27, 12, 17.2, 6], [27.5, 2, 17.2, 4.5],
    [4, 5, 9, 4.5], [26, 12, 13, 5], [2, 4, 4.2, 4]]) addRound(wall, a, c, h0, h0 + len, 0.05, 0.02, 4, DARK, false);
}
