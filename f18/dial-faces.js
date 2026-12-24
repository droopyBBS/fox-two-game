// Round instrument faces for the Hornet: stand-by airspeed, altimeter, climb rate, attitude, the
// radar warning scope, the clock, and the small gauges on the angled panels. Printed pictures with
// the needle fixed at a sensible resting place (they are not connected to the flight).
import { WHITE, GREEN, AMBER, RED, INK } from './panel-faces.js';

const rad = (deg) => (deg * Math.PI) / 180;

// A dial with ticks and numbers on an arc. Angles are degrees clockwise from straight up.
// labels: the numbers, spread from `from` to `to`. needle: 0..1 along the arc. red: share where a red band starts.
export const dialFace = ({ title = '', labels = [], from = -135, to = 135, needle = 0, red = 0, minor = 4, bg = INK, hand = WHITE }) => (g, w, h) => {
  const cx = w / 2, cy = h / 2, r = w / 2;
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  const n = Math.max(1, labels.length - 1);
  const point = (deg, radius) => [cx + Math.sin(rad(deg)) * radius, cy - Math.cos(rad(deg)) * radius];
  g.strokeStyle = WHITE; g.fillStyle = WHITE;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i <= n * (minor + 1); i++) {
    const deg = from + ((to - from) * i) / (n * (minor + 1)), major = i % (minor + 1) === 0;
    const [x1, y1] = point(deg, r * 0.86), [x2, y2] = point(deg, r * (major ? 0.74 : 0.8));
    g.lineWidth = major ? r * 0.04 : r * 0.02;
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
  }
  g.font = `bold ${Math.round(r * 0.2)}px sans-serif`;
  labels.forEach((label, i) => { const [x, y] = point(from + ((to - from) * i) / n, r * 0.6); g.fillText(label, x, y); });
  if (red) {
    g.strokeStyle = RED; g.lineWidth = r * 0.05; g.beginPath();
    g.arc(cx, cy, r * 0.9, rad(from + (to - from) * red - 90), rad(to - 90)); g.stroke();
  }
  g.font = `bold ${Math.round(r * 0.16)}px sans-serif`;
  g.fillStyle = WHITE; g.fillText(title, cx, cy + r * 0.32);
  const [hx, hy] = point(from + (to - from) * needle, r * 0.78);
  g.strokeStyle = hand; g.lineWidth = r * 0.06; g.beginPath(); g.moveTo(cx, cy); g.lineTo(hx, hy); g.stroke();
  g.beginPath(); g.arc(cx, cy, r * 0.07, 0, Math.PI * 2); g.fillStyle = hand; g.fill();
};

// Stand-by attitude indicator: sky, ground, a pitch ladder and the fixed little aircraft.
export const attitudeFace = (roll = 0.05, pitch = 0.1) => (g, w, h) => {
  const cx = w / 2, cy = h / 2, r = w / 2;
  g.fillStyle = INK; g.fillRect(0, 0, w, h);
  g.save();
  g.beginPath(); g.arc(cx, cy, r * 0.9, 0, Math.PI * 2); g.clip();
  g.translate(cx, cy); g.rotate(roll);
  g.fillStyle = '#2a6aa8'; g.fillRect(-r, -r * 2, r * 2, r * 2 + pitch * r);
  g.fillStyle = '#7a5230'; g.fillRect(-r, pitch * r, r * 2, r * 2);
  g.strokeStyle = WHITE; g.lineWidth = r * 0.03;
  for (let i = -2; i <= 2; i++) { const y = pitch * r + i * r * 0.28, half = r * (i % 2 ? 0.14 : 0.24); g.beginPath(); g.moveTo(-half, y); g.lineTo(half, y); g.stroke(); }
  g.restore();
  g.strokeStyle = AMBER; g.lineWidth = r * 0.07;
  g.beginPath(); g.moveTo(cx - r * 0.5, cy); g.lineTo(cx - r * 0.15, cy); g.lineTo(cx - r * 0.15, cy + r * 0.1); g.moveTo(cx + r * 0.5, cy); g.lineTo(cx + r * 0.15, cy); g.lineTo(cx + r * 0.15, cy + r * 0.1); g.stroke();
  g.strokeStyle = '#b4b9bf'; g.lineWidth = r * 0.06; g.beginPath(); g.arc(cx, cy, r * 0.93, 0, Math.PI * 2); g.stroke();
};

// Radar warning receiver scope: green rings, a cross and a few lit threat marks.
export const warningScopeFace = () => (g, w, h) => {
  const cx = w / 2, cy = h / 2, r = w / 2;
  g.fillStyle = '#031208'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#1a7a3a'; g.lineWidth = r * 0.03;
  for (const f of [0.3, 0.6, 0.9]) { g.beginPath(); g.arc(cx, cy, r * f, 0, Math.PI * 2); g.stroke(); }
  g.beginPath(); g.moveTo(cx - r, cy); g.lineTo(cx + r, cy); g.moveTo(cx, cy - r); g.lineTo(cx, cy + r); g.stroke();
  g.fillStyle = GREEN; g.beginPath(); g.moveTo(cx, cy - r * 0.12); g.lineTo(cx - r * 0.08, cy + r * 0.08); g.lineTo(cx + r * 0.08, cy + r * 0.08); g.fill();
};

// Round clock with twelve marks and two hands.
export const clockFace = () => (g, w, h) => {
  const cx = w / 2, cy = h / 2, r = w / 2;
  g.fillStyle = INK; g.fillRect(0, 0, w, h);
  g.fillStyle = WHITE; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold ${Math.round(r * 0.22)}px sans-serif`;
  for (let i = 1; i <= 12; i++) g.fillText(String(i), cx + Math.sin(rad(i * 30)) * r * 0.72, cy - Math.cos(rad(i * 30)) * r * 0.72);
  g.strokeStyle = WHITE; g.lineCap = 'round';
  for (const [deg, len, wd] of [[300, 0.5, 0.08], [60, 0.7, 0.05]]) {
    g.lineWidth = r * wd; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(rad(deg)) * r * len, cy - Math.cos(rad(deg)) * r * len); g.stroke();
  }
};
