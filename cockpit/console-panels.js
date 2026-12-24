// Draws one console panel from config/f16-consoles.js: a raised plate with its lettering painted on,
// and the looks-only controls standing on it. `live` items get their lettering only: the moving
// switch is drawn by start-switches.js.
import { COLORS as C, rounded, block, cylinder } from './parts.js';
import { text, fill, line, circle, screw, stripes, GREEN } from './faces-draw.js';
import { dial } from './faces.js';

const DENSITY = 2600; // canvas pixels per metre
const PLATE = '#282c31', DARK = '#0c0d0e';
const TITLE = 0.0085, LABEL = 0.0056; // letter heights, metres
// How far below a control's middle its label sits, metres. A working switch's is above it: its
// lever would hide one below.
const BELOW = { toggle: 0.0095, knob: 0.0125, button: 0.0095, guard: 0.0135, wheel: 0.012, live: -0.013, window: 0.011, dial: 0 };

// Text shrunk to fit the room it has. size and room in pixels.
const fit = (g, words, x, y, size, room, color) =>
  text(g, words, x, y, Math.min(size, room / (words.length * 0.61)), color);

function face(panel) {
  return (g, w, h) => {
    fill(g, PLATE, 0, 0, w, h);
    g.strokeStyle = DARK;
    g.lineWidth = 5;
    g.strokeRect(1, 1, w - 2, h - 2);
    const s = DENSITY;
    if (panel.title) fit(g, panel.title, w / 2, TITLE * s * 0.72, TITLE * s, w - 8);
    else for (const [x, y] of [[9, 9], [w - 9, 9], [9, h - 9], [w - 9, h - 9]]) screw(g, x, y, 4);
    const lampCells = panel.items.filter((i) => i[0] === 'lamp');
    const bank = lampCells.length > 8; // the caution panel: cells fill it
    for (const [kind, u, v, label] of panel.items) {
      const x = u * w, y = v * h;
      if (kind === 'lamp') {
        const cw = bank ? w / 4 - 5 : 0.028 * s, ch = bank ? h / 8 - 4 : 0.011 * s;
        fill(g, '#17181a', x - cw / 2, y - ch / 2, cw, ch);
        if (label) fit(g, label, x, y, LABEL * s, cw - 3, '#b9a878');
      } else if (kind === 'window') {
        fill(g, '#06120a', x - 0.014 * s, y - 0.0065 * s, 0.028 * s, 0.013 * s);
        fit(g, label, x, y, LABEL * s * 1.1, 0.026 * s, GREEN);
      } else if (kind === 'text') fit(g, label, x, y, LABEL * s, w - 8);
      else if (kind === 'dial') {
        const d = Math.min(0.034 * s, w * 0.48);
        g.save();
        g.translate(x - d / 2, y - d / 2);
        dial(label, ['0', '1', '2', '3'], label === 'CLOCK' ? 0.3 : 0.62)(g, d);
        g.restore();
        circle(g, x, y, d / 2, '#9aa2aa', 4);
      } else {
        if (kind === 'guard') {
          g.save();
          g.translate(x - 0.007 * s, y - 0.01 * s);
          g.beginPath();
          g.rect(0, 0, 0.014 * s, 0.02 * s);
          g.clip(); // the stripes run past their box
          stripes()(g, 0.014 * s, 0.02 * s);
          g.restore();
        }
        if (kind !== 'handle' && kind !== 'live') circle(g, x, y, (kind === 'knob' ? 0.008 : 0.006) * s, DARK);
        if (label) {
          const room = (panel.x[1] - panel.x[0]) * s * (label.length > 4 ? 0.5 : 0.34);
          fit(g, label, x, y + BELOW[kind] * s, LABEL * s * (kind === 'live' ? 1.15 : 1), room);
        }
      }
    }
    if (bank) {
      for (let i = 1; i < 4; i++) line(g, (i * w) / 4, 0, (i * w) / 4, h, 2, DARK);
    }
  };
}

// The small raised parts. s: a panel section (panel-section.js), x right, y forward or up, z out.
const UP = [Math.PI / 2, 0, 0]; // a cylinder standing out of the face
const PARTS = {
  toggle(s, x, y) {
    s.add(cylinder(0.005, 0.0055, 0.004, 8), C.black, [x, y, 0.002], UP);
    s.add(cylinder(0.0025, 0.0032, 0.016, 6), C.metal, [x, y + 0.003, 0.01], [Math.PI / 2 - 0.4, 0, 0]);
  },
  knob(s, x, y) {
    s.add(cylinder(0.0065, 0.008, 0.012, 10), C.black, [x, y, 0.006], UP);
    s.add(block(0.0022, 0.0075, 0.002), C.bezel, [x, y + 0.0028, 0.0128]);
  },
  button(s, x, y) {
    s.add(block(0.0085, 0.0085, 0.008), C.bezel, [x, y, 0.004]);
  },
  guard(s, x, y) { // a red lift-up cover
    s.add(rounded(0.011, 0.018, 0.012, 0.003), C.red, [x, y, 0.007], [0.12, 0, 0]);
    s.add(cylinder(0.0022, 0.0022, 0.015, 6), C.metal, [x, y + 0.01, 0.003], [0, 0, Math.PI / 2]);
  },
  wheel(s, x, y) { // a thumb wheel, mostly sunk into the panel
    s.add(cylinder(0.0085, 0.0085, 0.006, 12), C.black, [x, y, 0.002], [0, 0, Math.PI / 2]);
  },
  handle(s, x, y) { // the alternate gear extension T-handle
    s.add(cylinder(0.0035, 0.0035, 0.018, 8), C.metal, [x, y, 0.009], UP);
    for (let i = -2; i <= 2; i++) s.add(block(0.007, 0.01, 0.01), i % 2 ? C.black : C.yellow, [x + i * 0.007, y, 0.021]);
  },
};

// s: a section whose middle is the middle of the panel. w, h: the panel's size on it, metres.
export function buildPanel(s, panel, w, h) {
  s.add(block(w, h, 0.006), C.panel, [0, 0, -0.0015]);
  s.decal(w - 0.002, h - 0.002, face(panel), [0, 0, 0.0018], { density: DENSITY });
  for (const [kind, u, v] of panel.items) PARTS[kind]?.(s, (u - 0.5) * w, (0.5 - v) * h, 0);
}
