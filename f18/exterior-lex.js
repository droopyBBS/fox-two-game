// The Hornet's leading-edge extensions: the long curved shelves that start beside the windscreen,
// widen into the wing roots and carry on as the shelf beside the wing back to the tail. Each has a
// navigation light on its edge. The real jet's vertical fences are left off (user's choice).
import { block } from '../cockpit/parts.js';
import { F18 } from './exterior-numbers.js';
import { PAINT, skin, smoothRows } from './shapes.js';
import { loft, tone, rowAt } from './loft.js';

const LEX = smoothRows(F18.lex, 4); // [z, inner x, outer x, edge height, inner height]
const ACROSS = 10;

// The top or bottom of the shelf at depth z, u from the fuselage (0) to the edge (1).
export function lexPoint(z, u, face = 1, lift = 0) {
  const [, xi, xo, edge, inner] = rowAt(LEX, z);
  const x = xi + (xo - xi) * u;
  const y = face > 0
    ? edge + 0.012 + (inner - edge) * (1 - u) ** 2 + lift
    : edge - 0.012 - 0.13 * (1 - u) - lift;
  return [x, y, z];
}

export function buildLex(solids) {
  for (const side of [-1, 1]) {
    const flip = ([x, y, z]) => [side * x, y, z];
    const faces = [1, -1].map((face) =>
      LEX.map(([z]) => Array.from({ length: ACROSS + 1 }, (_, i) => flip(lexPoint(z, i / ACROSS, face)))));
    loft(solids, faces[0], (r, c) => tone(PAINT.top, Math.floor(LEX[r][0] / 0.8), Math.floor(c / 3) + 20));
    loft(solids, faces[1], () => PAINT.belly);
    // The sharp edge and the two ends.
    solids.add(skin(faces[0].map((row, i) => [row[ACROSS], faces[1][i][ACROSS]])), PAINT.side);
    for (const end of [0, LEX.length - 1]) solids.add(skin([faces[0][end], faces[1][end]]), PAINT.side);
    solids.add(block(0.025, 0.035, 0.16), side < 0 ? PAINT.red : PAINT.green, flip(lexPoint(1.5, 0.99)));
    // The wing-root joint and the boundary layer vents' slot.
    solids.add(skin([3.4, 3.8, 4.4, 5].map((z) => [flip(lexPoint(z, 0.55, 1, 0.004)), flip(lexPoint(z, 0.62, 1, 0.004))])), PAINT.walk);
  }
}

