// The A-10C's left console, front to back. Inboard: fuel system, throttle quadrant, LASTE, VHF AM,
// UHF, VHF FM, secure voice. Outboard: auxiliary lighting, SAS, emergency flight control, IFF,
// intercom. c paints in (x, z), forward at the top; p stands hardware on it (console-parts.js).
// Labels round a working switch or light are placed from its own spot in config/a10-layout.js.
import { LEFT, WIDTH, KNOB, BLACK, YELLOW, RED, WHITE } from './console-parts.js';
import { rounded, block } from '../cockpit/parts.js';

const IN = LEFT.in, OUT = LEFT.out;

function fuel(c, p, at) {
  p.panel('in', IN, -0.66, -0.48, 'FUEL SYSTEM');
  c.text('EXT TANKS', -0.322, -0.6385, 0.0052);
  c.text('WINGS   FUS', -0.322, -0.608, 0.0044);
  p.toggle(-0.336, -0.624); p.toggle(-0.308, -0.624);
  c.text('LINE CHECK', -0.273, -0.608, 0.0044);
  p.button(-0.273, -0.624, 0.0045);
  c.text('TK GATE', -0.338, -0.595, 0.0048);
  c.text('CROSSFEED', -0.3, -0.595, 0.0048);
  p.guarded(-0.338, -0.578); p.toggle(-0.3, -0.578);
  p.selector(-0.265, -0.578, 0.009, -0.6, WHITE);
  c.text('BOOST PUMPS', -0.322, -0.557, 0.0046);
  for (const [z, name] of [[-0.542, 'L - WING - R'], [-0.505, 'L - MAIN - R']]) {
    p.toggle(-0.336, z); p.toggle(-0.308, z);
    c.text(name, -0.322, z + 0.015, 0.0046);
    for (const x of [-0.278, -0.258]) p.button(x, z, 0.004);
  }
  c.text('FILL DISABLE', -0.268, -0.524, 0.0044);
  const [dx, , dz] = at('rcvrLt');
  c.text('OFF  RCVR LT  BRT', dx, dz - 0.015, 0.0045);
  const [lx, , lz] = at('airRefuel');
  c.text('CLOSE', lx, lz - 0.048, 0.0052);
  c.text('OPEN', lx, lz + 0.047, 0.0052);
  c.text('RCVR', lx - 0.018, lz, 0.0052);
}

function throttle(c, p, at) {
  p.panel('in', IN, -0.48, -0.195);
  c.text('THROTTLE', -0.318, -0.462, 0.0062);
  c.text('MAX', -0.262, -0.405, 0.0052);
  c.text('IDLE', -0.262, -0.262, 0.0052);
  c.text('OFF', -0.262, -0.222, 0.0052);
  c.fill(-0.262, -0.343, 0.0012, 0.13, '#e4e7e8');
  c.text('ENG FUEL FLOW', -0.233, -0.468, 0.0048);
  c.text('L  NORM  R', -0.233, -0.417, 0.0046);
  p.guarded(-0.247, -0.442, RED); p.guarded(-0.217, -0.442, RED);
  c.text('ENG OPER', -0.233, -0.404, 0.0052);
  c.text('IGN', -0.233, -0.396, 0.0044);
  c.text('MOTOR', -0.233, -0.358, 0.0044);
  p.toggle(-0.247, -0.377, 0); p.toggle(-0.217, -0.377, 0);
  const [x, , z] = at('jfs');
  c.frame(x, z, 0.052, 0.05);
  c.text('APU START', x, z - 0.033, 0.0058);
  c.text('OFF', x, z + 0.018, 0.0046);
  c.text('APU RUN', x, at('jfsRun')[2] + 0.017, 0.0046);
  c.text('LDG WARN SILENCE', -0.234, -0.2045, 0.0044);
  p.button(-0.232, -0.22, 0.0055);
  // The friction lever, and the grey surround standing round the slots.
  p.add(rounded(0.01, 0.014, 0.05, 0.004), KNOB, -0.206, 0.007, -0.355);
  for (const s of [-0.366, -0.27]) p.add(block(0.006, 0.014, 0.245), 0x5d6268, s, 0.007, -0.32);
}

