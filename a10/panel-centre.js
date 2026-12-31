// The front panel's centre column: countermeasures control (CMSC), the ADI and HSI cases, the
// navigation mode buttons, and the pedestal running down between the knees with the TISL panel and
// the emergency circuit breakers. All scenery; the ML light is rwr-scope.js.
import { block, cylinder, rounded } from '../cockpit/parts.js';
import { PANEL, GAUGES, PEDESTAL } from '../config/a10-layout.js';
import { A10_RWR } from '../config/a10-rwr.js';
import { sheet } from './panel-kit.js';
import { housing, knob, toggle, key, slab, BEZEL, BLACK, BUTTON, CASE, KNOB, STRUCTURE, YELLOW } from './panel-shapes.js';

// CMSC's text windows: [x, y, width, what it says].
const WINDOWS = [[-0.04, -0.3305, 0.044, 'OFF'], [-0.04, -0.3475, 0.044, 'ACTIVE'], [0.03, -0.3305, 0.052, '----  ----']];

export function paintCentre(c) {
  c.panel(0, -0.339, 0.158, 0.036);
  c.panel(0, -0.41, 0.158, 0.104);
  c.panel(0, -0.515, 0.14, 0.106);
  c.panel(0, -0.595, 0.14, 0.05);
  for (const [x, y, w, value] of WINDOWS) {
    c.fill(x, y, w, 0.0095, '#07190d');
    c.text(value, x, y, 0.0072, '#8fe06a');
  }
  c.text('JMR', -0.04, -0.3238, 0.0036);
  c.text('MWS', -0.04, -0.3405, 0.0036);
  c.text('CHAFF      FLARE', 0.03, -0.3238, 0.0036);
  c.text('RWR', 0.03, -0.3405, 0.0036);
  c.text('ML', A10_RWR.mlAt[0], A10_RWR.mlAt[1] - 0.0085, 0.0045); // missile launch light (rwr-scope.js)
    c.text('PTR', -0.017, -0.5725, 0.0036);
  c.text('HOMING', 0.06, -0.595, 0.0032);
}

export function centreHardware(solids, decals) {
  // CMSC: selector keys, three RWR keys, two knobs.
  for (const y of [-0.3305, -0.3475]) key(solids, decals, -0.069, y, PANEL, 0.01, 0.0095, '>');
  for (const [i, label] of ['PRI', 'SEP', 'UNK'].entries()) key(solids, decals, 0.01 + i * 0.019, -0.35, PANEL, 0.012, 0.01, label, { size: 0.0042 });
  for (const x of [-0.009, 0.0]) knob(solids, x * 1.6, -0.35, 0.0045, BEZEL, PANEL, 0.01);

  housing(solids, GAUGES.adi, 0.0525, 0.009);
  housing(solids, GAUGES.hsi, 0.052, 0.009);
  knob(solids, 0.045, -0.452, 0.0075, KNOB, PANEL + 0.009, 0.014);
  for (const x of [-0.045, 0.045]) knob(solids, x, -0.555, 0.0085, BEZEL, PANEL + 0.009, 0.016);

  // Navigation mode select buttons, two rows, and the homing knobs.
  for (const [x, label] of [[-0.047, 'HARS'], [0.012, 'EGI'], [0.037, 'TISL']]) key(solids, decals, x, -0.584, PANEL, 0.022, 0.015, label, { size: 0.0055 });
  toggle(solids, -0.017, -0.585);
  for (const [i, label] of ['STRPT', 'ANCHR', 'TCN', 'ILS'].entries()) key(solids, decals, -0.04 + i * 0.026, -0.606, PANEL, 0.022, 0.015, label, { size: 0.0052 });
  for (const y of [-0.581, -0.608]) knob(solids, 0.0615, y, 0.006, BEZEL, PANEL, 0.012);

  pedestal(solids, decals);
}

