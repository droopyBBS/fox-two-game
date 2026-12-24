// The A-10's two side consoles. Left: fuel system, throttle panel, radios, emergency flight control.
// Right: countermeasures, caution light panel, control display unit, electrical, oxygen and lights.
// The panels are painted flat (panel-kit.js) with knobs and switches standing on them. The working
// switches are drawn by switches.js; the places here keep clear of them.
import * as THREE from 'three';
import { TOP } from '../config/a10-layout.js';
import { block, cylinder, rounded } from '../cockpit/parts.js';
import { sheet, INK, DIAL } from './panel-kit.js';

const BODY = 0x6f757a, KNOB = 0x8d9195, BAT = 0xb9bdc0, BLACK = 0x0f1011, YELLOW = 0xd8b21a, RED = 0xa8261c;
const FRONT = -0.66, BACK = 0.3;
const FLAT = [-Math.PI / 2, 0, 0];

// What each console says: c works in (x, z), forward at the top.
function paintLeft(c) {
  c.fill(-0.355, (FRONT + BACK) / 2, 0.31, BACK - FRONT, '#676d72');
  const x = -0.355;
  c.panel(x, -0.565, 0.3, 0.165, 'FUEL SYSTEM');
  for (const [dx, z, t] of [[-0.085, -0.598, 'EXT TANKS'], [0, -0.598, 'CROSS FEED'], [0.085, -0.598, 'LINE CHECK'],
    [-0.085, -0.548, 'BOOST WING  L - R'], [0.05, -0.548, 'BOOST MAIN  L - R']]) c.text(t, x + dx, z, 0.0062);
  c.text('CLOSE', -0.225, -0.592, 0.0055);
  c.text('RCVR', -0.248, -0.542, 0.006);
  c.text('OPEN', -0.225, -0.492, 0.0055);
  c.text('OFF  RCVR LT  BRT', -0.235, -0.636, 0.0045);
  // Throttle panel: the slots are under the grips, the engine switches inboard.
  c.panel(x, -0.335, 0.3, 0.27, 'THROTTLES');
  c.text('ENG FUEL FLOW', -0.245, -0.452, 0.0058);
  c.text('L   NORM   R', -0.245, -0.443, 0.0055);
  c.text('ENG OPER', -0.245, -0.404, 0.0058);
  c.text('L  IGN  R', -0.245, -0.395, 0.0055);
  c.text('MOTOR', -0.245, -0.355, 0.0055);
  c.frame(-0.245, -0.308, 0.062, 0.05);
  c.text('APU START  (JFS)', -0.245, -0.34, 0.0062);
  c.text('OFF', -0.245, -0.284, 0.0055);
  c.text('JFS RUN', -0.245, -0.236, 0.0055);
  c.text('MAX', -0.43, -0.41, 0.0065);
  c.text('IDLE', -0.43, -0.25, 0.0065);
  c.text('OFF', -0.43, -0.228, 0.0065);
  c.text('L/G WARN SILENCE', -0.36, -0.21, 0.0055);
  c.panel(x, -0.155, 0.3, 0.085);
  c.text('EMER FLT CTRL', -0.4, -0.188, 0.0058);
  c.frame(-0.245, -0.168, 0.08, 0.1);
  c.text('FLCS PWR', -0.245, -0.215, 0.006);
  c.text('FLCS PWR TEST', -0.245, -0.122, 0.0062);
  c.text('SPEED BRAKE EMER', -0.43, -0.125, 0.005);
  c.text('TRIM NORM', -0.34, -0.125, 0.005);
  for (const [z, name] of [[-0.065, 'UHF AN/ARC-164'], [0.025, 'VHF AM'], [0.11, 'VHF FM'], [0.195, 'SAS'], [0.265, 'INTERCOM']]) {
    c.panel(x, z, 0.3, name === 'SAS' || name === 'INTERCOM' ? 0.065 : 0.088, name);
    if (name.includes('HF')) { c.fill(x - 0.03, z - 0.006, 0.09, 0.02, DIAL); c.text(name.startsWith('U') ? '251.000' : '40.500', x - 0.03, z - 0.006, 0.012, '#d8e8d0'); }
  }
}

const CAUTIONS = ['ENG START CYCLE', 'L ENG HOT', 'R ENG HOT', 'WINDSHIELD HOT', 'OXY LOW', 'MASTER CAUT', 'INST INV', 'L ENG OIL PRESS',
  'R ENG OIL PRESS', 'L HYD PRESS', 'R HYD PRESS', 'L FUEL PRESS', 'R FUEL PRESS', 'L GEN', 'R GEN', 'APU GEN'];

