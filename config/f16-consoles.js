// What is on the F-16's side consoles and the two angled "auxiliary" panels, and where. The drawing
// (cockpit/console-panels.js) and the working switches (config/switches.js) both read it.
// Panel order follows the real Block 50/52 cockpit diagrams; sizes are squeezed to fit this cockpit,
// and the small controls are approximate. Everything is looks only except items with an id ('live').
//
// A panel: title, x [left, right], z [front, back] (cockpit metres) on a console, or y [top, bottom]
// (metres from the middle of the angled panel). An item: [kind, across 0..1, down 0..1, label, id].
import { COCKPIT } from './cockpit.js';

export const CONSOLE_TOP = -0.529 - COCKPIT.seatDrop; // the face of the console panels

const p = (title, x, z, items = []) => ({ title, x, z, items });
const r = (title, x, y, items = []) => ({ title, x, y, items });
const blank = (x, z) => p('', x, z);

// Left console, front to back. Outboard is -x. The throttle stands over the outboard half from
// z -0.44 to -0.16, so the panels there keep inboard of x -0.325.
export const LEFT = [
  p('MPO', [-0.395, -0.327], [-0.498, -0.432], [['toggle', 0.5, 0.55, 'OVRD']]),
  p('UHF', [-0.322, -0.214], [-0.498, -0.416], [['window', 0.33, 0.35, '305.00'], ['knob', 0.75, 0.33, 'CHAN'],
    ['knob', 0.14, 0.7, ''], ['knob', 0.32, 0.7, ''], ['knob', 0.5, 0.7, ''], ['knob', 0.68, 0.7, 'VOL'], ['knob', 0.87, 0.7, 'FUNC']]),
  p('JET START', [-0.322, -0.255], [-0.414, -0.282], [['live', 0.7, 0.295, 'JFS', 'jfs'],
    ['guard', 0.24, 0.57, 'ENG'], ['toggle', 0.72, 0.57, 'AB']]),
  p('AUDIO 1', [-0.253, -0.214], [-0.414, -0.352], [['knob', 0.28, 0.5, ''], ['knob', 0.72, 0.5, ''], ['knob', 0.28, 0.8, ''], ['knob', 0.72, 0.8, '']]),
  p('AUDIO 2', [-0.253, -0.214], [-0.350, -0.300], [['knob', 0.2, 0.65, ''], ['knob', 0.5, 0.65, ''], ['knob', 0.8, 0.65, '']]),
  p('ECM', [-0.253, -0.214], [-0.298, -0.225], [['knob', 0.28, 0.35, ''], ['toggle', 0.72, 0.35, ''],
    ...[0, 1, 2, 3, 4, 5].map((i) => ['button', 0.2 + (i % 3) * 0.3, i < 3 ? 0.62 : 0.84, ''])]),
  p('AVTR', [-0.253, -0.214], [-0.223, -0.157], [['toggle', 0.5, 0.55, 'AUTO']]),
  p('ELEC', [-0.322, -0.255], [-0.280, -0.155], [['lamp', 0.25, 0.52, 'FLCS PMG'], ['lamp', 0.75, 0.52, 'STBY GEN'],
    ['text', 0.48, 0.66, 'MAIN PWR'], ['text', 0.17, 0.87, 'BATT'], ['live', 0.48, 0.875, '', 'master'], ['button', 0.84, 0.87, '']]),
  p('EPU', [-0.420, -0.346], [-0.153, -0.100], [['guard', 0.25, 0.62, ''], ['lamp', 0.71, 0.3, 'HYDRZN'],
    ['lamp', 0.71, 0.55, 'AIR'], ['lamp', 0.71, 0.8, 'RUN']]),
  p('AUX COMM', [-0.322, -0.256], [-0.153, -0.090], [['knob', 0.25, 0.47, 'CNI'], ['knob', 0.74, 0.47, 'IFF'],
    ['window', 0.3, 0.82, 'TCN'], ['knob', 0.78, 0.8, '']]),
  p('EXT LTG', [-0.254, -0.214], [-0.153, -0.090], [['toggle', 0.28, 0.48, ''], ['toggle', 0.72, 0.48, ''], ['knob', 0.28, 0.8, ''], ['knob', 0.72, 0.8, '']]),
  p('FUEL', [-0.390, -0.324], [-0.098, -0.030], [['guard', 0.25, 0.42, 'MSTR'], ['knob', 0.73, 0.42, 'FEED'],
    ['toggle', 0.25, 0.78, 'INRT'], ['live', 0.73, 0.78, 'A/R', 'airRefuel']]),
  p('FLCS', [-0.322, -0.268], [-0.088, -0.030], [['toggle', 0.18, 0.46, 'DBU'], ['toggle', 0.5, 0.46, 'FLP'], ['toggle', 0.82, 0.46, 'TF'],
    ['button', 0.2, 0.8, 'BIT'], ['button', 0.52, 0.8, 'RST'], ['lamp', 0.82, 0.8, 'FAIL']]),
  p('TRIM', [-0.266, -0.214], [-0.088, -0.030], [['wheel', 0.27, 0.46, 'ROLL'], ['wheel', 0.73, 0.46, 'PTCH'],
    ['knob', 0.27, 0.8, ''], ['toggle', 0.73, 0.8, 'AP']]),
  p('TEST', [-0.335, -0.256], [-0.028, 0.050], [['button', 0.16, 0.22, 'FIRE'], ['button', 0.5, 0.22, 'OXY'], ['toggle', 0.83, 0.22, 'EPU'],
    ['button', 0.13, 0.68, 'LTS'], ['live', 0.57, 0.77, 'FLCS PWR', 'flcsTest'], ['toggle', 0.87, 0.68, 'PRB']]),
  p('ANTI-G', [-0.254, -0.214], [-0.028, 0.050], [['button', 0.5, 0.52, 'TEST']]),
  blank([-0.420, -0.338], [-0.028, 0.050]),
  blank([-0.420, -0.214], [0.053, 0.135]), blank([-0.420, -0.214], [0.138, 0.222]),
];

