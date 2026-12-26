// The A-10C's front panel: the two display surrounds, the round instruments, the engine block, the
// armament and gear panels, the up-front controller and the three FIRE handles on the coaming.
// Faces are painted (panel-kit.js); bezels, rims, keys and handles stand out from them.
import { COCKPIT } from '../config/cockpit.js';
import { PANEL, MFCD, GAUGES, ENGINE, UFC } from '../config/a10-layout.js';
import * as THREE from 'three';
import { block, cylinder, rounded } from '../cockpit/parts.js';
import { sheet, INK, PLATE, DIAL } from './panel-kit.js';
import { paintDials } from './dials.js';
import { A10_RWR } from '../config/a10-rwr.js';

const BEZEL = 0x2c2f33, BUTTON = 0xa9adb0, BLACK = 0x0c0d0e, KNOB = 0x8d9195, STRUCTURE = 0x747a7e;

// The painted face of the whole panel.
function paint(c) {
  c.fill(0, -0.495, 0.73, 0.36, '#6f757a'); // grey structure between the black units
  c.panel(-0.25, -0.4, 0.17, 0.168);
  c.panel(0.25, -0.4, 0.17, 0.168);
  c.panel(-0.127, -0.392, 0.082, 0.15);
  c.panel(-0.122, -0.54, 0.09, 0.136);
  c.panel(0.126, -0.402, 0.082, 0.174);
  c.panel(0, -0.333, 0.158, 0.03);
  c.panel(0, -0.403, 0.158, 0.108);
  c.panel(0, -0.515, 0.14, 0.114);
  c.panel(0, -0.592, 0.14, 0.038);
  c.panel(0, -0.642, 0.13, 0.058);
  c.panel(0.168, -0.558, 0.196, 0.148);
  c.panel(0.322, -0.566, 0.076, 0.162);
  c.panel(-0.318, -0.582, 0.078, 0.178);
  c.panel(-0.222, -0.572, 0.108, 0.176);
  paintDials(c);

  // Countermeasures control across the top of the centre stack.
  for (const [x, label] of [[-0.047, 'JMR'], [-0.016, 'MWS'], [0.016, 'CHAFF'], [0.047, 'RWR']]) {
    c.fill(x, -0.329, 0.027, 0.009, '#0f3b22');
    c.text(label, x, -0.342, 0.0055);
  }
  c.text('ML', A10_RWR.mlAt[0], A10_RWR.mlAt[1] - 0.0085, 0.0048); // missile launch light (rwr-scope.js)
  // Navigation mode select buttons under the HSI.
  for (const [i, label] of ['HARS', 'EGI', 'TISL', 'STRPT', 'ANCHR', 'TCN', 'ILS'].entries()) {
    const x = i < 3 ? -0.03 + i * 0.03 : -0.045 + (i - 3) * 0.03, y = i < 3 ? -0.583 : -0.601;
    c.fill(x, y, 0.024, 0.013, '#2e3236');
    c.text(label, x, y, 0.0055);
  }
  // TISL code panel.
  c.text('TISL   CODE SELECT', 0, -0.622, 0.0055);
  for (let i = 0; i < 4; i++) { c.fill(-0.036 + i * 0.024, -0.638, 0.018, 0.013, '#0a0b0c'); c.text('1688'[i], -0.036 + i * 0.024, -0.638, 0.009); }
  for (let i = 0; i < 5; i++) c.disc(-0.044 + i * 0.022, -0.66, 0.006, '#55595d');

  // Armament HUD control panel.
  c.text('ARMAMENT HUD CTRL', -0.222, -0.491, 0.0055);
  for (const [x, y, label] of [[-0.245, -0.508, 'MASTER ARM'], [-0.2, -0.508, 'GUN/PAC'], [-0.245, -0.546, 'LASER'], [-0.2, -0.546, 'TGP'],
    [-0.245, -0.584, 'ALT SCE'], [-0.2, -0.584, 'HUD MODE'], [-0.255, -0.608, 'CICU'], [-0.233, -0.608, 'JTRS'], [-0.19, -0.601, 'HUD']]) {
    c.text(label, x, y, 0.0052);
  }
  // Gear and flaps.
  c.text('LANDING', -0.345, -0.502, 0.0052);
  c.text('LIGHTS', -0.345, -0.51, 0.0052);
  c.stripes(-0.288, -0.53, 0.02, 0.022);
  c.text('DOWNLOCK', -0.288, -0.514, 0.0045);
  c.text('LDG GEAR', -0.318, -0.622, 0.0058);
  c.dial(-0.335, -0.65, 0.019, { ticks: [90, 180, 30], labels: [[90, '0'], [135, '10'], [180, '20']], title: 'FLAPS', size: 0.27 });
  c.text('EMER BRAKE', -0.296, -0.66, 0.005);
  // Fuel display selector.
  c.text('HYD SYS', 0.322, -0.486, 0.0052);
  c.text('FUEL DISPLAY SEL', 0.322, -0.605, 0.0048);
  for (const [x, y, label] of [[0.297, -0.613, 'INT'], [0.303, -0.64, 'MAIN'], [0.344, -0.613, 'WING'], [0.345, -0.636, 'EXT']]) c.text(label, x, y, 0.0045);
  c.text('RADIO CALL 80618', -0.335, -0.492, 0.0048);
  c.text('MFCD PWR', 0.146, -0.4745, 0.0045); // the right display's DAY / NT / OFF knob powers both
}