function paintRight(c) {
  c.fill(0.355, (FRONT + BACK) / 2, 0.31, BACK - FRONT, '#676d72');
  c.panel(0.262, -0.555, 0.12, 0.155, 'CMSP');
  c.fill(0.262, -0.59, 0.095, 0.026, '#0b2412');
  c.text('CHAF FLAR  OFF', 0.262, -0.59, 0.0075, '#4bd66a');
  c.text('JTSN   ON   MODE', 0.262, -0.508, 0.0055);
  // Caution light panel: unlit cells. The SEC and ENGINE ones are live (switches.js).
  c.panel(0.262, -0.385, 0.12, 0.175);
  c.text('CAUTION PANEL', 0.262, -0.465, 0.0058);
  let n = 0;
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 3; col++) {
      const x = 0.225 + col * 0.037, z = -0.452 + row * 0.022;
      if (Math.abs(x - 0.243) < 0.03 && (Math.abs(z + 0.37) < 0.012 || Math.abs(z + 0.43) < 0.012)) continue;
      c.fill(x, z, 0.034, 0.018, '#2b2a24');
      const name = CAUTIONS[n++ % CAUTIONS.length];
      c.text(name.slice(0, 8), x, z - 0.004, 0.0045, '#8a855f');
      c.text(name.slice(8), x, z + 0.004, 0.0045, '#8a855f');
    }
  }
  c.panel(0.268, -0.195, 0.132, 0.19);
  c.text('CDU', 0.268, -0.28, 0.0062);
  c.fill(0.268, -0.232, 0.098, 0.068, '#0c2616');
  for (const [t, z] of [['STEERPOINT 1  HOME', -0.252], ['EGI  NAV RDY', -0.232], ['WP  RUNWAY 36', -0.212]]) c.text(t, 0.268, z, 0.0068, '#57e07a');
  for (let row = 0; row < 5; row++) for (let col = 0; col < 7; col++) {
    c.fill(0.22 + col * 0.016, -0.18 + row * 0.016, 0.0125, 0.0125, '#85898d');
    c.text('ABCDEFGHIJKLMNOPQRSTUVWXYZ123456789'[row * 7 + col], 0.22 + col * 0.016, -0.18 + row * 0.016, 0.007, '#111');
  }
  c.panel(0.265, -0.045, 0.125, 0.095, 'AAP');
  c.text('STEER PT      PAGE', 0.265, -0.062, 0.0055);
  c.text('CDU PWR    EGI PWR', 0.265, -0.012, 0.0055);
  c.panel(0.265, 0.06, 0.125, 0.105, 'TACAN');
  c.fill(0.265, 0.05, 0.05, 0.018, DIAL);
  c.text('075X', 0.265, 0.05, 0.012);
  c.panel(0.265, 0.21, 0.125, 0.17, 'ILS');
  // Outboard: the canopy switch, electrical power, oxygen, environment and lights.
  c.panel(0.42, -0.555, 0.17, 0.165);
  c.stripes(0.42, -0.5, 0.13, 0.016);
  c.text('CANOPY JETTISON', 0.42, -0.478, 0.0065);
  c.panel(0.42, -0.305, 0.17, 0.215);
  c.text('ELECTRICAL POWER', 0.42, -0.402, 0.0068);
  c.text('APU GEN', 0.42, -0.372, 0.006);
  c.frame(0.43, -0.29, 0.058, 0.04);
  c.text('MAIN GEN', 0.36, -0.318, 0.0058);
  c.text('EPU GEN / PMG', 0.43, -0.318, 0.0055);
  c.text('PWR  MAIN PWR', 0.36, -0.261, 0.0058);
  c.text('BATTERY (BATT)', 0.36, -0.2, 0.0058);
  c.text('OFF', 0.36, -0.212, 0.0055);
  c.text('AC GEN  L   R', 0.44, -0.245, 0.0055);
  c.panel(0.42, -0.105, 0.17, 0.17);
  c.text('OXYGEN', 0.435, -0.175, 0.0065);
  c.text('HMCS', 0.37, -0.132, 0.0065);
  c.text('OFF', 0.37, -0.068, 0.0055);
  c.panel(0.42, 0.065, 0.17, 0.155, 'ENVIRONMENT');
  c.panel(0.42, 0.22, 0.17, 0.15, 'LIGHTS');
}