function radios(c, p) {
  p.panel('in', IN, -0.195, -0.12, 'LASTE');
  for (const [x, top, low] of [[-0.335, 'EAC', 'OFF'], [-0.3, 'RDR ALTM', 'DIS'], [-0.228, 'ALT HDG', 'PATH']]) {
    c.text(top, x, -0.172, 0.0046); c.text(low, x, -0.133, 0.0044);
    p.toggle(x, -0.153);
  }
  c.text('ENGAGE', -0.265, -0.133, 0.0044);
  p.button(-0.265, -0.152, 0.006);
  for (const [front, title, freq] of [[-0.12, 'VHF AM  AN/ARC-186', '127.500'], [0.1, 'VHF FM  AN/ARC-186', '40.500']]) {
    p.panel('in', IN, front, front + 0.09, title);
    p.window(IN, front + 0.027, 0.062, 0.015, freq);
    [-0.333, -0.299, -0.259, -0.225].forEach((x, i) => p.knob(x, front + 0.047, 0.007, KNOB, i * 1.3 - 2));
    p.selector(-0.33, front + 0.07, 0.009, 0.7); p.selector(-0.228, front + 0.07, 0.009, -0.5);
    c.text('OFF TR DF', -0.3, front + 0.076, 0.0042);
    c.text('PRESET', -0.262, front + 0.076, 0.0042);
    p.toggle(-0.262, front + 0.062);
  }
  p.panel('in', IN, -0.03, 0.1, 'UHF  AN/ARC-164');
  c.fill(-0.317, 0.001, 0.058, 0.034, '#d9d7c8'); // the preset frequency card
  for (let i = 0; i < 4; i++) c.text(['1 251.0  5 305.0', '2 264.0  6 270.5', '3 243.0  7 282.0', '4 317.5  8 339.0'][i], -0.317, -0.01 + i * 0.0075, 0.0052, '#222');
  p.window(-0.245, 0.003, 0.058, 0.018, '251.000');
  [-0.333, -0.306, -0.279, -0.252, -0.225].forEach((x, i) => p.knob(x, 0.033, 0.0075, WHITE, i * 1.1 - 2.4));
  c.text('MAIN', -0.318, 0.09, 0.0048); c.text('PRESET', -0.235, 0.09, 0.0048); c.text('VOL', -0.277, 0.072, 0.0044);
  p.selector(-0.318, 0.066, 0.014, 0.5); p.selector(-0.235, 0.066, 0.014, -0.8);
  p.knob(-0.277, 0.058, 0.006);
  p.panel('in', IN, 0.19, 0.3, 'SECURE VOICE  KY-58');
  p.selector(-0.318, 0.235, 0.012, 0.3); p.selector(-0.245, 0.235, 0.012, -0.9);
  c.text('FILL', -0.318, 0.256, 0.0046); c.text('MODE', -0.245, 0.256, 0.0046);
  c.text('PLAIN  C/RAD', -0.3, 0.284, 0.0044);
  p.toggle(-0.3, 0.272); p.guarded(-0.225, 0.272, RED);
}

function outboardFront(c, p) {
  p.panel('out', OUT, -0.66, -0.48, 'AUX LTG CTRL');
  p.knob(-0.473, -0.615, 0.011, WHITE, -1.2); p.marks(-0.473, -0.615, 0.011, 'REFUEL', 'OFF', 'BRT');
  p.knob(-0.405, -0.615, 0.011, WHITE, -1.8); p.marks(-0.405, -0.615, 0.011, 'NVIS LTS', 'OFF', 'ALL');
  p.toggle(-0.475, -0.562); c.text('HDG REF', -0.475, -0.545, 0.0046);
  for (const [x, name] of [[-0.438, 'SIGNAL LTS'], [-0.395, 'FIRE DETECT']]) {
    p.button(x, -0.525, 0.006); c.text(name, x, -0.508, 0.0046); c.text('TEST', x, -0.499, 0.0046);
  }
  p.toggle(-0.475, -0.51);

  p.panel('out', OUT, -0.48, -0.335, 'SAS');
  c.text('YAW SAS  L  R', -0.466, -0.455, 0.0046); c.text('PITCH SAS  L  R', -0.4, -0.455, 0.0046);
  for (const x of [-0.481, -0.452, -0.415, -0.386]) { p.toggle(x, -0.436); c.text('OFF', x, -0.419, 0.0042); }
  p.knob(-0.468, -0.385, 0.014, WHITE); p.marks(-0.468, -0.385, 0.014, 'YAW TRIM', 'L', 'R');
  p.button(-0.405, -0.39, 0.0085, 0xd4d7d9); c.text('T/O TRIM', -0.405, -0.37, 0.0048);
  p.window(-0.405, -0.353, 0.03, 0.01, 'TRIM');
  p.toggle(-0.44, -0.36);
}

