// Raised detail that catches the light and breaks up the flat walls: rain ledges over and under every window
// band, stiffening ribs up the bridge walls, a coaming and a fender rail on the base.
import { sideLength, addBand } from './carrier-island-soup.js';
import { BLOCKS, BANDS } from './carrier-island-body.js';

const LEDGE = [0.72, 0.75, 0.78], RIB = [0.86, 0.88, 0.9];

export function buildRelief(wall) {
  for (const [name, h0, h1, m] of BANDS) for (let side = 0; side < 4; side++) {
    const s = BLOCKS[name], len = sideLength(s, side);
    addBand(wall, s, side, m * 0.5, len - m * 0.5, h1 + 0.12, h1 + 0.3, 0.35, LEDGE);   // eyebrow over the glass
    addBand(wall, s, side, m * 0.5, len - m * 0.5, h0 - 0.2, h0 - 0.05, 0.12, LEDGE);   // sill
  }
  for (const [name, hTop] of [['tier1', 8.6], ['flag', 9.4]]) for (let side = 0; side < 4; side++) {
    const s = BLOCKS[name], len = sideLength(s, side);
    for (let d = 1.6; d < len - 1; d += 3.1) addBand(wall, s, side, d, d + 0.16, s.h0 + 0.1, hTop, 0.1, RIB);
  }
  for (let side = 0; side < 4; side++) {
    const s = BLOCKS.base, len = sideLength(s, side);
    addBand(wall, s, side, 0, len, 3.4, 3.75, 0.2, LEDGE);
    addBand(wall, s, side, 0, len, 0, 0.35, 0.15, [0.4, 0.42, 0.44]);
  }
}
