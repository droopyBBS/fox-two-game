// The printed faces of the A-10's round instruments, and how far a needle turns on each. Angles are
// degrees clockwise from 12 o'clock. The painting and the moving needles (instruments.js) both use
// these, so they agree.
import { GAUGES, ENGINE } from '../config/a10-layout.js';
import { INK } from './panel-kit.js';

// Piecewise straight line through [value, angle] points, held at the ends.
export function sweep(points, value) {
  if (value <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [a, from] = points[i - 1], [b, to] = points[i];
    if (value <= b) return from + (to - from) * (value - a) / (b - a);
  }
  return points[points.length - 1][1];
}

export const SCALES = {
  airspeed: [[0, 0], [550, 330]],                       // knots
  climb: [[-6000, 90], [-4000, 135], [-2000, 180], [-1000, 225], [0, 270], [1000, 315], [2000, 360], [4000, 405], [6000, 450]],
  aoa: [[0, 270], [30, 0]],                             // degrees; turns backwards
  g: [[-4, 135], [1, 270], [10, 513]],
  temp: [[0, 190], [200, 215], [1100, 470]],
  percent: [[0, 210], [100, 480]],
  flow: [[0, 210], [5000, 465]],
  oil: [[0, 220], [100, 450]],
  egt: [[0, 215], [1000, 460]],
  fuel: [[0, 210], [1, 510]],                           // share of full
};

const every = (scale, values, label = String) => values.map((v) => [sweep(scale, v), label(v)]);
const GREEN = '#2fbf5a', RED = '#d0342c', YELLOW = '#e0b416';

// What each engine dial says: its scale, the numbers on it and the coloured arc.
const ENGINE_DIALS = {
  itt: ['temp', [200, 400, 600, 800, 1000], (v) => v / 100, 'ITT', [[275, 830, GREEN], [830, 900, RED]]],
  fan: ['percent', [0, 25, 50, 75, 100], String, 'FAN', [[20, 92, GREEN]]],
  core: ['percent', [0, 20, 40, 60, 80, 100], String, 'CORE', [[56, 102, GREEN]]],
  flow: ['flow', [0, 1000, 2000, 3000, 4000, 5000], (v) => v / 100, 'FF', [[200, 4500, GREEN]]],
  oil: ['oil', [0, 20, 40, 60, 80, 100], String, 'OIL', [[35, 40, YELLOW], [40, 95, GREEN]]],
  apuRpm: ['percent', [0, 20, 40, 60, 80, 100], String, 'APU', [[95, 100, GREEN]]],
  apuEgt: ['egt', [0, 200, 400, 600, 800, 1000], (v) => v / 100, 'EGT', [[200, 700, GREEN]]],
};

export function paintDials(c) {
  const face = (name, spec) => c.dial(...GAUGES[name], spec);
  face('airspeed', { ticks: [0, 330, 6], labels: every(SCALES.airspeed, [100, 200, 300, 400, 500], (v) => v / 100), title: '100 KTS' });
  face('climb', { ticks: [90, 450, 22.5], labels: every(SCALES.climb, [-4000, -2000, -1000, 0, 1000, 2000, 4000, 6000], (v) => String(Math.abs(v) / 1000)), title: 'CLIMB', title2: '1000 FPM' });
  face('altimeter', { ticks: [0, 353, 7.2], labels: Array.from({ length: 10 }, (_, i) => [i * 36, String(i)]), title: 'ALT' });
  face('aoa', { ticks: [0, 270, 18], labels: every(SCALES.aoa, [0, 10, 20, 30]), title2: 'AOA' });
  face('standby', {});
  face('adi', {});
  face('hsi', {});
  for (const name of ['hydLeft', 'hydRight']) face(name, { ticks: [210, 510, 60], labels: [[270, '2'], [360, '3'], [450, '4']] });
  face('fuel', { ticks: [210, 510, 30], labels: every(SCALES.fuel, [0, 0.2, 0.4, 0.6, 0.8, 1], (v) => String(Math.round(v * 5))), title: 'FUEL', title2: 'LBS x1000' });
  // Radar warning receiver (IP-1310/ALR indicator): its square faceplate and the unlit glass. The
  // live picture is rwr-scope.js.
  const [x, y, r] = GAUGES.rwr;
  c.fill(x, y, 0.074, 0.07, '#24282c');
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) if (sx !== -1 || sy !== 1) c.screw(x + sx * 0.0325, y + sy * 0.03);
  c.disc(x, y, r, '#050b07');
  c.text('ALR-69', x + 0.027, y - 0.0315, 0.0042, INK); // the top is hidden by the FIRE handle
  c.text('INT', x - 0.032, y + 0.0165, 0.0038, INK);
  ENGINE.names.forEach((row, i) => row.forEach((name, j) => {
    const [scale, values, label, title, arcs] = ENGINE_DIALS[name.replace(/[LR]$/, '')];
    c.dial(ENGINE.columns[j], ENGINE.rows[i], ENGINE.radius, {
      labels: every(SCALES[scale], values, label), title2: title, size: 0.25,
      ticks: [SCALES[scale][0][1], SCALES[scale].at(-1)[1], 27],
      arcs: arcs.map(([a, b, colour]) => [sweep(SCALES[scale], a), sweep(SCALES[scale], b), colour]),
    });
  }));
}
