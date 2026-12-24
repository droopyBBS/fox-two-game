// Where the nose meets the cockpit: the nose widens into the body shape, a dark cover closes
// the space ahead of the windscreen, and side strips reach up to the canopy rail.
// Same coordinates as the other outside parts (lowered together with the canopy rail).
import { PAINT, skin, smooth } from './exterior-shapes.js';

// The end of the round nose: [z, halfWidth, top, bottom].
export const NOSE_END = [-2.35, 0.575, -0.575, -1.4];
// How fast the nose is still growing there, per metre back: [halfWidth, top, bottom].
const NOSE_SLOPE = [0.3, 0.25, -0.1];
// The outline of the body where the cockpit starts, right half, from top to bottom.
const BACK = -1.3, CENTRE = -0.89;
const OUTLINE = [[0, -0.47], [0.3, -0.475], [0.5, -0.5], [0.56, -0.64], [0.58, -0.92], [0.62, -1.07],
  [0.56, -1.17], [0.5, -1.32], [0.3, -1.39], [0, -1.4]];

// Where a line from the middle, at this angle from straight up, meets the outline.
function outline(angle) {
  const dx = Math.sin(angle), dy = Math.cos(angle);
  for (let i = 1; i < OUTLINE.length; i++) {
    const [ax, ay] = OUTLINE[i - 1], [bx, by] = OUTLINE[i];
    const ex = bx - ax, ey = by - ay;
    const cross = dx * ey - dy * ex;
    if (Math.abs(cross) < 1e-9) continue;
    const along = (ax * ey - (ay - CENTRE) * ex) / cross, part = (ax * dy - (ay - CENTRE) * dx) / cross;
    if (along > 0 && part > -1e-6 && part < 1 + 1e-6) return [dx * along, CENTRE + dy * along];
  }
  return OUTLINE[OUTLINE.length - 1];
}

function transition(solids) {
  const [z0, half, top, bottom] = NOSE_END;
  const band = (from, to, color, side) => solids.add(skin(Array.from({ length: 14 }, (_, r) => {
    const lip = r === 13, t = lip ? 1 : r / 12, blend = t * t * (3 - 2 * t);
    // Carry the nose’s curve on into the blend, so there is no flat spot or crease where they meet.
    const carry = t * (1 - t) * (1 - t) * (BACK - z0);
    const [wide, high, low] = [half, top, bottom].map((v, k) => v + NOSE_SLOPE[k] * carry / (1 - blend || 1));
    return Array.from({ length: 13 }, (_, i) => {
      const a = from + (to - from) * (i / 12);
      const round = [Math.sin(a) * wide, (high + low) / 2 + Math.cos(a) * (high - low) / 2];
      const [x, y] = outline(a);
      const px = round[0] + (x - round[0]) * blend, py = round[1] + (y - round[1]) * blend;
      return lip ? [side * px * 0.96, CENTRE + (py - CENTRE) * 0.96, BACK + 0.09] : [side * px, py, z0 + (BACK - z0) * t];
    });
  })), color);
  for (const side of [-1, 1]) {
    band(0, 1.05, PAINT.top, side);
    band(1.05, 1.85, PAINT.side, side);
    band(1.85, Math.PI, PAINT.belly, side);
  }
}

// Dark anti-glare cover from the tip of the windscreen rail back under the glareshield.
function cover(solids) {
  // [z, halfWidth, height at the edges, height in the middle]
  const rows = smooth([[-1.27, 0.01, -0.431, -0.43], [-1.2, 0.2, -0.4, -0.36], [-1.08, 0.3, -0.375, -0.27],
    [-0.92, 0.41, -0.35, -0.165], [-0.8, 0.45, -0.345, -0.18]]);
  solids.add(skin(rows.map(([z, half, edge, high]) => Array.from({ length: 21 }, (_, i) => {
    const a = (i / 20 - 0.5) * Math.PI;
    return [Math.sin(a) * half, edge + (high - edge) * Math.cos(a), z];
  }))), PAINT.dark);
}

// Strips from the body's upper edge to the canopy rail, round the front and down both sides.
function skirts(solids) {
  // Pairs of [x, y, z]: on the body, then on the rail.
  const pairs = [
    [[0, -0.47, -1.3], [0, -0.43, -1.27]], [[0.3, -0.475, -1.3], [0.2, -0.4, -1.2]],
    [[0.5, -0.5, -1.3], [0.31, -0.375, -1.08]], [[0.5, -0.43, -1.0], [0.4, -0.35, -0.95]],
    [[0.5, -0.392, -0.6], [0.49, -0.345, -0.6]], [[0.5, -0.385, -0.2], [0.49, -0.345, -0.2]],
    [[0.5, -0.385, 0.45], [0.49, -0.345, 0.45]], [[0.5, -0.385, 0.81], [0.485, -0.352, 0.81]],
    [[0.5, -0.385, 1.2], [0.4, -0.25, 1.2]], [[0.5, -0.38, 1.75], [0.22, -0.2, 1.75]],
  ];
  for (const side of [-1, 1]) {
    const at = ([x, y, z], sink) => [side * x, y - sink, z];
    // The body end tucks a little under the body's own edge.
    solids.add(skin(pairs.map(([low, high]) => [at(low, 0.012), at(high, 0)])), PAINT.top);
    solids.add(skin(pairs.map(([low, high]) => [at(low, 0.022), at(high, 0.01)])), PAINT.dark); // seen from inside
  }
}

export function buildFront(solids) {
  transition(solids);
  cover(solids);
  skirts(solids);
}
