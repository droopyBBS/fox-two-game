// The Hornet's fuselage: nose and radome, the open top for the canopy, the high rear spine,
// the two intakes under the leading-edge extensions, the engine pipes and the tail hook.
import * as THREE from 'three';
import { block } from '../cockpit/parts.js';
import { F18 } from './exterior-numbers.js';
import { PAINT, skin, ring, smoothRows, bands, rod, pipe } from './shapes.js';
import { buildWindscreenDeck } from './windscreen-deck.js';
import { buildSpine } from './spine.js';
import { foil } from '../cockpit/exterior-shapes.js';

const SIDES = 40;
const SPLIT = [[0, 0.2, PAINT.top], [0.2, 0.38, PAINT.side], [0.38, 0.62, PAINT.belly], [0.62, 0.8, PAINT.side], [0.8, 1, PAINT.top]];

export function buildBody(solids) {
  fuselage(solids);
  buildSpine(solids);
  buildWindscreenDeck(solids);
  for (const side of [-1, 1]) {
    lerx(solids, side);
    intake(solids, side);
    engine(solids, side);
  }
  hook(solids);
}

function fuselage(solids) {
  const { front, back } = F18.opening;
  const rows = smoothRows(F18.body).map(([z, half, top, bottom, n]) => {
    const open = z >= front - 1e-6 && z <= back + 1e-6;
    return ring(0, half, top, bottom, n, open ? F18.opening.half : 0, SIDES).map(([x, y]) => [x, y, z]);
  });
  const split = rows.findIndex((r) => r[0][2] > F18.radomeEnd);
  bands(solids, rows.slice(0, split), [[0, 1, PAINT.radome]]);
  bands(solids, rows.slice(split - 1), SPLIT);
}

// The flat shelf that runs from beside the windscreen out into the leading edge of the wing.
function lerx(solids, side) {
  const [a, b] = F18.lerx;
  const f = foil([
    { at: [side * a[0], a[1]], lead: a[2], trail: a[3], thick: a[4] },
    { at: [side * b[0], b[1]], lead: b[2], trail: b[3], thick: b[4] },
  ]);
  solids.add(f.side(1), PAINT.top);
  solids.add(f.side(-1), PAINT.belly);
}

// A boxy duct under the shelf. The lip leans back at the top, and a dark mouth sits just inside it.
function intake(solids, side) {
  const first = F18.intake[0][0];
  const lean = (z, y, bottom) => z + F18.lipLean * (y - bottom) * Math.max(0, 1 - (z - first) / F18.lipLength);
  const rows = smoothRows(F18.intake).map(([z, cx, half, top, bottom]) =>
    ring(cx, half, top, bottom, 4, 0, 20).map(([x, y]) => [side * x, y, lean(z, y, bottom)]));
  solids.add(skin(rows), PAINT.side);
  const mouth = rows[0].map(([x, y, z]) => {
    const [cx, cy] = [side * F18.intake[0][1], (F18.intake[0][3] + F18.intake[0][4]) / 2];
    return [cx + (x - cx) * 0.84, cy + (y - cy) * 0.84, z + 0.05];
  });
  const middle = mouth.map(([, , z]) => [side * F18.intake[0][1], (F18.intake[0][3] + F18.intake[0][4]) / 2, z + 0.5]);
  solids.add(skin([mouth, middle]), PAINT.inside);
}

// The engine pipe at the back, up to where the nozzle flaps begin, and the dark inside of it.
function engine(solids, side) {
  const at = [side * F18.engineX, F18.engineY];
  pipe(solids, F18.can, at, PAINT.side);
  solids.add(new THREE.CircleGeometry(0.46, 20), PAINT.inside, [at[0], at[1], F18.nozzle.front + 0.2]);
}

// The tail hook: an arm under the rear that reaches back and down, with a dark tip.
function hook(solids) {
  const h = F18.hook;
  rod(solids, [0, h.y0, h.z0], [0, h.y1, h.z1 - 0.18], 0.045, PAINT.dark);
  solids.add(block(0.06, 0.07, 0.3), PAINT.dark, [0, h.y1 - 0.01, h.z1 - 0.06], [0.12, 0, 0]);
  solids.add(block(0.5, 0.1, 0.9), PAINT.dark, [0, h.y0 + 0.06, h.z0 + 0.2]); // the fairing it folds into
}
