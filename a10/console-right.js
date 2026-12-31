// The A-10C's right console, front to back. Inboard: countermeasures (CMSP), caution lights, control
// display unit, AAP, TACAN, ILS, compass, blank plates. Outboard: canopy switch and jettison,
// electrical power, helmet display, environment and oxygen, lights. As console-left.js.
import { RIGHT, KNOB, BLACK, YELLOW, RED, WHITE } from './console-parts.js';
import { block, cylinder, rounded } from '../cockpit/parts.js';

const IN = RIGHT.in, OUT = RIGHT.out;

// The caution panel: four columns of captions, front to back. The live ENGINE and SEC lamps
// (switches.js) take two of the cells, in the outer column, clear of a hand on the ejection handle.
const CAUTIONS = [
  'ENG START|CYCLE', 'L-HYD|PRESS', 'R-HYD|PRESS', 'GUN|UNSAFE',
  'ANTI|SKID', 'L-HYD|RES', 'R-HYD|RES', 'OXY|LOW',
  'ELEV|DISENG', '', 'AIL|DISENG', 'SEAT NOT|ARMED',
  'L-AIL|TAB', 'R-AIL|TAB', 'SERVICE|AIR HOT', 'PITCH|SAS',
  'L-ENG|HOT', 'R-ENG|HOT', 'WINDSHIELD|HOT', 'YAW|SAS',
  'L-ENG|OIL PRESS', 'R-ENG|OIL PRESS', 'CICU', 'GCAS',
  'L-MAIN|PUMP', 'R-MAIN|PUMP', 'HARS', 'LASTE',
  'L-WING|PUMP', 'R-WING|PUMP', 'APU|GEN', 'MAIN FUEL|LOW',
  'L-CONV', 'R-CONV', 'INST|INV', 'L-R TKS|UNEQUAL',
  'L-GEN', 'R-GEN', 'NAV', 'STALL|SYS',
  'L-FUEL|PRESS', 'R-FUEL|PRESS', 'EAC', 'IFF|MODE-4',
  'CADC', 'BLEED AIR|LEAK', 'STBY|ATT IND', 'WPN ALT',
];
const COLS = [0.229, 0.262, 0.295, 0.328];
const row = (i) => -0.522 + i * 0.0127;

function caution(c, p, at) {
  p.panel('in', IN, -0.54, -0.37);
  const live = [at('engine'), at('sec')];
  CAUTIONS.forEach((name, n) => {
    const x = COLS[n % 4], z = row(Math.floor(n / 4));
    if (live.some(([lx, , lz]) => Math.hypot(lx - x, lz - z) < 0.01)) return;
    c.fill(x, z, 0.0315, 0.0113, '#2b2a24');
    const [a, b] = name.split('|');
    c.text(a, x, b ? z - 0.0026 : z, 0.0041, '#8a855f');
    if (b) c.text(b, x, z + 0.0029, 0.0041, '#8a855f');
  });
}

function front(c, p) {
  p.panel('in', IN, -0.66, -0.54, 'CMSP');
  p.window(IN, -0.627, 0.122, 0.022, 'CHAF FLAR  OFF', '#4bd66a');
  for (let i = 0; i < 4; i++) {
    const x = 0.229 + i * 0.033;
    p.button(x, -0.603, 0.0045);
    p.knob(x, -0.576, 0.0065, BLACK, i - 1.5);
    c.text(['MWS', 'JMR', 'RWR', 'DISP'][i], x, -0.561, 0.0046);
  }
  c.text('OFF  STBY  ON       JTSN', IN, -0.549, 0.0042);
  p.guarded(0.345, -0.552, YELLOW);
}

function cdu(c, p) {
  p.panel('in', IN, -0.37, -0.18);
  p.window(IN, -0.325, 0.11, 0.07, '', '#57e07a');
  ['STEERPOINT 1', 'EGI  NAV RDY', 'WP  RUNWAY 36', 'HHOLD  ---'].forEach((t, i) => c.text(t, IN, -0.349 + i * 0.016, 0.0072, '#57e07a'));
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) p.key(IN + s * 0.065, -0.349 + i * 0.016, 0.01, 0.008);
  const keys = (x, z, label, w = 0.0105) => {
    c.fill(x, z, w, 0.0105, '#83878b');
    c.text(label, x, z, label.length > 2 ? 0.0036 : 0.0064, '#101112');
  };
  ['SYS', 'NAV', 'WP', 'OSET', 'FPM', 'PREV'].forEach((t, i) => keys(0.222 + i * 0.023, -0.277, t, 0.018));
  // Figures on the left, letters on the right.
  [...'123456789.0/'].forEach((t, i) => keys(0.217 + (i % 3) * 0.0125, -0.26 + Math.floor(i / 3) * 0.0128, t));
  [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].forEach((t, i) => keys(0.262 + (i % 7) * 0.0128, -0.26 + Math.floor(i / 7) * 0.0128, t));
  ['MK', 'ALTN', 'FA', 'BCK', 'SPC', 'CLR'].forEach((t, i) => keys(0.222 + i * 0.023, -0.194, t, 0.018));
}

