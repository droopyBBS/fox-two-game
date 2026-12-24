// Drawings for the newer front panel with the large centre screen. Imported through faces.js.
import { WHITE, GREEN, text, fill, line, circle, screw, stripes } from './faces-draw.js';

// ---- Faces for the newer front panel with the large centre screen ----

// Big centre screen: its surround with buttons, then the moving-map picture inside it.
export const centreBezel = () => (g, w, h) => {
  fill(g, '#1c1f22', 0, 0, w, h);
  const b = w * 0.055;
  for (let i = 0; i < 5; i++) {
    for (const y of [h * 0.022, h * 0.978]) fill(g, '#4d5359', w * (0.2 + i * 0.135), y - b / 3, b * 1.3, b * 0.66);
  }
  for (let i = 0; i < 9; i++) {
    for (const x of [w * 0.038, w * 0.962]) fill(g, '#4d5359', x - b / 2, h * (0.09 + i * 0.097), b, b);
  }
};
export const mapScreen = () => (g, w, h) => {
  fill(g, '#030711', 0, 0, w, h);
  g.strokeStyle = '#c9a227';
  g.lineWidth = 4;
  g.strokeRect(3, 3, w - 6, h - 6);
  const x = w * 0.5, y = h * 0.66;
  for (const r of [0.16, 0.32, 0.48]) circle(g, x, y, w * r, '#1c3f66', 2);
  line(g, x, y, w * 0.2, h * 0.34, 3);
  line(g, w * 0.2, h * 0.34, w * 0.05, h * 0.5, 3);
  line(g, x, y, x - w * 0.1, y - h * 0.16, 3, '#35b6ff');
  g.strokeStyle = '#ff4d4d';
  g.setLineDash([10, 8]);
  g.beginPath();
  g.moveTo(w * 0.42, h * 0.2); g.lineTo(w * 0.53, h * 0.12); g.lineTo(w * 0.62, h * 0.24); g.lineTo(w * 0.5, h * 0.31);
  g.closePath();
  g.stroke();
  g.setLineDash([]);
  for (const [px, py, c] of [[0.38, 0.38, '#ffd23f'], [0.55, 0.52, '#ff4d4d'], [0.6, 0.55, '#ff4d4d'], [0.72, 0.42, '#ffd23f'], [0.3, 0.6, WHITE], [0.68, 0.62, WHITE], [0.46, 0.45, '#35b6ff']]) {
    circle(g, w * px, h * py, w * 0.024, c, 3);
  }
  circle(g, x, y, w * 0.02, '#35b6ff');
  ['DEP', 'DCPL', 'NORM', 'CNTL'].forEach((t, i) => text(g, t, w * (0.2 + i * 0.21), h * 0.045, h * 0.038));
  ['TGP', 'HSD'].forEach((t, i) => text(g, t, w * (0.55 + i * 0.22), h * 0.955, h * 0.038));
};
// Strip under the map. The temporary readout sits over its middle.
export const storesStrip = () => (g, w, h) => {
  fill(g, '#02060c', 0, 0, w, h);
  for (const x of [0.04, 0.09, 0.91, 0.96]) fill(g, GREEN, w * x - 3, h * 0.35, 6, h * 0.3);
};

// Keypad unit under the HUD: round buttons, green text window, number keys.
export const upfront = () => (g, w, h) => {
  fill(g, '#3a3f44', 0, 0, w, h);
  ['COM\n1', 'COM\n2', 'IFF', 'LIST', 'A-A', 'A-G'].forEach((t, i) => {
    const x = w * (0.13 + i * 0.148), y = h * 0.12;
    circle(g, x, y, w * 0.058, '#15171a');
    circle(g, x, y, w * 0.046, '#50565c');
    text(g, t.replace('\n', ''), x, y, h * 0.052);
  });
  fill(g, '#06200d', w * 0.14, h * 0.24, w * 0.72, h * 0.3);
  [['UHF  305.00', 'STPT  1'], ['VHF  10', '  10:45:28'], ['M1 3 C', 'T 64X']].forEach(([a, b], i) => {
    const y = h * (0.3 + i * 0.09);
    text(g, a, w * 0.32, y, h * 0.06, GREEN);
    text(g, b, w * 0.68, y, h * 0.06, GREEN);
  });
  const keys = ['1', '2', '3', 'RCL', '4', '5', '6', 'ENTR', '7', '8', '9', '0'];
  keys.forEach((k, i) => {
    const x = w * (0.2 + (i % 4) * 0.155), y = h * (0.59 + Math.floor(i / 4) * 0.135);
    fill(g, '#0f1113', x, y, w * 0.125, h * 0.11);
    text(g, k, x + w * 0.062, y + h * 0.055, h * (k.length > 2 ? 0.05 : 0.075));
  });
  for (const y of [0.64, 0.775, 0.91]) circle(g, w * 0.87, h * y, w * 0.042, '#15171a');
  for (const [t, x] of [['SEL', 0.05], ['CONT', 0.95]]) text(g, t, w * x, h * 0.46, h * 0.045);
  for (const [t, x] of [['SYM', 0.06], ['BRT', 0.94]]) text(g, t, w * x, h * 0.82, h * 0.045);
};

