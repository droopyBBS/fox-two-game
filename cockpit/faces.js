// Drawings for dials, screens and panels. Each returns a draw(ctx, width, height) function.
// They are still pictures for now; nothing on them moves.
import { WHITE, GREEN, text, fill, line, circle, screw } from './faces-draw.js';

export { stripes } from './faces-draw.js';
export * from './faces-front.js';

// A round dial with tick marks, numbers and a needle.
export const dial = (label, numbers, needle) => (g, w) => {
  const c = w / 2;
  circle(g, c, c, c, '#0b0c0d');
  const at = (turn, r) => [c + Math.sin(turn) * r, c - Math.cos(turn) * r];
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    line(g, ...at(a, c * 0.92), ...at(a, c * (i % 4 ? 0.83 : 0.74)), w * (i % 4 ? 0.008 : 0.018));
  }
  numbers.forEach((n, i) => text(g, n, ...at((i / numbers.length) * Math.PI * 2, c * 0.58), w * 0.11));
  text(g, label, c, c + w * 0.17, w * 0.085);
  line(g, c, c, ...at(needle * Math.PI * 2, c * 0.78), w * 0.03);
  circle(g, c, c, w * 0.06, '#999');
};

// Attitude ball: sky over ground, pitch ladder, aircraft symbol.
export const attitudeBall = () => (g, w) => {
  const c = w / 2;
  circle(g, c, c, c, '#2f6fb0');
  g.save();
  g.beginPath();
  g.arc(c, c, c, 0, Math.PI * 2);
  g.clip();
  fill(g, '#6b4a2b', 0, c, w, c);
  g.restore();
  line(g, 0, c, w, c, w * 0.012);
  for (const k of [-2, -1, 1, 2]) {
    const half = w * (k % 2 ? 0.09 : 0.17);
    line(g, c - half, c + k * w * 0.1, c + half, c + k * w * 0.1, w * 0.008);
  }
  line(g, w * 0.18, c, w * 0.4, c, w * 0.03, '#ffc400');
  line(g, w * 0.6, c, w * 0.82, c, w * 0.03, '#ffc400');
  circle(g, c, c, w * 0.025, '#ffc400');
  circle(g, c, c, c * 0.97, '#111', w * 0.05);
};

export const compass = () => (g, w) => {
  const c = w / 2;
  circle(g, c, c, c, '#0b0c0d');
  const at = (turn, r) => [c + Math.sin(turn) * r, c - Math.cos(turn) * r];
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    line(g, ...at(a, c * 0.95), ...at(a, c * (i % 2 ? 0.88 : 0.83)), w * 0.008);
  }
  ['N', '3', '6', 'E', '12', '15', 'S', '21', '24', 'W', '30', '33']
    .forEach((n, i) => text(g, n, ...at((i / 12) * Math.PI * 2, c * 0.68), w * 0.085));
  line(g, c, c - w * 0.32, c, c - w * 0.12, w * 0.025, '#ffc400');
  line(g, c, c + w * 0.12, c, c + w * 0.32, w * 0.025, '#ffc400');
  line(g, c - w * 0.1, c, c + w * 0.1, c, w * 0.02);
  line(g, c, c - w * 0.09, c, c + w * 0.11, w * 0.02);
};

// Radar warning scope.
export const scope = () => (g, w) => {
  const c = w / 2;
  circle(g, c, c, c, '#041206');
  circle(g, c, c, c * 0.62, '#1f7a33', w * 0.012);
  circle(g, c, c, c * 0.3, '#1f7a33', w * 0.012);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    line(g, c + Math.sin(a) * c * 0.8, c - Math.cos(a) * c * 0.8, c + Math.sin(a) * c * 0.95, c - Math.cos(a) * c * 0.95, w * 0.012, GREEN);
  }
  line(g, c - w * 0.04, c, c + w * 0.04, c, w * 0.015, GREEN);
  line(g, c, c - w * 0.04, c, c + w * 0.04, w * 0.015, GREEN);
};

