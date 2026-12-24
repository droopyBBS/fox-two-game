// The shelf in front of the pilot: it fills the gap between the open top of the fuselage (a straight
// edge) and the windscreen glass (which narrows to a point), so no hole shows beside the glass.
// Its outer edge lies on the fuselage skin, its inner edge on the glass sill.
import { F18 } from './exterior-numbers.js';
import { CANOPY } from './cockpit-numbers.js';
import { PAINT, skin } from './shapes.js';

// Height of the fuselage skin at the edge of the opening, at depth z.
export function edgeHeight(z, x) {
  const rows = F18.body, i = Math.max(1, rows.findIndex((r) => r[0] >= z));
  const [a, b] = [rows[i - 1], rows[i]], f = Math.min(1, Math.max(0, (z - a[0]) / ((b[0] - a[0]) || 1)));
  const [half, top, bottom, n] = [1, 2, 3, 4].map((k) => a[k] + (b[k] - a[k]) * f);
  const angle = Math.asin(Math.min(1, (x / half) ** (n / 2)));
  return (top + bottom) / 2 + Math.cos(angle) ** (2 / n) * (top - bottom) / 2;
}

export function buildWindscreenDeck(solids) {
  const edge = F18.opening.half;
  for (const side of [-1, 1]) {
    const rows = CANOPY.windscreen.map(([z, half, sill]) =>
      [[side * edge, Math.min(sill, edgeHeight(z, edge)) + 0.01, z], [side * Math.min(edge, half * 0.98), sill, z]]);
    solids.add(skin(rows), PAINT.top);
  }
}