// Column of green digital engine gauges.
export const engineColumn = () => (g, w, h) => {
  fill(g, '#24282c', 0, 0, w, h);
  [['OIL-PSI', '55'], ['FLOW-PPH', '85'], ['RPM-%', '88'], ['TEMP-C', '830'], ['NOZ-%', '19']].forEach(([name, value], i) => {
    const top = (i * h) / 5;
    text(g, name, w / 2, top + h * 0.025, w * 0.17);
    fill(g, '#04140a', w * 0.1, top + h * 0.048, w * 0.8, h * 0.14);
    if (i > 1) circle(g, w / 2, top + h * 0.118, h * 0.055, '#1f7a33', 3);
    text(g, value, w / 2, top + h * 0.13, h * 0.055, GREEN);
  });
};

// Left of the panel: guarded switch, red button, toggles.
export const armPanel = () => (g, w, h) => {
  fill(g, '#2b2f34', 0, 0, w, h);
  const label = (t, y) => text(g, t, w / 2, h * y, h * 0.035);
  label('DRAG CHUTE', 0.04);
  label('LASER ARM', 0.3);
  label('ALT REL', 0.46);
  label('MASTER ARM', 0.62);
  label('AUTO PILOT', 0.84);
  // The other positions of the two arming switches (up is ARM).
  text(g, 'OFF', w * 0.8, h * 0.415, h * 0.026); // beside its lever, which would hide it below
  text(g, 'OFF', w * 0.78, h * 0.72, h * 0.026);
  text(g, 'SIM', w / 2, h * 0.788, h * 0.026);
  for (const y of [0.37, 0.72]) {
    circle(g, w * 0.4, h * y, w * 0.14, '#15171a');
  }
  circle(g, w * 0.6, h * 0.53, w * 0.14, '#c0291e');
  fill(g, '#111', w * 0.25, h * 0.89, w * 0.5, h * 0.07);
};

export const jettisonPanel = () => (g, w, h) => {
  fill(g, '#2b2f34', 0, 0, w, h);
  text(g, 'EMER STORES JETTISON', w * 0.5, h * 0.1, h * 0.09);
  g.save();
  g.translate(w * 0.12, h * 0.22);
  stripes()(g, w * 0.3, h * 0.45);
  g.restore();
  circle(g, w * 0.27, h * 0.445, h * 0.15, '#c7cbd0');
  circle(g, w * 0.27, h * 0.445, h * 0.08, '#777');
  for (const [x, y] of [[0.62, 0.3], [0.54, 0.55], [0.7, 0.55], [0.62, 0.55]]) circle(g, w * x, h * y, h * 0.06, GREEN);
  line(g, w * 0.62, h * 0.3, w * 0.62, h * 0.55, 3);
  line(g, w * 0.54, h * 0.55, w * 0.7, h * 0.55, 3);
  ['PITOT', 'BRAKES', 'PARK', 'ANTI-SKID'].forEach((t, i) => {
    const x = w * (0.13 + i * 0.22);
    circle(g, x, h * 0.82, h * 0.07, '#15171a');
    fill(g, '#b9bec4', x - w * 0.012, h * 0.74, w * 0.024, h * 0.09);
    text(g, t, x, h * 0.95, h * 0.075);
  });
};

export const key = (label) => (g, w, h) => {
  fill(g, '#15171a', 0, 0, w, h);
  text(g, label, w / 2, h / 2, Math.min(h * 0.62, w / (label.length * 0.66)));
};
export const engineGauge = (name, value) => (g, w, h) => {
  fill(g, '#04140a', 0, 0, w, h);
  text(g, name, w / 2, h * 0.24, h * 0.3);
  text(g, value, w / 2, h * 0.68, h * 0.5, GREEN);
};