export function buildA10Consoles(solids, decals) {
  for (const s of [-1, 1]) {
    solids.add(block(0.31, 0.36, BACK - FRONT), BODY, [s * 0.355, TOP - 0.181, (FRONT + BACK) / 2]);
    sheet(decals, { left: s < 0 ? -0.51 : 0.2, right: s < 0 ? -0.2 : 0.51, top: FRONT, bottom: BACK },
      [s * 0.355, TOP, (FRONT + BACK) / 2], FLAT, s < 0 ? paintLeft : paintRight, 2000);
  }
  const knob = (x, z, r = 0.009, colour = KNOB) => {
    solids.add(cylinder(r * 0.85, r, 0.013, 12), colour, [x, TOP + 0.0065, z]);
    solids.add(block(0.002, 0.001, r), 0xffffff, [x, TOP + 0.0135, z - r * 0.4]);
  };
  const toggle = (x, z, lean = 0.5) => {
    solids.add(cylinder(0.005, 0.005, 0.003, 10), BLACK, [x, TOP + 0.0015, z]);
    solids.add(cylinder(0.0022, 0.0034, 0.018, 8), BAT, [x, TOP + 0.009, z + Math.sin(lean) * 0.007], [lean, 0, 0]);
  };
  // Fuel system.
  for (const x of [-0.44, -0.4, -0.32, -0.27]) toggle(x, -0.575);
  for (const x of [-0.46, -0.43, -0.4, -0.33, -0.3, -0.27]) toggle(x, -0.522);
  knob(-0.355, -0.58, 0.016);
  // Throttle panel: fuel flow and engine operate switches, silence button, friction.
  for (const x of [-0.263, -0.227]) { toggle(x, -0.428); toggle(x, -0.378, 0); }
  solids.add(cylinder(0.007, 0.007, 0.008, 12), BLACK, [-0.36, TOP + 0.004, -0.23]);
  solids.add(rounded(0.012, 0.012, 0.07, 0.005), KNOB, [-0.215, TOP + 0.004, -0.355]);
  // Emergency flight control and radios.
  for (const x of [-0.47, -0.44, -0.4, -0.36, -0.32]) toggle(x, -0.155);
  for (const z of [-0.04, 0.05, 0.135]) for (const x of [-0.47, -0.43, -0.39, -0.35, -0.31]) knob(x, z, 0.0085);
  for (const x of [-0.46, -0.42, -0.38, -0.34]) { toggle(x, 0.2); knob(x, 0.275, 0.008); }
  // Right: CMSP knobs, caution panel, AAP, TACAN, ILS.
  for (let i = 0; i < 4; i++) knob(0.22 + i * 0.028, -0.532, 0.007, BLACK);
  knob(0.232, -0.035, 0.012); knob(0.298, -0.035, 0.012);
  knob(0.23, 0.075, 0.011); knob(0.3, 0.075, 0.011);
  knob(0.232, 0.2, 0.012); knob(0.298, 0.2, 0.012);
  // Canopy switch box up on the sill, and the striped jettison handle.
  solids.add(rounded(0.09, 0.075, 0.075, 0.008), BLACK, [0.475, TOP + 0.037, -0.43]);
  solids.add(cylinder(0.016, 0.016, 0.01, 14), 0x8b2f55, [0.37, TOP + 0.006, -0.555]);
  for (let i = 0; i < 5; i++) solids.add(block(0.02, 0.016, 0.018), i % 2 ? BLACK : YELLOW, [0.41 + i * 0.02, TOP + 0.01, -0.545]);
  // Electrical, oxygen, environment and lights.
  toggle(0.4, -0.352); toggle(0.44, -0.352);
  toggle(0.425, -0.228); toggle(0.46, -0.228);
  solids.add(cylinder(0.022, 0.022, 0.006, 20), 0x3a4a5a, [0.45, TOP + 0.003, -0.135]);
  for (const [i, colour] of [BAT, 0xc8ccd0, BAT].entries()) solids.add(block(0.012, 0.012, 0.03), i ? colour : RED, [0.42 + i * 0.022, TOP + 0.006, -0.075]);
  for (const x of [0.37, 0.42, 0.47]) { knob(x, 0.05, 0.011); toggle(x, 0.105); knob(x, 0.2, 0.012); knob(x, 0.255, 0.012); }
  solids.add(cylinder(0.008, 0.008, 0.05, 10), YELLOW, [0.49, TOP + 0.025, 0.02]);
  solids.add(new THREE.SphereGeometry(0.016, 10, 8), YELLOW, [0.49, TOP + 0.055, 0.02]);
}