// A colour display's surround: four raised sides, five buttons each, and the corner rockers.
function surround(solids, [x, y]) {
  const half = MFCD.bezel / 2, open = MFCD.screen / 2, border = half - open;
  for (const s of [-1, 1]) {
    solids.add(block(MFCD.bezel, border, 0.014), BEZEL, [x, y + s * (open + border / 2), PANEL + 0.007]);
    solids.add(block(border, MFCD.screen, 0.014), BEZEL, [x + s * (open + border / 2), y, PANEL + 0.007]);
    for (let i = -2; i <= 2; i++) {
      solids.add(block(0.0105, 0.0105, 0.006), BUTTON, [x + i * 0.022, y + s * (open + border / 2), PANEL + 0.016]);
      solids.add(block(0.0105, 0.0105, 0.006), BUTTON, [x + s * (open + border / 2), y + i * 0.022, PANEL + 0.016]);
    }
    for (const t of [-1, 1]) solids.add(rounded(0.011, 0.022, 0.006, 0.002), BUTTON, [x + s * (half - 0.009), y + t * (half - 0.022), PANEL + 0.016]);
  }
}

function hardware(solids) {
  surround(solids, MFCD.left);
  surround(solids, MFCD.right);
  // Raised rims round the instruments.
  const rim = ([x, y, r]) => {
    solids.add(new THREE.TorusGeometry(r + 0.003, 0.0032, 6, 28), BEZEL, [x, y, PANEL + 0.003]);
    for (const s of [-1, 1]) for (const t of [-1, 1]) solids.add(cylinder(0.0032, 0.0032, 0.003, 6), KNOB, [x + s * (r + 0.002), y + t * (r + 0.002), PANEL + 0.001], [Math.PI / 2, 0, 0]);
  };
  Object.entries(GAUGES).forEach(([name, at]) => name !== 'rwr' && rim(at));
  // The warning scope sits flush in its faceplate: a thin ring and the INT knob.
  const [rx, ry, rr] = GAUGES.rwr;
  solids.add(new THREE.TorusGeometry(rr + 0.001, 0.0016, 6, 40), BEZEL, [rx, ry, PANEL + 0.0022]);
  solids.add(cylinder(0.0046, 0.005, 0.008, 12), BLACK, [rx - 0.029, ry + 0.026, PANEL + 0.004], [Math.PI / 2, 0, 0]);
  for (const y of ENGINE.rows) {
    for (const x of ENGINE.columns) {
      solids.add(new THREE.TorusGeometry(ENGINE.radius + 0.0015, 0.0018, 5, 20), BEZEL, [x, y, PANEL + 0.0025]);
    }
  }
  const knob = (x, y, r = 0.008, colour = KNOB) => solids.add(cylinder(r, r * 1.1, 0.016, 14), colour, [x, y, PANEL + 0.008], [Math.PI / 2, 0, 0]);
  knob(0.044, -0.445, 0.0075);
  knob(-0.052, -0.55, 0.0085);
  knob(0.052, -0.55, 0.0085);
  knob(0.322, -0.627, 0.012);
  solids.add(block(0.005, 0.024, 0.006), 0xd8dadc, [0.322, -0.627, PANEL + 0.018], [0, 0, 0.7]);
  // Armament panel toggles (not used in the sim: the gun is always ready).
  for (const [x, y] of [[-0.245, -0.524], [-0.2, -0.524], [-0.245, -0.562], [-0.2, -0.562], [-0.245, -0.598], [-0.2, -0.598], [-0.256, -0.628], [-0.234, -0.628]]) {
    solids.add(cylinder(0.005, 0.005, 0.004, 10), BLACK, [x, y, PANEL + 0.002], [Math.PI / 2, 0, 0]);
    solids.add(cylinder(0.0022, 0.0032, 0.018, 8), BUTTON, [x, y + 0.004, PANEL + 0.01], [1.1, 0, 0]);
  }
  // The pedestal between the knees, below the panel.
  solids.add(block(0.14, 0.14, 0.05), STRUCTURE, [0, -0.745, PANEL - 0.01]);
  for (const x of [-0.063, 0.063]) solids.add(rounded(0.012, 0.09, 0.012, 0.004), BLACK, [x, -0.645, PANEL + 0.016]); // pedal adjust and aux gear handles
}

