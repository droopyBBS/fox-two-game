// Where the A-10's outside markings go, and where the skin under them is. No drawing here (stencils.js
// draws). Places and sizes are read off photos of the real one (151031 left side, 070211 right side)
// and ESTIMATED. Metres, in the outside's coordinates: z aft, y up BEFORE the outside is lowered.
import { A10 } from '../config/a10-model.js';
import { A10_CANOPY as C } from '../config/a10-canopy.js';

export const STANDOFF = 0.004; // how far the paint floats off the skin
export const NAMES = { pilot: 'Capt Alex Marlow', chief: 'SSgt Jordan Pike' }; // invented people

// cell: the picture on the texture (stencils.js). z, y: its middle. w, h: its size. side: -1 left,
// 1 right. A list of two sides is painted on both, reading the right way round on each.
export const MARKS = [
  { cell: 'danger', sides: [-1, 1], z: -0.11, y: -0.5, w: 0.21, h: 0.19 },
  // The rescue arrow points aft, to the handle: to the reader's right on the left side, left on the right.
  { cell: 'rescueRight', sides: [-1], z: 0.14, y: -0.394, w: 0.28, h: 0.044 },
  { cell: 'rescueLeft', sides: [1], z: 0.14, y: -0.394, w: 0.28, h: 0.044 },
  { cell: 'names', sides: [-1], z: -1.09, y: -0.75, w: 0.64, h: 0.16 },
  { cell: 'step', sides: [-1, 1], z: 0.09, y: -0.745, w: 0.17, h: 0.085 },
];

// Panel seams round the sill, the same on both sides: [z0, y0, z1, y1].
export const SEAMS = [
  [0.32, -0.37, 0.32, -0.96],                                   // down, behind the rescue arrow
  [0.32, -0.64, 1.42, -0.64],                                   // and aft from it
  [0.98, -0.37, 0.98, -0.96],
  [-0.3, -0.89, 0.98, -0.89],                                   // under the markings
  [0.47, -0.43, 0.7, -0.43], [0.7, -0.43, 0.7, -0.56],          // a small access panel
  [0.7, -0.56, 0.47, -0.56], [0.47, -0.56, 0.47, -0.43],
];
export const LINE = 0.0045; // width of a seam
// Rows of screws: from [z, y] to [z, y], this far apart.
export const SCREWS = {
  spacing: 0.085, size: 0.014,
  rows: [
    [0.35, -0.4, 0.35, -0.94], [0.95, -0.4, 0.95, -0.94], [0.38, -0.665, 0.93, -0.665],
    [-0.27, -0.865, 0.95, -0.865], [1.02, -0.665, 1.4, -0.665], [0.49, -0.447, 0.68, -0.447],
    [0.49, -0.543, 0.68, -0.543],
  ],
};

const pow = (v, n) => Math.sign(v) * Math.abs(v) ** (2 / n);

// The right half of a fuselage section, top to bottom, point for point as a10/shapes.js ring draws it.
function half([z, w, top, bottom, n]) {
  const { front, back, half: open } = A10.opening;
  const gap = z >= front && z <= back ? open : 0;
  const a0 = Math.asin(Math.min(1, (gap / w) ** (n / 2)));
  return Array.from({ length: 15 }, (_, i) => {
    const a = a0 + (Math.PI * 2 - 2 * a0) * (i / 28);
    return [pow(Math.sin(a), n) * w, (top + bottom) / 2 + pow(Math.cos(a), n) * (top - bottom) / 2];
  });
}

// How far out the hull's flat facets are at (z, y): the mesh body.js builds, not the smooth oval.
export function hullX(z, y) {
  const i = Math.max(0, A10.body.findIndex((r) => r[0] > z) - 1);
  const a = A10.body[i], b = A10.body[i + 1];
  const f = (z - a[0]) / (b[0] - a[0]);
  const to = half(b);
  const ring = half(a).map(([x, h], k) => [x + (to[k][0] - x) * f, h + (to[k][1] - h) * f]);
  let out = 0;
  for (let k = 1; k < ring.length; k++) {
    const [x0, y0] = ring[k - 1], [x1, y1] = ring[k];
    if (y <= y0 && y >= y1) out = Math.max(out, y0 === y1 ? Math.max(x0, x1) : x0 + (x1 - x0) * (y0 - y) / (y0 - y1));
  }
  return out;
}

// The skirt under the sill (a10/windscreen.js), beside the canopy opening: null where there is none.
function skirtX(z, y) {
  const K = C.skirt;
  if (z < A10.opening.front || z > K.back || y > K.top) return null;
  const i = Math.max(0, A10.body.findIndex((r) => r[0] > z) - 1);
  const [, w, top, bottom, n] = A10.body[i];
  const foot = (top + bottom) / 2 + (1 - (K.foot / w) ** n) ** (1 / n) * (top - bottom) / 2 - 0.01;
  return y < foot ? null : K.ledge + (K.foot - K.ledge) * (K.top - y) / (K.top - foot);
}

// The outermost painted surface at (z, y): how far out from the middle.
export const skinX = (z, y) => Math.max(hullX(z, y), skirtX(z, y) ?? 0);