const toggles = (v, ...labels) => labels.map((label, i) => ['toggle', (i + 0.5) / labels.length, v, label]);

// Right console. The stick's plate takes z -0.31 to -0.18, and the armrest the outer side behind it.
export const RIGHT = [
  p('SNSR PWR', [0.215, 0.375], [-0.498, -0.461], toggles(0.62, 'LHPT', 'RHPT', 'FCR', 'RALT')),
  p('HUD', [0.215, 0.375], [-0.459, -0.397], [...toggles(0.36, 'SCAL', 'FPM', 'DED', 'DEPR'), ...toggles(0.74, 'SPD', 'ALT', 'BRT', 'TEST')]),
  p('LIGHTING', [0.215, 0.375], [-0.395, -0.314], [['knob', 0.17, 0.42, 'CONS'], ['knob', 0.5, 0.42, 'INST'], ['knob', 0.83, 0.42, 'DED'],
    ['knob', 0.17, 0.77, 'FLD C'], ['knob', 0.5, 0.77, 'FLD I'], ['toggle', 0.83, 0.77, 'LTS']]),
  p('NUC', [0.377, 0.430], [-0.459, -0.397], [['guard', 0.5, 0.58, '']]),
  p('AIR', [0.377, 0.430], [-0.395, -0.314], [['knob', 0.5, 0.4, 'TEMP'], ['knob', 0.5, 0.76, 'SRCE']]),
  p('ZERO', [0.215, 0.262], [-0.173, -0.119], [['guard', 0.5, 0.62, '']]),
  p('KY-58', [0.264, 0.353], [-0.173, -0.119], [['knob', 0.2, 0.55, 'MODE'], ['knob', 0.5, 0.55, 'FILL'], ['knob', 0.8, 0.55, 'PWR']]),
  p('AVIONICS PWR', [0.215, 0.353], [-0.116, -0.013], [
    ...['MMC', 'STA', 'MAP', 'GPS', 'DL'].map((label, i) => ['toggle', 0.1 + i * 0.2, 0.25, label]),
    ['live', 0.217, 0.59, 'MFD', 'mfd'], ['live', 0.601, 0.59, 'UFC', 'ufc'],
    ['knob', 0.87, 0.55, 'INS'], ['knob', 0.87, 0.85, 'MIDS']]),
  p('ICE', [0.215, 0.258], [-0.010, 0.060], [['toggle', 0.5, 0.45, 'ENG'], ['toggle', 0.5, 0.77, 'ANT']]),
  p('OXYGEN', [0.260, 0.353], [-0.010, 0.060], [['window', 0.27, 0.4, 'PSI'], ['lamp', 0.73, 0.4, 'FLOW'], ...toggles(0.76, 'EMER', 'DIL', 'SUP')]),
  p('DTU', [0.215, 0.353], [0.062, 0.130], [['window', 0.5, 0.58, 'DTC']]),
  blank([0.355, 0.430], [-0.173, -0.119]),
  blank([0.215, 0.430], [0.133, 0.222]),
];

