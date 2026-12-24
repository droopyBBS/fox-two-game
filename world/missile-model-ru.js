// The Su-27's missiles, drawn like the others (missile-model.js): the R-73 (AA-11 Archer) with its
// small vanes and canards at the nose and the gas paddles at the nozzle, and the R-27 (AA-10 Alamo)
// with its "butterfly" control fins, wider at the tip than at the root, half way along. The R-27ET has
// a glass seeker dome and a longer, fatter motor. Proportions from pictures; paint is the usual white.
import * as THREE from 'three';
import { MISSILES } from '../config/missile.js';
import { PAINT, painted, turned, band, ogive, fin, fourFins } from './missile-parts.js';

const lug = (y, z) => painted(new THREE.BoxGeometry(0.03, 0.05, 0.12).translate(0, y, z), PAINT.steel);

export function r73() {
  const L = MISSILES.r73.length, R = MISSILES.r73.width / 2, nose = -L / 2, end = L / 2;
  return [
    ogive(nose, nose + 0.16, R * 0.86, PAINT.dark, 0.012),            // the rounded glass dome
    turned([[nose + 0.16, R * 0.86], [nose + 0.3, R]], PAINT.steel),
    band(nose + 0.3, nose + 1.1, R, PAINT.body),
    band(nose + 1.1, nose + 1.16, R * 1.012, PAINT.yellow),
    band(nose + 1.16, end - 0.22, R, PAINT.body),
    turned([[end - 0.22, R], [end - 0.12, R * 0.9], [end - 0.08, R * 0.72]], PAINT.nozzle),
    // Forward: four little vanes on the dome's neck, then the canards.
    ...fourFins([nose + 0.24, nose + 0.33], [nose + 0.29, nose + 0.33], 0.055, 0.005, R, PAINT.steel),
    ...fourFins([nose + 0.44, nose + 0.68], [nose + 0.6, nose + 0.68], 0.13, 0.008, R, PAINT.fin),
    // The wings at the tail, with their control surfaces.
    ...fourFins([end - 0.9, end - 0.25], [end - 0.45, end - 0.25], 0.19, 0.012, R, PAINT.fin),
    ...fourFins([end - 0.24, end - 0.14], [end - 0.22, end - 0.14], 0.19, 0.01, R, PAINT.fin2),
    // The four vectoring paddles round the nozzle.
    ...[0, 1, 2, 3].map((k) => painted(new THREE.BoxGeometry(0.045, 0.012, 0.11).translate(0, R * 0.82, end - 0.03).rotateZ(k * Math.PI / 2), PAINT.burnt)),
    lug(R + 0.012, nose + 1.0), lug(R + 0.012, nose + 2.1),
  ];
}

// The body the R-27s share. front: the nose pieces; fat: the motor's radius.
function r27(L, fat, front) {
  const R = MISSILES.r27r.width / 2, nose = -L / 2, end = L / 2, wings = nose + L * 0.4;
  return [
    ...front(nose, R),
    band(nose + 0.62, nose + 1.3, R, PAINT.body),
    band(nose + 1.3, nose + 1.36, R * 1.012, PAINT.yellow),
    band(nose + 1.36, nose + 2.3, R, PAINT.warm),
    turned([[nose + 2.3, R], [nose + 2.45, fat]], PAINT.body),
    band(nose + 2.45, end - 0.14, fat, PAINT.body),
    band(end - 0.7, end - 0.64, fat * 1.012, PAINT.brown),
    turned([[end - 0.14, fat], [end - 0.04, fat * 0.84], [end, fat * 0.68]], PAINT.nozzle),
    // The small fixed strakes at the front.
    ...fourFins([nose + 0.75, nose + 1.05], [nose + 0.95, nose + 1.05], 0.07, 0.008, R, PAINT.fin2, 0),
    // The butterfly fins: a narrow root, a wide tip, the leading edge swept forwards.
    ...[0, 1, 2, 3].map((k) => fin([wings + 0.08, wings + 0.34], [wings - 0.14, wings + 0.5], 0.4, 0.014, R, Math.PI / 4 + (k * Math.PI) / 2, PAINT.fin)),
    // The fixed tail wings, in line with them.
    ...fourFins([end - 0.75, end - 0.1], [end - 0.35, end - 0.12], 0.27, 0.012, fat, PAINT.fin),
    lug(R + 0.02, nose + 1.6), lug(fat + 0.02, nose + 2.9),
  ];
}

export function r27r() {
  return r27(MISSILES.r27r.length, MISSILES.r27r.width / 2, (nose, R) => [
    ogive(nose, nose + 0.58, R, PAINT.radome, 0.006), // the pointed radar nose
    band(nose + 0.58, nose + 0.62, R * 1.01, PAINT.steel),
  ]);
}

export function r27et() {
  return r27(MISSILES.r27et.length, MISSILES.r27et.width / 2, (nose, R) => [
    ogive(nose, nose + 0.14, R * 0.82, PAINT.dark, 0.02), // the glass dome
    turned([[nose + 0.14, R * 0.82], [nose + 0.45, R]], PAINT.body),
    band(nose + 0.45, nose + 0.62, R, PAINT.body),
  ]);
}