// A sloping face from the foot of the panel back toward the knees: TISL above, breakers below.
function pedestal(solids, decals) {
  const { top, tilt, length, width } = PEDESTAL, sin = Math.sin(tilt), cos = Math.cos(tilt);
  const [y0, z0] = top;
  // A point on the face: x, `down` along it, `out` from it.
  const at = (x, down, out = 0) => [x, y0 - down * cos + out * sin, z0 + down * sin + out * cos];
  const lean = [-tilt, 0, 0];
  solids.add(block(width + 0.008, length, 0.05), STRUCTURE, at(0, length / 2, -0.027), lean);
  solids.add(block(width + 0.02, length * 0.9, 0.06), BEZEL, at(0, length / 2 + 0.01, -0.07), lean);

  // Face coordinates for painting: x, and y from 0 at the top edge downwards (negative).
  sheet(decals, { left: -width / 2, right: width / 2, top: 0, bottom: -length }, at(0, length / 2), lean, (c) => {
    c.panel(0, -0.047, width, 0.09);
    c.panel(0, -0.15, width - 0.012, 0.11);
    c.text('MODE  SLANT RNG   ALT  ABV TGT', 0, -0.009, 0.0042);
    c.text('TISL', -0.058, -0.047, 0.0055);
    c.fill(0.034, -0.026, 0.04, 0.012, '#050506');
    c.text('0  2  1', 0.034, -0.026, 0.008);
    c.text('FT x1000', 0.034, -0.014, 0.0036);
    c.text('CODE SELECT', 0, -0.069, 0.0045);
    for (let i = 0; i < 4; i++) { c.fill(-0.03 + i * 0.02, -0.08, 0.015, 0.012, '#050506'); c.text('1688'[i], -0.03 + i * 0.02, -0.08, 0.0085); }
    for (const [x, down, label] of BREAKER_NAMES) c.text(label, x, -down, 0.0036);
  });

  // TISL panel: mode knob, two toggles, a row of lit keys.
  knob(solids, ...at(-0.038, 0.027).slice(0, 2), 0.009, KNOB, at(-0.038, 0.027)[2], 0.016);
  for (const [x, d] of [[0, 0.027], [0.052, 0.074]]) toggle(solids, at(x, d)[0], at(x, d)[1], { z: at(x, d)[2] });
  for (const [i, label] of ['TISL AUX', 'OVER TEMP', 'DET ACD', 'TRACK'].entries()) {
    const x = -0.042 + i * 0.027;
    solids.add(block(0.02, 0.015, 0.005), 0x53585d, at(x, 0.048, 0.0025), lean);
    sheet(decals, { left: -0.0088, right: 0.0088, top: 0.0063, bottom: -0.0063 }, at(x, 0.048, 0.0052), lean, (c) => {
      c.fill(0, 0, 0.02, 0.015, '#9ea3a5');
      label.split(' ').forEach((line, n, all) => c.text(line, 0, (all.length === 2 ? 0.0027 : 0) - n * 0.0054, 0.004, '#101112'));
    });
  }
  // Emergency circuit breakers: black heads in white-collared rows.
  for (let row = 0; row < 5; row++) {
    for (let i = 0; i < 6; i++) {
      const x = -0.051 + i * 0.0204;
      solids.add(cylinder(0.0042, 0.0042, 0.0015, 8), 0x777c7e, at(x, 0.114 + row * 0.0205, 0.0008), [Math.PI / 2 - tilt, 0, 0]);
      solids.add(cylinder(0.0034, 0.0038, 0.009, 8), BLACK, at(x, 0.114 + row * 0.0205, 0.005), [Math.PI / 2 - tilt, 0, 0]);
    }
  }
  // The pedal adjust (left) and auxiliary gear extension (right) handles down its sides.
  for (const s of [-1, 1]) {
    solids.add(rounded(0.016, 0.075, 0.018, 0.005), CASE, at(s * (width / 2 + 0.012), 0.045, 0.012), lean);
    solids.add(rounded(0.019, 0.022, 0.022, 0.006), s < 0 ? BUTTON : YELLOW, at(s * (width / 2 + 0.012), 0.012, 0.016), lean);
  }
  slab(solids, [[-0.07, -0.619], [0.07, -0.619], [0.07, -0.626], [-0.07, -0.626]], PANEL, 0.012, BEZEL);
}

const BREAKER_NAMES = ['AILERON', 'ELEVATOR', 'ENG START', 'FUEL', 'EMER FLAP  GEAR'].map((label, row) => [0, 0.104 + row * 0.0205, label]);
