// Closes the cockpit off behind the seat: a wall from the floor up to the top of the fuselage, and a
// deck from the top of the wall back to the hump (spine.js). Without them you look past the seat into
// the empty inside of the jet. Shapes and sizes are estimates.
import { rounded } from '../cockpit/parts.js';
import { CANOPY, HORNET } from './cockpit-numbers.js';
import { F18 } from './exterior-numbers.js';
import { skin } from './shapes.js';
import { edgeHeight } from './windscreen-deck.js';

export const BULKHEAD = { z: 0.77, thick: 0.03 }; // just behind the seat's back plate
const FLOOR = -1.145;

// inside: the shaded cockpit shapes, in cockpit coordinates. outside: the double-sided painted
// shapes, already lowered with the canopy rails (by railDrop metres).
export function buildF18Bulkhead(inside, outside, railDrop) {
  const { z, thick } = BULKHEAD, edge = F18.opening.half;
  const top = edgeHeight(z, edge) - railDrop, face = z - thick / 2;
  inside.add(rounded(edge * 2, top - FLOOR, thick), HORNET.panel, [0, (top + FLOOR) / 2, z]);
  inside.add(rounded(edge * 2, 0.04, 0.05, 0.015), HORNET.black, [0, top - 0.02, face]); // padded lip
  for (const s of [-1, 1]) {
    inside.add(rounded(0.17, 0.3, 0.015), HORNET.grey, [s * 0.32, top - 0.22, face]);    // cover plates
    inside.add(rounded(0.03, top - FLOOR, 0.02), HORNET.face, [s * 0.215, (top + FLOOR) / 2, face]); // ribs
  }

  // The deck, and strips from the fuselage skin up to the foot of the glass.
  const ends = [z, ...CANOPY.bubble.map((r) => r[0]).filter((v) => v > z)];
  const sillAt = (at) => {
    const i = Math.max(1, CANOPY.bubble.findIndex((r) => r[0] >= at));
    const [a, b] = [CANOPY.bubble[i - 1], CANOPY.bubble[i]], f = (at - a[0]) / (b[0] - a[0]);
    return [1, 2].map((k) => a[k] + (b[k] - a[k]) * f); // [half width, sill height]
  };
  outside.add(skin(ends.map((at) => [-edge, 0, edge].map((x) => [x, edgeHeight(at, edge), at]))), HORNET.panel);
  for (const s of [-1, 1]) {
    outside.add(skin(ends.map((at) => {
      const [half, sill] = sillAt(at);
      return [[s * edge, edgeHeight(at, edge), at], [s * Math.min(edge, half * 0.98), sill, at]];
    })), HORNET.panel);
  }
}