// Screen surround: a ring of square push buttons with small labels.
export const screenBezel = () => (g, w, h) => {
  fill(g, '#2a2d31', 0, 0, w, h);
  const button = w * 0.085;
  for (let i = 0; i < 5; i++) {
    const p = w * 0.23 + i * w * 0.135;
    for (const [x, y] of [[p, w * 0.06], [p, h - w * 0.06], [w * 0.06, p], [w - w * 0.06, p]]) {
      fill(g, '#0e0f10', x - button / 2, y - button / 2, button, button);
      fill(g, '#565c63', x - button * 0.36, y - button * 0.36, button * 0.72, button * 0.62);
    }
  }
  for (const x of [w * 0.06, w * 0.94]) for (const y of [w * 0.06, h - w * 0.06]) screw(g, x, y, w * 0.025);
};

export const blankScreen = () => (g, w, h) => fill(g, '#030705', 0, 0, w, h);

export const radarScreen = () => (g, w, h) => {
  fill(g, '#030a05', 0, 0, w, h);
  for (let i = 1; i < 4; i++) {
    line(g, 0, (i * h) / 4, w * 0.04, (i * h) / 4, 3, GREEN);
    line(g, (i * w) / 4, h * 0.96, (i * w) / 4, h, 3, GREEN);
  }
  for (const x of [0.3, 0.7]) line(g, w * x, h * 0.12, w * x, h * 0.88, 2, '#1f7a33');
  line(g, w * 0.12, h * 0.5, w * 0.88, h * 0.5, 2, '#1f7a33');
  circle(g, w * 0.5, h * 0.82, w * 0.025, GREEN, 3);
  text(g, 'CRM  RWS', w * 0.5, h * 0.07, h * 0.065, GREEN);
  text(g, '40', w * 0.09, h * 0.35, h * 0.065, GREEN);
  text(g, 'SWAP', w * 0.82, h * 0.93, h * 0.06, GREEN);
};

// Keypad below the head-up display.
export const keypad = () => (g, w, h) => {
  fill(g, '#24272b', 0, 0, w, h);
  const keys = [['1', 'T-ILS'], ['2', 'ALOW'], ['3', ''], ['RCL', ''], ['4', 'STPT'], ['5', 'CRUS'], ['6', 'TIME'],
    ['ENTR', ''], ['7', 'MARK'], ['8', 'FIX'], ['9', 'A-CAL'], ['0', 'M-SEL']];
  keys.forEach(([key, sub], i) => {
    const x = w * 0.18 + (i % 4) * w * 0.17, y = h * 0.3 + Math.floor(i / 4) * h * 0.24;
    fill(g, '#0c0d0e', x, y, w * 0.13, h * 0.19);
    text(g, key, x + w * 0.065, y + h * (sub ? 0.065 : 0.095), h * (key.length > 2 ? 0.075 : 0.11));
    if (sub) text(g, sub, x + w * 0.065, y + h * 0.145, h * 0.055);
  });
  ['COM1', 'COM2', 'IFF', 'LIST', 'A-A', 'A-G'].forEach((k, i) => {
    const x = w * 0.08 + i * w * 0.145;
    fill(g, '#0c0d0e', x, h * 0.05, w * 0.12, h * 0.18);
    text(g, k, x + w * 0.06, h * 0.14, h * 0.07);
  });
  for (const x of [0.04, 0.96]) for (const y of [0.34, 0.92]) screw(g, w * x, h * y, w * 0.018);
};

// Small amber and green caption lights.
export const captions = (words, color) => (g, w, h) => {
  fill(g, '#0d0e10', 0, 0, w, h);
  const each = h / words.length;
  words.forEach((word, i) => {
    fill(g, '#1b1d20', w * 0.04, i * each + each * 0.1, w * 0.92, each * 0.8);
    text(g, word, w / 2, i * each + each / 2, Math.min(each * 0.55, w / (word.length * 0.66)), color);
  });
};
