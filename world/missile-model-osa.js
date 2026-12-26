// The 9K33 Osa's missile (9M33), drawn as missile-model.js draws the others: a long pointed radome, four
// steering canards behind it and four broad swept fins at the tail (about 0.65 m across), in dull
// green-grey with its section joints. 3.16 m by 0.21 m; proportions from pictures and descriptions.
import { MISSILES } from '../config/missile.js';
import { PAINT, turned, band, ogive, fourFins } from './missile-parts.js';

export function osa() {
  const L = MISSILES.osa.length, R = MISSILES.osa.width / 2, nose = -L / 2, end = L / 2;
  return [
    ogive(nose, nose + 0.62, R * 0.8, PAINT.tip, 0.005),
    band(nose + 0.62, nose + 0.66, R * 0.82, PAINT.steel),
    turned([[nose + 0.62, R * 0.8], [nose + 0.95, R]], PAINT.warm),
    band(nose + 0.95, end - 0.12, R, PAINT.warm),
    band(nose + 1.5, nose + 1.56, R * 1.012, PAINT.dark),
    band(nose + 2.35, nose + 2.39, R * 1.012, PAINT.steel), // where the tail's sleeve turns
    turned([[end - 0.12, R], [end - 0.04, R * 0.82], [end, R * 0.7]], PAINT.nozzle),
    ...fourFins([nose + 0.66, nose + 0.92], [nose + 0.86, nose + 0.94], 0.13, 0.008, R * 0.95, PAINT.fin2),
    ...fourFins([end - 0.62, end - 0.08], [end - 0.2, end - 0.04], 0.23, 0.012, R, PAINT.fin2),
  ];
}
