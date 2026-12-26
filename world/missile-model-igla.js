// The Igla's missile (9M39), drawn as missile-model.js draws the others: a very thin olive tube with a
// dark seeker dome carrying a short spike, two little rudders behind the nose and four small fins that
// spring out at the tail. Proportions from public descriptions.
import { MISSILES } from '../config/missile.js';
import { PAINT, turned, band, ogive, fin, fourFins } from './missile-parts.js';

const OLIVE = 0x4d5434, OLIVE_DARK = 0x3a4029;

export function igla() {
  const L = MISSILES.igla.length, R = MISSILES.igla.width / 2, nose = -L / 2, end = L / 2;
  const dome = nose + 0.09;
  return [
    turned([[nose, 0.002], [nose + 0.012, 0.006], [dome, 0.004]], PAINT.steel), // the spike
    ogive(dome, dome + 0.05, R * 0.92, PAINT.dark, 0.008),                     // the seeker dome
    turned([[dome + 0.05, R * 0.92], [dome + 0.09, R]], PAINT.steel),
    band(dome + 0.09, nose + 0.55, R, OLIVE),
    band(nose + 0.55, nose + 0.58, R * 1.02, PAINT.yellow),
    band(nose + 0.58, nose + 0.95, R, OLIVE_DARK),
    band(nose + 0.95, nose + 0.98, R * 1.02, PAINT.brown),
    band(nose + 0.98, end - 0.05, R, OLIVE),
    turned([[end - 0.05, R], [end, R * 0.7]], PAINT.nozzle),
    // Two rudders: it rolls as it flies and steers with the one pair.
    ...[1, -1].map((s) => fin([nose + 0.2, nose + 0.28], [nose + 0.245, nose + 0.28], 0.045, 0.004, R, (s * Math.PI) / 2, PAINT.fin2)),
    ...fourFins([end - 0.13, end - 0.05], [end - 0.07, end - 0.02], 0.09, 0.004, R, PAINT.fin2),
  ];
}
