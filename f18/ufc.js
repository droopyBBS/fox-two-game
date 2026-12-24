// The up-front control (UFC), laid out like the real one: the scratchpad window and number keys in
// the middle, five round option buttons, five option windows stacked down the right, the COMM knobs
// and channel windows at the sides and the row of function keys along the bottom. The windows glow
// with the 'ufc' power. The brightness knob (top right) is live, in panel-knobs.js.
import { SCREEN, COLOR } from './panel-numbers.js';
import { at, box, knob, flick, cylinder } from './panel-kit.js';
import { sheet, T, GREEN } from './panel-faces.js';

const Z = 0.008; // the base plate is this thick: everything stands on it
const ROWS = [0.05, 0.032, 0.014, -0.004, -0.022]; // the option windows and their buttons

export function buildUfc(solids, decals) {
  const { size, x, y } = SCREEN.ufc;
  const s = at(solids, decals, x, y);
  const hex = (c) => '#' + c.toString(16).padStart(6, '0');
  const words = (text, px, py, w = 0.018, h = 0.006, size = 0.0042) =>
    s.decal(w, h, sheet(w, h, hex(COLOR.bezel), [T(text, 0, 0, size, '#e4e4de')]), [px, py, Z + 0.0006], { density: 3600 });
  const window_ = (px, py, w, h, text, size) =>
    s.decal(w, h, sheet(w, h, '#0b3a1c', [T(text, 0, 0, size, GREEN)]), [px, py, Z + 0.0006], { glow: 'ufc', density: 3200 });
  const key = (px, py, w, h, main, small = '') => {
    box(s, w, h, 0.006, COLOR.key, px, py, Z);
    s.decal(w - 0.0012, h - 0.0012, sheet(w, h, hex(COLOR.key), [
      T(main, 0, small ? -0.002 : 0, main.length > 2 ? 0.0048 : 0.0066, '#f4f4ee'), T(small, 0, 0.0039, 0.0038, '#f4f4ee'),
    ]), [px, py, Z + 0.0062], { density: 4200 });
  };

  box(s, size[0], size[1], Z, COLOR.bezel, 0, 0);
  window_(-0.021, ROWS[0], 0.06, 0.015, '305.000', 0.0095);
  ['AP', 'UHF', 'TCN', 'IFF', 'ILS'].forEach((name, i) => {
    window_(0.042, ROWS[i], 0.038, 0.0145, name, 0.0068);
    s.add(cylinder(0.0048, 0.0048, 0.006, 14), COLOR.mark, [0.0155, ROWS[i], Z + 0.003], [Math.PI / 2, 0, 0]);
    s.add(cylinder(0.0034, 0.0034, 0.008, 14), COLOR.bezel, [0.0155, ROWS[i], Z + 0.004], [Math.PI / 2, 0, 0]);
  });
  [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['CLR', '0', 'ENT']].forEach((row, r) => row.forEach((k, c) => {
    const compass = { 2: 'N', 4: 'W', 6: 'E', 8: 'S' }[k] ?? '';
    key(-0.04 + c * 0.0172, 0.03 - r * 0.0165, 0.0148, 0.014, k, compass);
  }));
  // Left side: ident button, ADF switch, COMM 1 volume and channel.
  words('I/P', -0.07, 0.059);
  s.add(cylinder(0.0045, 0.0045, 0.008, 12), COLOR.bezel, [-0.07, 0.05, Z + 0.004], [Math.PI / 2, 0, 0]);
  words('ADF', -0.07, 0.04);
  flick(s, -0.07, 0.029, Z);
  words('VOL', -0.07, 0.016);
  knob(s, -0.07, 0.006, 0.0062, 0.012, undefined, -0.6, Z);
  words('COMM 1', -0.069, -0.008, 0.022);
  window_(-0.07, -0.022, 0.013, 0.013, '1', 0.008);
  // Right side: brightness, emission control, COMM 2 volume and channel.
  words('BRT', 0.074, 0.0645);
  key(0.074, 0.029, 0.015, 0.014, 'CON', 'EM');
  words('VOL', 0.074, 0.016);
  knob(s, 0.074, 0.006, 0.0062, 0.012, undefined, 0.6, Z);
  words('COMM 2', 0.072, -0.008, 0.022);
  window_(0.074, -0.022, 0.013, 0.013, '2', 0.008);
  // Function keys, with the two channel knobs at the ends.
  ['A/P', 'IFF', 'TCN', 'ILS', 'D/L', 'BCN', 'OFF'].forEach((name, i) => key((i - 3) * 0.0177, -0.043, 0.0155, 0.012, name, name === 'OFF' ? 'ON' : ''));
  for (const side of [-1, 1]) knob(s, side * 0.076, -0.052, 0.0075, 0.02, undefined, side * 0.4, Z);
}
