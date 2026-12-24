// The F-16's stand-by flight display, fuel quantity indicator and keypad window, as drawings. The
// numbers come from sim/f16-pages.js.
import { DISPLAYS } from '../config/displays.js';
import { WHITE, GREEN, text, fill, line, circle } from './faces-draw.js';

export const STANDBY_SIZE = [256, 212];
export const FUEL_SIZE = [368, 272];
export const DED_SIZE = [512, 163];

// A scrolling tape with the present value boxed in the middle. side: -1 left, 1 right.
function tape(g, side, value, span, step) {
  const [w, h] = STANDBY_SIZE;
  const x = side < 0 ? 0 : w - 58;
  fill(g, '#14181c', x, 0, 58, h);
  g.save();
  g.beginPath();
  g.rect(x, 0, 58, h);
  g.clip();
  for (let v = Math.ceil((value - span / 2) / step) * step; v <= value + span / 2; v += step) {
    const y = h / 2 - ((v - value) / span) * h;
    line(g, side < 0 ? 58 : x, y, side < 0 ? 50 : x + 8, y, 2);
    if (v >= 0 || side > 0) text(g, String(v), x + 29, y, 15);
  }
  g.restore();
  fill(g, '#000', x + 1, h / 2 - 14, 56, 28);
  g.strokeStyle = WHITE;
  g.lineWidth = 2;
  g.strokeRect(x + 1, h / 2 - 14, 56, 28);
  text(g, String(value), x + 29, h / 2 + 1, String(value).length > 4 ? 17 : 21);
}

// v: { pitch, bank, knots, feet, heading }
export function drawStandby(g, v) {
  const [w, h] = STANDBY_SIZE;
  const span = DISPLAYS.standby.pitchSpan;
  const each = h / span; // pixels a degree of pitch
  g.save();
  g.translate(w / 2, h / 2);
  g.save();
  g.rotate((-v.bank * Math.PI) / 180);
  const horizon = v.pitch * each;
  fill(g, '#2c7fcf', -w, -2 * h, 2 * w, 2 * h + horizon);
  fill(g, '#76502e', -w, horizon, 2 * w, 2 * h);
  line(g, -w, horizon, w, horizon, 2);
  for (let p = -90; p <= 90; p += 5) {
    const y = (v.pitch - p) * each;
    if (p === 0 || Math.abs(y) > h * 0.36) continue;
    const half = p % 10 ? 10 : 22;
    line(g, -half, y, half, y, 2);
    if (!(p % 10)) for (const side of [-1, 1]) text(g, String(Math.abs(p)), side * 34, y, 13);
  }
  // The bank pointer turns with the sky.
  g.fillStyle = WHITE;
  g.beginPath();
  g.moveTo(0, -h * 0.4); g.lineTo(-7, -h * 0.4 + 11); g.lineTo(7, -h * 0.4 + 11);
  g.fill();
  g.restore();
  // The bank scale and the aircraft symbol stay put.
  for (const a of [-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60]) {
    const t = (a * Math.PI) / 180, r = h * 0.41, long = a % 30 ? 6 : 11;
    line(g, Math.sin(t) * r, -Math.cos(t) * r, Math.sin(t) * (r + long), -Math.cos(t) * (r + long), 2);
  }
  for (const side of [-1, 1]) {
    line(g, side * 46, 0, side * 16, 0, 5, '#ffc400');
    line(g, side * 16, 0, side * 16, 9, 5, '#ffc400');
  }
  fill(g, '#ffc400', -3, -3, 6, 6);
  g.restore();
  tape(g, -1, v.knots, DISPLAYS.standby.speedSpan, 20);
  tape(g, 1, v.feet, DISPLAYS.standby.altitudeSpan, 100);
  fill(g, '#000', w / 2 - 30, h - 26, 60, 26);
  text(g, String(v.heading || 360).padStart(3, '0'), w / 2, h - 12, 20);
  fill(g, '#000', w - 58, h - 18, 58, 18);
  text(g, DISPLAYS.standby.baro, w - 29, h - 9, 13, GREEN);
}

// reading: { total, aft, forward } in pounds.
export function drawFuel(g, reading) {
  const [w, h] = FUEL_SIZE;
  const { dialMost, dialStep, sweep } = DISPLAYS.fuel;
  const x = w / 2, y = h / 2, r = h * 0.47;
  fill(g, '#2b2f34', 0, 0, w, h);
  circle(g, x, y, r, '#0b0c0d');
  circle(g, x, y, r, '#6d7278', 5);
  const at = (pounds, radius) => {
    const a = ((pounds / dialMost - 0.5) * sweep * Math.PI) / 180;
    return [x + Math.sin(a) * radius, y - Math.cos(a) * radius];
  };
  for (let p = 0; p <= dialMost; p += dialStep / 2) {
    line(g, ...at(p, r * 0.96), ...at(p, r * (p % dialStep ? 0.89 : 0.83)), 3);
    if (p % dialStep === 0) text(g, String(p / 100), ...at(p, r * 0.68), 19);
  }
  text(g, 'FUEL QTY', x, y - r * 0.34, 17);
  // AL (aft and left) and FR (forward and right) lie one over the other while the tanks are level.
  for (const [name, pounds, length, width] of [['AL', reading.aft, 0.8, 11], ['FR', reading.forward, 0.56, 5]]) {
    line(g, x, y, ...at(Math.min(pounds, dialMost), r * length), width, name === 'AL' ? WHITE : '#ffc400');
  }
  text(g, 'AL  FR', x, y - r * 0.14, 17);
  circle(g, x, y, 9, '#999');
  // The totalizer: pounds, to the nearest hundred.
  fill(g, '#000', x - 46, y + r * 0.22, 92, 36);
  g.strokeStyle = '#6d7278';
  g.lineWidth = 3;
  g.strokeRect(x - 46, y + r * 0.22, 92, 36);
  text(g, String(reading.total).padStart(5, '0'), x, y + r * 0.22 + 19, 28);
  text(g, 'LBS', x, y + r * 0.22 + 50, 15);
  text(g, 'x100', x + r * 1.18, h - 16, 15);
}

export function drawDed(g, lines) {
  const [w, h] = DED_SIZE;
  fill(g, '#06200d', 0, 0, w, h);
  g.fillStyle = GREEN;
  g.font = 'bold 31px monospace';
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  const wide = g.measureText('0'.repeat(24)).width;
  g.save();
  g.translate(8, 0);
  g.scale((w - 16) / wide, 1); // 24 characters fill the window, whatever the font
  // Kept low: the round buttons above hide the top of the window from the pilot's eye.
  lines.forEach((words, i) => g.fillText(words, 0, h * (0.2 + i * 0.17)));
  g.restore();
}