function lower(c, p) {
  p.panel('in', IN, -0.18, -0.09);
  c.text('AAP', IN, -0.098, 0.0056);
  p.selector(0.232, -0.14, 0.012, -0.7); p.marks(0.232, -0.14, 0.012, 'STEER PT');
  p.selector(0.33, -0.14, 0.012, 0.9); p.marks(0.33, -0.14, 0.012, 'PAGE');
  c.text('CDU    EGI', IN, -0.173, 0.0046);
  p.toggle(0.267, -0.157); p.toggle(0.294, -0.157);
  p.toggle(IN, -0.122, 0); c.text('STEER', IN, -0.108, 0.0044);

  p.panel('in', IN, -0.09, 0.012, 'TACAN');
  p.window(0.259, -0.058, 0.05, 0.018, '075X');
  p.knob(0.327, -0.062, 0.007); c.text('VOL', 0.327, -0.047, 0.0044);
  p.selector(0.229, -0.03, 0.01, 1.5); p.selector(0.29, -0.028, 0.01, 0.2);
  p.selector(0.33, -0.018, 0.012, -0.8, BLACK);
  c.text('OFF REC T/R A/A', 0.262, -0.003, 0.0044);

  p.panel('in', IN, 0.012, 0.087, 'ILS');
  p.window(IN, 0.048, 0.052, 0.018, '108.95');
  p.selector(0.229, 0.05, 0.011, -0.6); p.marks(0.229, 0.05, 0.011, 'PWR');
  p.selector(0.329, 0.05, 0.011, 0.6); p.marks(0.329, 0.05, 0.011, 'VOL');

  p.panel('in', IN, 0.087, 0.19, 'HARS  COMPASS');
  c.dial(0.318, 0.14, 0.024, { ticks: [0, 330, 30], labels: [[0, 'N'], [90, 'E'], [180, 'S'], [270, 'W']], size: 0.24 });
  p.rim(0.318, 0.14, 0.024);
  p.knob(0.318, 0.14, 0.006, BLACK);
  c.text('SLAVE  DG', 0.265, 0.116, 0.0044); p.toggle(0.265, 0.132);
  p.knob(0.226, 0.14, 0.011, KNOB, 0.4); p.marks(0.226, 0.14, 0.011, 'HDG');
  p.button(0.226, 0.174, 0.005); c.text('SYNC', 0.246, 0.174, 0.0044);
  c.text('MAG VAR', 0.275, 0.155, 0.0044); p.wheel(0.275, 0.17);

  p.panel('in', IN, 0.19, 0.245);
  p.panel('in', IN, 0.245, 0.3);
}

function electrical(c, p, at) {
  p.panel('out', OUT, -0.42, -0.245, 'ELECTRICAL POWER');
  const [x, , z] = at('master');
  c.text('BATTERY', x, z + 0.02, 0.0055);
  c.text('PWR', x, z - 0.02, 0.0046);
  c.text('OFF', x - 0.022, z + 0.006, 0.0044);
  const [gx, , gz] = at('mainGen');
  c.frame(gx, gz, 0.056, 0.024);
  const [ex, , ez] = at('epu');
  c.text('APU GEN', ex, ez - 0.024, 0.0052);
  c.frame(ex, ez, 0.056, 0.038);
  c.text('AC GEN  L     R', 0.393, -0.293, 0.0046);
  p.toggle(0.377, -0.277); p.toggle(0.41, -0.277);
  c.text('PWR', 0.393, -0.262, 0.0044);
  p.toggle(0.465, -0.385); c.text('INVERTER', 0.465, -0.404, 0.0046);
  c.text('EMER FLOOD', 0.47, -0.251, 0.0044); p.toggle(0.47, -0.267);
}

function canopy(c, p, at) {
  p.panel('out', OUT, -0.66, -0.42);
  c.stripes(OUT, -0.6, 0.13, 0.064);
  c.fill(OUT, -0.6, 0.115, 0.05, '#17191b');
  c.text('CANOPY JETTISON', OUT, -0.645, 0.0062);
  // The yellow and black jettison handle in its recess.
  for (let i = 0; i < 6; i++) p.add(cylinder(0.0085, 0.0085, 0.013, 10), i % 2 ? BLACK : YELLOW, 0.402 + i * 0.013, 0.018, -0.6, [0, 0, Math.PI / 2]);
  for (const x of [0.402, 0.467]) p.add(block(0.006, 0.018, 0.006), 0x8a9096, x, 0.008, -0.6);
  c.text('PULL', OUT, -0.578, 0.0052);
  p.button(0.366, -0.563, 0.008, RED); c.text('EMER', 0.366, -0.545, 0.0044);
  // The box the canopy switch sits on (its lever is controls.js).
  const [, , z] = at('canopy');
  p.add(rounded(0.09, 0.075, 0.075, 0.008), BLACK, 0.475, 0.037, z);
  c.text('OPEN', 0.4, z - 0.016, 0.0048);
  c.text('HOLD', 0.4, z, 0.0048);
  c.text('CLOSE', 0.4, z + 0.016, 0.0048);
}

