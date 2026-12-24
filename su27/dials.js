// The printed faces of the Su-27's round instruments, and how far a needle turns on each. Angles are
// degrees clockwise from 12 o'clock. The painting and the moving needles (instruments.js) both use
// these, so they agree. Metric, as in the real jet: km/h, metres, m/s.
import { GAUGES } from '../config/su27-layout.js';
import { INK, ORANGE, RED } from './panel-kit.js';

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
  airspeed: [[0, 0], [200, 45], [400, 110], [600, 170], [1000, 255], [1600, 340]], // km/h
  alpha: [[-5, 200], [0, 215], [30, 335], [40, 355]],                             // degrees, left half
  g: [[-3, 170], [0, 135], [3, 95], [9, 15]],                                      // right half
  radalt: [[0, 0], [100, 100], [200, 165], [500, 250], [1000, 330]],               // metres above ground
  climb: [[-100, 130], [-50, 160], [-20, 215], [0, 270], [20, 325], [50, 380], [100, 410]], // m/s
  rpm: [[0, 60], [100, 360], [110, 390]],                                          // percent
  egt: [[0, 250], [1200, 510]],                                                    // degrees C
  air: [[0, 225], [250, 495]],                                                     // kgf/cm²
};

const every = (scale, values, label = String) => values.map((v) => [sweep(scale, v), label(v)]);
const tick = (c, [x, y, r], a, colour, thick = 0.12) => {
  const { g } = c;
  g.strokeStyle = colour;
  g.lineWidth = r * thick * c.k;
  g.beginPath(); g.moveTo(...c.point(x, y, r, a, 0.7)); g.lineTo(...c.point(x, y, r, a, 0.98)); g.stroke();
};

export function paintDials(c) {
  const face = (name, spec) => c.dial(...GAUGES[name], spec);

  // Angle of attack and G: one case, two needles, red limit marks.
  face('aoaG', { labels: [...every(SCALES.alpha, [0, 10, 20, 30]), ...every(SCALES.g, [-2, 0, 2, 4, 6, 8])], size: 0.17 });
  const [ax, ay, ar] = GAUGES.aoaG;
  for (const v of [-5, 5, 10, 15, 20, 25, 30]) tick(c, GAUGES.aoaG, sweep(SCALES.alpha, v), INK, 0.03);
  for (const v of [-2, 0, 1, 2, 3, 4, 5, 6, 7, 8]) tick(c, GAUGES.aoaG, sweep(SCALES.g, v), INK, 0.03);
  tick(c, GAUGES.aoaG, sweep(SCALES.alpha, 26), ORANGE);
  tick(c, GAUGES.aoaG, sweep(SCALES.g, 9), ORANGE);
  c.text('α', ax - ar * 0.27, ay, ar * 0.32);
  c.text('nу', ax + ar * 0.27, ay, ar * 0.28);

  face('airspeed', { labels: every(SCALES.airspeed, [200, 400, 600, 800, 1000, 1200, 1600], (v) => v / 100), title2: 'км/ч ×100' });
  for (let v = 0; v <= 1600; v += 50) tick(c, GAUGES.airspeed, sweep(SCALES.airspeed, v), INK, v % 200 ? 0.02 : 0.05);

  // Altimeter: the outer ring is hundreds of metres, the inner one kilometres.
  const [hx, hy, hr] = GAUGES.altimeter;
  face('altimeter', { ticks: [0, 353, 7.2], labels: Array.from({ length: 10 }, (_, i) => [i * 36, String(i)]), title: 'ВЫСОТА' });
  c.disc(hx, hy, hr * 0.42, '#1c1f21');
  for (const km of [0, 5, 10, 15]) c.text(String(km), ...[hx + Math.sin(km * Math.PI / 10) * hr * 0.3, hy + Math.cos(km * Math.PI / 10) * hr * 0.3], hr * 0.14);
  c.text('км', hx, hy, hr * 0.14);

  face('radalt', { labels: every(SCALES.radalt, [0, 20, 40, 60, 100, 200, 400, 600, 1000]), title2: 'МЕТРЫ', size: 0.17 });
  for (const v of [0, 10, 20, 30, 40, 50, 60, 80, 100, 150, 200, 300, 400, 500, 600, 700, 800, 1000]) tick(c, GAUGES.radalt, sweep(SCALES.radalt, v), INK, 0.035);
  tick(c, GAUGES.radalt, sweep(SCALES.radalt, 50), RED);

  face('vvi', { labels: [[270, '0'], ...every(SCALES.climb, [20, 50, 100, -20, -50, -100], (v) => String(Math.abs(v)))], title: 'м/с', size: 0.18 });
  for (const v of [-100, -50, -20, -15, -10, -5, 0, 5, 10, 15, 20, 50, 100]) tick(c, GAUGES.vvi, sweep(SCALES.climb, v), INK, 0.04);
  const [vx, vy, vr] = GAUGES.vvi; // the slip ball's tube along the bottom
  c.fill(vx, vy - vr * 0.5, vr * 0.8, vr * 0.16, '#d9d6b8');
  c.fill(vx, vy - vr * 0.5, 0.0008, vr * 0.2, '#111');

  face('tach', { ticks: [60, 390, 6], labels: every(SCALES.rpm, [0, 20, 40, 60, 80, 100], (v) => v / 10), title: 'n×10%', title2: 'RPM' });
  for (const name of ['egtL', 'egtR']) {
    face(name, { ticks: [250, 510, 21.67], labels: every(SCALES.egt, [200, 400, 600, 800, 1000, 1200], (v) => v / 100), title2: '×100°C', size: 0.22,
      arcs: [[sweep(SCALES.egt, 900), sweep(SCALES.egt, 1200), RED]] });
  }
  face('air', { ticks: [225, 495, 27], labels: every(SCALES.air, [0, 50, 100, 150, 200, 250]), title2: 'кг/см²', size: 0.2 });
  face('clock', { ticks: [0, 354, 6], labels: Array.from({ length: 12 }, (_, i) => [(i + 1) * 30, String(i + 1)]), size: 0.19 });
  face('adi', {});
  face('hsi', {});
}