// The up-front controller's keypad, under the HUD.
function upFront(solids, decals) {
  const { x, y, z, width, height } = UFC, face = z + 0.008;
  solids.add(rounded(width + 0.012, height + 0.004, 0.02, 0.004), BEZEL, [x, y, z - 0.003]);
  const keys = [];
  for (const [i, k] of ['123', '456', '789'].entries()) [...k].forEach((n, j) => keys.push([-0.073 + j * 0.016, 0.011 - i * 0.0115, n]));
  keys.push([-0.025, 0.011, 'HK'], [-0.025, -0.0005, '0'], [-0.025, -0.012, 'SPC'], [-0.007, 0.011, 'FN'], [-0.007, -0.0005, 'LTR'],
    [-0.007, -0.012, 'CLR'], [0.01, 0.011, 'ENT'], [0.01, -0.0005, 'MK'], [0.01, -0.012, 'ALT'],
    [0.028, -0.001, 'FWD'], [0.042, -0.001, 'MID'], [0.056, -0.001, 'AFT'], [0.072, 0.004, 'DATA'], [0.086, 0.004, 'SEL'], [-0.091, 0.002, 'STR']);
  sheet(decals, { left: -width / 2, right: width / 2, top: y + height / 2, bottom: y - height / 2 }, [x, y, face + 0.0002], [0, 0, 0], (c) => {
    c.fill(0, y, width, height, PLATE);
    for (const [kx, ky, label] of keys) {
      c.fill(kx, y + ky, 0.0125, 0.0095, '#9a9ea2');
      c.text(label, kx, y + ky, label.length > 2 ? 0.0046 : 0.0065, '#101112');
    }
    c.fill(0.046, y + 0.012, 0.038, 0.011, DIAL);
    c.text('STEER', -0.083, y - 0.016, 0.0045);
    c.text('INTEN', 0.075, y - 0.016, 0.0045);
    c.text('BRT', UFC.knobX, y - 0.017, 0.0058);
  });
}

// The coaming's front: three FIRE handles, the striped end panels, and the curved side struts.
function coaming(solids, decals) {
  for (const [x, label] of [[-0.086, 'FIRE <L ENG> PULL'], [0, 'FIRE <APU> PULL'], [0.086, 'FIRE <R ENG> PULL']]) {
    solids.add(rounded(0.066, 0.017, 0.03, 0.003), BLACK, [x, -0.303, PANEL + 0.014]);
    sheet(decals, { left: -0.032, right: 0.032, top: 0.0075, bottom: -0.0075 }, [x, -0.303, PANEL + 0.0293], [0, 0, 0], (c) => {
      c.stripes(0, 0, 0.064, 0.015);
      c.fill(0, 0, 0.06, 0.009, '#15161a');
      c.text(label, 0, 0, 0.0056);
    });
  }
  for (const s of [-1, 1]) {
    solids.add(rounded(0.17, 0.042, 0.04, 0.012), 0x1a1c1e, [s * 0.232, -0.292, PANEL + 0.004]);
    sheet(decals, { left: -0.074, right: 0.074, top: 0.0165, bottom: -0.0165 }, [s * 0.232, -0.292, PANEL + 0.0244], [0, 0, 0], (c) => {
      c.fill(0, 0, 0.148, 0.033, PLATE);
      c.stripes(0, -0.0125, 0.148, 0.006);
      c.text(s < 0 ? 'EXT STORES JETT' : 'FIRE EXTING DISCH', s * -0.016, 0.003, 0.0075, INK);
    });
    // The canopy of the panel: a thick black strut curving down each side.
    const path = new THREE.CatmullRomCurve3([[0.31, -0.29, -0.705], [0.372, -0.32, -0.69], [0.392, -0.45, -0.665], [0.415, -0.62, -0.63]]
      .map(([x, y, z]) => new THREE.Vector3(s * x, y, z)));
    solids.add(new THREE.TubeGeometry(path, 16, 0.017, 8, false), 0x17181a);
  }
  solids.add(cylinder(0.011, 0.011, 0.012, 14), 0xb3261c, [-0.268, -0.29, PANEL + 0.029], [Math.PI / 2, 0, 0]); // stores jettison
  solids.add(cylinder(0.003, 0.004, 0.02, 8), BUTTON, [0.27, -0.29, PANEL + 0.031], [1.1, 0, 0]);
}

export function buildA10Panel(solids, decals) {
  const area = { left: -0.362, right: 0.362, top: -0.316, bottom: -0.674 };
  sheet(decals, area, [0, (area.top + area.bottom) / 2, PANEL], [0, 0, 0], paint);
  hardware(solids);
  upFront(solids, decals);
  coaming(solids, decals);
  // The panel the gear handle stands on.
  const at = COCKPIT.gear.plate;
  solids.add(block(0.04, 0.085, 0.006), BEZEL, [at.x, at.y, at.z - 0.004]);
}