function helmet(c, p, at) {
  p.panel('out', OUT, -0.245, -0.18);
  const [x, , z] = at('hmcs');
  c.text('HMCS', x + 0.035, z - 0.004, 0.006);
  c.text('PWR', x + 0.035, z + 0.006, 0.0046);
  c.text('OFF', x - 0.022, z + 0.012, 0.0044);
  p.knob(0.478, -0.212, 0.007);
}

function environment(c, p) {
  p.panel('out', OUT, -0.18, 0.105, 'OXYGEN REGULATOR');
  c.dial(0.392, -0.14, 0.022, { ticks: [210, 510, 60], labels: [[210, '0'], [360, '250'], [510, '500']], title: 'PRESS', size: 0.24 });
  p.rim(0.392, -0.14, 0.022);
  p.window(0.444, -0.146, 0.022, 0.012, 'FLOW', '#8a9096');
  for (const [i, [colour, name]] of [[RED, 'EMER'], [WHITE, '100%'], [0x55b060, 'ON']].entries()) {
    const x = 0.43 + i * 0.027;
    p.add(block(0.009, 0.01, 0.022), colour, x, 0.006, -0.118);
    c.text(name, x, -0.1, 0.0044);
  }
  c.dial(0.392, -0.08, 0.022, { ticks: [210, 510, 30], labels: [[210, '0'], [300, '4'], [420, '8']], title: 'LOX', title2: 'LITERS', size: 0.24 });
  p.rim(0.392, -0.08, 0.022);
  c.text('DEFOG', 0.446, -0.083, 0.0046); p.toggle(0.446, -0.068);
  c.text('PITOT', 0.482, -0.083, 0.0046); p.toggle(0.482, -0.068);
  c.frame(OUT, -0.012, 0.132, 0.078, '#8a9096');
  p.selector(0.396, -0.022, 0.017, -0.9, WHITE); p.marks(0.396, -0.022, 0.017, 'CANOPY DEFOG');
  c.dial(0.464, -0.022, 0.021, { ticks: [0, 330, 30], labels: [[0, '0'], [90, '10'], [180, '20'], [270, '30']], title: 'CABIN', size: 0.24 });
  p.rim(0.464, -0.022, 0.021);
  c.text('AIR COND', OUT, 0.035, 0.0052);
  p.knob(0.385, 0.063, 0.01, KNOB, -1); p.marks(0.385, 0.063, 0.01, 'FLOW');
  p.knob(0.48, 0.063, 0.01, KNOB, 0.8); p.marks(0.48, 0.063, 0.01, 'TEMP');
  p.toggle(0.432, 0.063, 0); c.text('AUTO', 0.432, 0.047, 0.0044); c.text('MAN', 0.432, 0.082, 0.0044);
  c.text('WINDSHIELD  RAIN', OUT, 0.096, 0.0044);
}

function lights(c, p) {
  p.panel('out', OUT, 0.105, 0.3, 'LIGHTS');
  const knobs = [[0.434, 0.14, 'FORMATION'], [0.39, 0.185, 'ENG INST'], [0.476, 0.185, 'AUX INST'],
    [0.434, 0.222, 'FLT INST'], [0.392, 0.265, 'FLOOD'], [0.476, 0.265, 'CONSOLE']];
  knobs.forEach(([x, z, name], i) => {
    p.knob(x, z, 0.0105, KNOB, i * 0.9 - 2.2);
    p.marks(x, z, 0.0105, name, 'OFF', 'BRT');
  });
  for (const [x, z, name] of [[0.375, 0.14, 'POSITION'], [0.493, 0.14, 'ANTI-COL'], [0.434, 0.183, 'NOSE'],
    [0.38, 0.225, 'SIGNAL'], [0.49, 0.225, 'ACCEL']]) {
    p.toggle(x, z);
    c.text(name, x, z + 0.0135, 0.0042);
  }
}

export function paintRight(c, p, at) {
  front(c, p);
  caution(c, p, at);
  cdu(c, p);
  lower(c, p);
  canopy(c, p, at);
  electrical(c, p, at);
  helmet(c, p, at);
  environment(c, p);
  lights(c, p);
}