function emergency(c, p, at) {
  p.panel('out', OUT, -0.335, -0.1, 'EMER FLIGHT CONTROL');
  // Its yellow and black border, and the lines between its parts.
  for (const x of [OUT - WIDTH.out / 2 + 0.01, OUT + WIDTH.out / 2 - 0.01]) c.stripes(x, -0.212, 0.004, 0.207);
  for (const z of [-0.315, -0.243, -0.107]) c.stripes(OUT, z, WIDTH.out - 0.018, 0.004);
  const [lx, , lz] = at('flcsLights');
  c.text('FLCS PWR', lx, lz - 0.014, 0.0052);
  const [x, , z] = at('flcsTest');
  c.frame(x, z, 0.04, 0.042);
  c.text('FLCS PWR TEST', x, z + 0.027, 0.0046);
  p.guarded(-0.385, -0.28, RED); c.text('TRIM', -0.385, -0.302, 0.0044); c.text('OVRD', -0.385, -0.259, 0.0044);
  c.text('MAN REVERSION', -0.466, -0.235, 0.0044); p.guarded(-0.473, -0.217); c.text('NORM', -0.473, -0.199, 0.0044);
  c.text('FLAP EMER', -0.476, -0.173, 0.0044); p.toggle(-0.476, -0.155);
  c.text('SPD BK EMER', -0.476, -0.135, 0.0042); p.toggle(-0.476, -0.123);
  for (const [gx, name] of [[-0.437, 'AILERON'], [-0.39, 'ELEVATOR']]) {
    c.text(name, gx, -0.164, 0.0046); c.text('EMER DISENG', gx, -0.116, 0.0042);
    p.add(block(0.03, 0.012, 0.018), BLACK, gx, 0.006, -0.142);
    p.add(block(0.004, 0.012, 0.022), YELLOW, gx - 0.018, 0.009, -0.142);
    p.add(block(0.004, 0.012, 0.022), YELLOW, gx + 0.018, 0.009, -0.142);
    p.toggle(gx, -0.145);
  }
}

function iff(c, p) {
  p.panel('out', OUT, -0.1, 0.095, 'IFF');
  c.text('MASTER', -0.473, -0.033, 0.0046); p.selector(-0.473, -0.055, 0.012, -0.9);
  c.text('M-4 CODE', -0.403, -0.033, 0.0046); p.selector(-0.403, -0.055, 0.01, 0.4);
  c.text('M1    M2    M3/A    MC', -0.434, -0.021, 0.0044);
  for (let i = 0; i < 5; i++) p.toggle(-0.481 + i * 0.023, -0.005, i % 2 ? -0.4 : 0.4);
  c.text('MODE 1      MODE 3/A', -0.434, 0.016, 0.0044);
  for (let i = 0; i < 6; i++) {
    const x = -0.487 + i * 0.021 + (i > 1 ? 0.004 : 0);
    p.window(x, 0.035, 0.014, 0.016, '127000'[i]);
    p.wheel(x, 0.051);
  }
  c.text('IDENT', -0.473, 0.086, 0.0046); p.toggle(-0.473, 0.072);
  c.text('RAD TEST', -0.415, 0.086, 0.0046); p.button(-0.415, 0.071, 0.005);
}

function intercom(c, p) {
  p.panel('out', OUT, 0.095, 0.235, 'INTERCOM');
  const names = ['INT', 'FM', 'VHF', 'UHF', 'AIM', 'IFF', 'ILS', 'TCN'];
  names.forEach((name, i) => {
    const x = -0.488 + (i % 4) * 0.036, z = 0.133 + Math.floor(i / 4) * 0.032;
    c.text(name, x, z - 0.0145, 0.0046);
    p.knob(x, z, 0.0072, KNOB, i * 0.7 - 2);
  });
  p.selector(-0.47, 0.21, 0.01, 0.6); p.knob(-0.4, 0.21, 0.01, WHITE, -0.4);
  c.text('CALL', -0.436, 0.196, 0.0046); p.button(-0.436, 0.213, 0.006);
  p.panel('out', OUT, 0.235, 0.3, 'STALL WARNING');
  p.knob(-0.473, 0.275, 0.008); p.knob(-0.403, 0.275, 0.008);
  c.text('STALL   PEAK PERF', -0.438, 0.293, 0.0044);
}

// at(id): where a working switch or light is (the layout).
export function paintLeft(c, p, at) {
  fuel(c, p, at);
  throttle(c, p, at);
  radios(c, p);
  outboardFront(c, p);
  emergency(c, p, at);
  iff(c, p);
  intercom(c, p);
}