const lamps = (labels, cols, rows) => labels.map((label, i) =>
  // SEC is the one that works (start-switches.js lights it, config/switches.js touches it).
  ['lamp', ((i % cols) + 0.5) / cols, (Math.floor(i / cols) + 0.5) / rows, label, label === 'SEC' ? 'sec' : undefined]);

// Left angled panel, under the jettison panel and the gear handle.
export const LEFT_AUX = [
  r('THREAT', [-0.114, -0.050], [-0.006, -0.070], [['button', 0.28, 0.42, 'SRCH', 'twaSearch'], ['button', 0.72, 0.42, 'ACT', 'twaAct'],
    ['button', 0.28, 0.76, 'ALT', 'twaAlt'], ['button', 0.72, 0.76, 'PWR', 'twaPower']]),
  r('ALT GEAR', [-0.114, -0.050], [-0.072, -0.118], [['handle', 0.5, 0.65, '']]),
  r('CMDS', [-0.046, 0.114], [-0.006, -0.068], [['window', 0.16, 0.36, 'CH'], ['window', 0.42, 0.36, 'FL'], ['knob', 0.66, 0.36, 'PRGM'],
    ['knob', 0.87, 0.36, 'MODE'], ...toggles(0.73, 'CH', 'FL', 'JMR', 'RWR', 'MWS')]),
  r('HMCS', [-0.046, 0.114], [-0.070, -0.118], [['knob', 0.2, 0.55, 'INT'], ['live', 0.67, 0.47, '', 'hmcs']]),
];

// Right angled panel, under the fuel gauge: caution lights and the small round instruments.
export const RIGHT_AUX = [
  r('', [0.008, 0.114], [0.112, 0.004], [['dial', 0.26, 0.28, 'HYD A'], ['dial', 0.74, 0.28, 'HYD B'], ['dial', 0.5, 0.73, 'EPU']]),
  r('', [-0.114, 0.052], [-0.001, -0.119], lamps([
    'FLCS FAULT', 'ENG FAULT', 'AVIONICS', 'SEAT ARM',
    'ELEC SYS', 'SEC', 'EQUIP HOT', 'NWS FAIL',
    'PROBE HT', 'FUEL HOT', 'RADAR ALT', 'ANTI SKID',
    'CADC', 'INLET ICE', 'IFF', 'HOOK',
    'STORES CFG', 'OVERHEAT', 'NUCLEAR', 'OBOGS',
    'ATF NOT', 'EEC', '', 'CABIN PRES',
    'FWD FUEL', 'BUC', '', '',
    'AFT FUEL', '', '', ''], 4, 8)),
  r('', [0.056, 0.114], [-0.001, -0.119], [['dial', 0.5, 0.26, 'CABIN'], ['dial', 0.5, 0.74, 'CLOCK']]),
];

// Where a working item sits, in cockpit coordinates, `out` metres off its panel's face.
export function consoleSpot(id, out = 0.022) {
  const { ramp } = COCKPIT;
  const lean = Math.atan2(ramp.low.z - ramp.high.z, ramp.high.y - ramp.low.y); // from upright
  const round = (list) => list.map((n) => Math.round(n * 1e4) / 1e4);
  for (const [panels, side] of [[LEFT, 0], [RIGHT, 0], [LEFT_AUX, -1], [RIGHT_AUX, 1]]) {
    for (const panel of panels) {
      const item = panel.items.find((i) => i[4] === id);
      if (!item) continue;
      const [, u, v] = item;
      const x = panel.x[0] + u * (panel.x[1] - panel.x[0]);
      if (!side) return round([x, CONSOLE_TOP + out, panel.z[0] + v * (panel.z[1] - panel.z[0])]);
      const up = panel.y[0] + v * (panel.y[1] - panel.y[0]);
      return round([side * ramp.x + x, (ramp.low.y + ramp.high.y) / 2 + up * Math.cos(lean) + out * Math.sin(lean),
        (ramp.low.z + ramp.high.z) / 2 - up * Math.sin(lean) + out * Math.cos(lean)]);
    }
  }
  throw new Error(`no console switch ${id}`);
}
