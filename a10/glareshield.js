// What stands along the A-10C's glareshield: the up-front controller (UFC) under the HUD, the three
// FIRE pull T-handles, and the two curved horns with their struts (EXT STORES JETT on the left, FIRE
// EXTING DISCH on the right). Scenery, except the UFC's touch point and knob (switches.js).
import * as THREE from 'three';
import { block, cylinder, rounded, tube } from '../cockpit/parts.js';
import { PANEL, UFC } from '../config/a10-layout.js';
import { sheet, INK, PLATE, DIAL } from './panel-kit.js';
import { slab, key, toggle, knob, BEZEL, BUTTON, BLACK, CASE, YELLOW, RED } from './panel-shapes.js';

// The UFC's square keys: [x, y from its middle, legend].
const KEYS = [['1', '2', '3', 'HACK', 'FUNC', 'ENT'], ['4', '5', '6', '0', 'LTR', 'MK'], ['7', '8', '9', 'SPC', 'CLR', 'ALT']]
  .flatMap((row, i) => row.map((label, j) => [-0.084 + j * 0.015, 0.0125 - i * 0.0125, label]));
// Its rockers: [x, y, width, height, legend stacked letter by letter].
const ROCKERS = [[-0.104, -0.001, 0.011, 0.032, 'S T E E R'], [0.063, 0.0035, 0.011, 0.028, 'D A T A'], [0.078, 0.0035, 0.011, 0.028, 'S E L']];

function upFront(solids, decals) {
  const { x, y, z, width, height } = UFC, face = z + 0.0078;
  solids.add(rounded(width + 0.012, height + 0.002, 0.022, 0.004), BEZEL, [x, y, z - 0.0038]);
  sheet(decals, { left: -width / 2, right: width / 2, top: height / 2, bottom: -height / 2 }, [x, y, face], [0, 0, 0], (c) => {
    c.fill(0, 0, width, height, PLATE);
    c.fill(0.03, 0.012, 0.042, 0.012, DIAL);
    c.text('INTEN', 0.098, -0.0185, 0.0042);
    c.text('BRT', UFC.knobX, 0.017, 0.0055);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) c.screw(sx * (width / 2 - 0.004), sy * (height / 2 - 0.004));
  });
  for (const [kx, ky, label] of KEYS) key(solids, decals, x + kx, y + ky, face, 0.013, 0.0108, label, { size: label.length > 2 ? 0.0044 : 0.0068 });
  for (let i = 0; i < 6; i++) key(solids, decals, x + 0.016 + (i % 3) * 0.015, y - 0.0015 - Math.floor(i / 3) * 0.0125, face, 0.013, 0.0108);
  for (const [rx, ry, w, h, label] of ROCKERS) key(solids, decals, x + rx, y + ry, face, w, h, label, { size: 0.0046, rise: 0.007 });
  key(solids, decals, x + 0.072, y - 0.0185, face, 0.026, 0.0085, '<  >', { size: 0.0055 });
}

// The horns' outlines for the right side; the left is its mirror.
const HORN = [[0.135, -0.317], [0.135, -0.277], [0.2, -0.274], [0.255, -0.275], [0.31, -0.281], [0.348, -0.294], [0.375, -0.315],
  [0.389, -0.346], [0.362, -0.346], [0.34, -0.327], [0.3, -0.317]];
const EDGES = [
  [[0.141, -0.3125], [0.3, -0.3125], [0.341, -0.323], [0.366, -0.34]],
  [[0.141, -0.2805], [0.255, -0.2795], [0.309, -0.2855], [0.346, -0.2985], [0.37, -0.318], [0.381, -0.34]],
];

// Yellow slanting dashes along a line of points, on the horn's black face.
function dashes(solids, s, line, z) {
  let carried = 0.004;
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1], [bx, by] = line[i];
    const length = Math.hypot(bx - ax, by - ay);
    for (; carried < length; carried += 0.0105) {
      const f = carried / length;
      solids.add(block(0.0048, 0.0026, 0.001), YELLOW, [s * (ax + (bx - ax) * f), ay + (by - ay) * f, z], [0, 0, s * (Math.atan2(by - ay, bx - ax) + 0.25)]);
    }
    carried -= length;
  }
}

function horns(solids, decals) {
  const front = PANEL + 0.03;
  for (const s of [-1, 1]) {
    slab(solids, HORN.map(([x, y]) => [s * x, y]), PANEL - 0.02, 0.05, CASE);
    for (const line of EDGES) dashes(solids, s, line, front + 0.0004);
    const words = s < 0 ? ['EXT', 'STORES', 'JETT'] : ['FIRE', 'EXTING', 'DISCH'];
    sheet(decals, { left: -0.042, right: 0.042, top: 0.0135, bottom: -0.0135 }, [s * 0.216, -0.2965, front + 0.0006], [0, 0, 0], (c) => {
      c.fill(0, 0, 0.084, 0.027, '#1c1e21'); // the horn's own black
      words.forEach((word, i) => c.text(word, 0, (1 - i) * 0.0082, 0.0072, INK));
    });
    // The thick black strut curving down each side of the panel.
    solids.add(tube([[0.372, -0.335, PANEL + 0.004], [0.392, -0.42, PANEL + 0.035], [0.398, -0.5, -0.66], [0.415, -0.62, -0.63]]
      .map(([x, y, z]) => [s * x, y, z]), 0.016, 16), 0x17181a);
  }
  // Stores jettison: a red button in a ring collar. Fire extinguisher discharge: a toggle.
  solids.add(new THREE.TorusGeometry(0.0125, 0.0035, 6, 20), RED, [-0.155, -0.2965, front + 0.003]);
  knob(solids, -0.155, -0.2965, 0.0075, BUTTON, front, 0.008);
  solids.add(cylinder(0.008, 0.008, 0.005, 10), BEZEL, [0.155, -0.2965, front + 0.0025], [Math.PI / 2, 0, 0]);
  toggle(solids, 0.155, -0.2965, { z: front + 0.003 });
}

// Three T-handles, each a striped lit bar on a stem, with dark blocks between them.
function fireHandles(solids, decals) {
  const y = -0.3025, z = PANEL + 0.028;
  for (const [x, label] of [[-0.086, 'FIRE <L ENG> PULL'], [0, 'FIRE <APU> PULL'], [0.086, 'FIRE <R ENG> PULL']]) {
    solids.add(cylinder(0.006, 0.006, 0.03, 8), BUTTON, [x, y, PANEL + 0.008], [Math.PI / 2, 0, 0]);
    solids.add(rounded(0.068, 0.017, 0.016, 0.004), BLACK, [x, y, z]);
    sheet(decals, { left: -0.032, right: 0.032, top: 0.0075, bottom: -0.0075 }, [x, y, z + 0.0082], [0, 0, 0], (c) => {
      c.stripes(0, 0, 0.064, 0.015);
      c.fill(0, 0.0006, 0.06, 0.009, '#cfd0c8');
      c.text(label, 0, 0.0006, 0.0058, '#111214');
    });
    sheet(decals, { left: -0.031, right: 0.031, top: 0.0055, bottom: -0.0055 }, [x, y + 0.0097, z], [-Math.PI / 2, 0, 0], (c) => c.stripes(0, 0, 0.062, 0.011));
  }
  for (const x of [-0.126, -0.043, 0.043, 0.126]) solids.add(rounded(0.012, 0.022, 0.05, 0.003), CASE, [x, y, PANEL + 0.008]);
}

export function buildA10Glareshield(solids, decals) {
  upFront(solids, decals);
  horns(solids, decals);
  fireHandles(solids, decals);
}
