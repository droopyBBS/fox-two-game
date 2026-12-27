// The Hornet's fuselage: radome and nose, the open top for the canopy, the back, the panel seams
// and the tail hook. The intakes and engine bays are exterior-intake.js, the extensions beside the
// cockpit exterior-lex.js.
import * as THREE from 'three';
import { block } from '../cockpit/parts.js';
import { F18 } from './exterior-numbers.js';
import { PAINT, ring, rod } from './shapes.js';
import { BODY, loft, tone, seam, bodyPoint } from './loft.js';
import { buildWindscreenDeck } from './windscreen-deck.js';
import { buildSpine } from './spine.js';

const SIDES = 40;

export function buildBody(solids) {
  fuselage(solids);
  buildSpine(solids);
  buildWindscreenDeck(solids);
  seams(solids);
  hook(solids);
}

function fuselage(solids) {
  const { front, back } = F18.opening;
  const rows = BODY.map(([z, half, top, bottom, n]) => {
    const open = z >= front - 1e-6 && z <= back + 1e-6;
    return ring(0, half, top, bottom, n, open ? F18.opening.half : 0, SIDES).map(([x, y]) => [x, y, z]);
  });
  loft(solids, rows, (r, c) => {
    const z = BODY[r][0], u = (c + 0.5) / SIDES; // 0 top right, 0.5 underneath
    const panel = [Math.floor(z / 0.9), Math.floor(u * 10)];
    if (z < F18.radomeEnd - 0.01) return PAINT.radome;
    // The dark anti-glare strip on the nose, ahead of the windscreen.
    if (z < -1.96 && z > -3.3 && (u < 0.05 || u > 0.95)) return PAINT.walk;
    const up = Math.cos(u * Math.PI * 2);
    return tone(up > 0.62 ? PAINT.top : up < -0.62 ? PAINT.belly : PAINT.side, ...panel);
  });
}

// Panel joints: rings round the fuselage and a few lines along it.
function seams(solids) {
  const ringSeam = (z, from, to) => seam(solids, (t) => bodyPoint(z, from + (to - from) * t, 0.003), [0, 0, 0.012], PAINT.line, 24);
  ringSeam(F18.radomeEnd, 0, Math.PI * 2);
  ringSeam(-2.45, 0.9, Math.PI * 2 - 0.9);
  for (const z of [-0.9, 0.8]) ringSeam(z, 1.9, Math.PI * 2 - 1.9);
  for (const z of [3.6, 6.4]) ringSeam(z, 2.5, Math.PI * 2 - 2.5);
  for (const a of [1.55, 2.45]) {
    for (const s of [-1, 1]) {
      seam(solids, (t) => bodyPoint(-3.7 + 5.6 * t, s * a, 0.003), [0, 0.009, 0], PAINT.line, 30);
    }
  }
}

// The tail hook: an arm under the rear that reaches back, with a dark tip and the fairing it sits in.
function hook(solids) {
  const h = F18.hook;
  rod(solids, [0, h.y0, h.z0 + 0.2], [0, h.y1, h.z1 - 0.18], 0.045, PAINT.metal);
  solids.add(block(0.07, 0.08, 0.28), PAINT.dark, [0, h.y1 - 0.015, h.z1 - 0.08], [0.1, 0, 0]);
  const fairing = new THREE.CapsuleGeometry(0.13, 1.1, 3, 10);
  solids.add(fairing, PAINT.belly, [0, h.y0 + 0.05, h.z0 + 0.1], [Math.PI / 2 + 0.03, 0, 0]);
}
