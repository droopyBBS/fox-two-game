// The sill rails each side, above the quilting: the grey-black longeron the canopy closes on, with its
// seal, bolts, latch hooks, air outlets and worn paint. It boxes in the fuselage's sill tube (body.js).
import { block, cylinder } from '../cockpit/parts.js';
import { skin } from './shapes.js';
import { sillAt } from './sill-line.js';

const RAIL = 0x585e64, LIP = 0x8a9095, BLACK = 0x121315, DARK = 0x23262a, WORN = 0x8f9466, METAL = 0xaeb3b7, RED = 0xa8261c;
const TOP = -0.446, LOW = -0.525, OUTER = 0.512;
// z of each cross section, and the rail's inner x there (forward of the arch it follows the pane in).
const ALONG = [-0.76, -0.62, -0.47, 0, 0.8, 1.55];
const inner = (z) => Math.min(0.432, sillAt(z)[0] - 0.02);

export function buildA10Sills(solids) {
  for (const s of [-1, 1]) {
    // One face of the channel: from [out?, y] to [out?, y], wound to face the way it is seen.
    const face = (a, b, colour) => {
      const rows = ALONG.map((z) => [a, b].map(([out, y]) => [s * (out ? OUTER : inner(z)), y, z]));
      solids.add(skin(s < 0 ? rows : rows.reverse()), colour);
    };
    face([0, TOP], [1, TOP], RAIL);        // top
    face([0, LOW], [0, TOP], RAIL);        // inboard face
    face([1, LOW], [0, LOW], DARK);        // underneath
    const box = (w, h, d, colour, x, y, z) => solids.add(block(w, h, d), colour, [s * x, y, z]);
    box(0.008, 0.007, 1.3, BLACK, 0.458, TOP + 0.003, 0.08);          // the canopy seal
    box(0.006, 0.008, 1.3, LIP, 0.431, TOP - 0.003, 0.08);            // the worn lip
    for (let z = -0.54; z < 0.75; z += 0.085) solids.add(cylinder(0.0055, 0.0055, 0.005, 6), METAL, [s * 0.445, TOP + 0.002, z]);
    for (const z of [-0.36, 0.1, 0.56]) { // the canopy latches: a block and its hook
      box(0.03, 0.016, 0.055, DARK, 0.482, TOP + 0.006, z);
      solids.add(cylinder(0.008, 0.008, 0.034, 8), METAL, [s * 0.482, TOP + 0.017, z], [0, 0, Math.PI / 2]);
    }
    // Paint worn through to the primer, on the inboard face.
    for (const [z, d, h] of [[-0.5, 0.05, 0.01], [-0.17, 0.022, 0.016], [0.22, 0.07, 0.007], [0.4, 0.018, 0.012]]) box(0.002, h, d, WORN, 0.431, -0.49, z);
    // Two air outlets and a junction box hung under the rail.
    for (const z of [-0.47, 0.05]) {
      box(0.03, 0.032, 0.075, BLACK, 0.445, -0.545, z);
      for (let i = 0; i < 4; i++) box(0.002, 0.022, 0.006, LIP, 0.429, -0.545, z - 0.026 + i * 0.017);
    }
    box(0.028, 0.038, 0.05, DARK, 0.446, -0.548, 0.28);
    solids.add(cylinder(0.007, 0.007, 0.012, 8), s < 0 ? LIP : RED, [s * 0.428, -0.548, 0.28], [0, 0, Math.PI / 2]);
  }
}
