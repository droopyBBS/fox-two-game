// The Hornet's right vertical panel (mirror of the left one): arresting hook handle with its HOOK
// light, wing fold handle, radar altimeter, hydraulic pressure indicator, the right warning block
// (the L GEN and R GEN lights in it are live: panel-knobs.js) and the OBOGS flow indicator.
// Positions inside the panel are estimates (layout-notes.md).
import { COLOR, RAMP } from './panel-numbers.js';
import { rampSection, LENGTH } from './ramp-frame.js';
import { cylinder, block } from './panel-kit.js';
import { sheet, T, R } from './panel-faces.js';
import { dialFace } from './dial-faces.js';

export const GRID = [['APU ACC', 'FUEL LO', 'BATT SW'], ['L GEN', 'R GEN', 'FCS HOT'], ['FCSES', 'GEN TIE', 'CK SEAT']];

export function buildF18RightPanel(solids, decals) {
  const s = rampSection(solids, decals, 1);
  const { centre: [gx, gy], cell } = RAMP.genGrid;
  const items = [
    T('ARRESTING HOOK', -0.04, 0.092, 0.0042), R(-0.022, 0.06, 0.022, 0.009, '#2a2008'), T('HOOK', -0.022, 0.06, 0.0036, '#8a7a44'),
    T('WING FOLD', 0.05, 0.092, 0.0045), T('FOLD', 0.027, 0.0455, 0.0034), T('SPREAD', 0.075, 0.0455, 0.0034),
    T('RDR ALT', -0.05, 0.027, 0.0042), T('HYD PRESS', 0.05, 0.027, 0.0042), T('OBOGS FLOW', -0.05, -0.1, 0.0042),
  ];
  GRID.forEach((row, r) => row.forEach((name, c) => {
    const x = gx + (c - 1) * cell[0], y = gy + (1 - r) * (cell[1] + 0.002);
    items.push(R(x, y, cell[0] - 0.002, cell[1], '#14181a'), T(name, x, y, 0.0033, '#8a7a4a'));
  }));
  s.decal(0.232, LENGTH - 0.01, sheet(0.232, LENGTH - 0.01, '#272b2f', items), [0, 0, 0.0012], { density: 2600 });
  // Hook handle (a lever with a bar) and wing fold handle (a T).
  for (const [x, colour] of [[-0.06, COLOR.yellow], [0.05, COLOR.red]]) {
    s.add(cylinder(0.003, 0.003, 0.03, 8), COLOR.metal, [x, 0.06, 0.016], [Math.PI / 2, 0, 0]);
    s.add(block(0.026, 0.008, 0.008), colour, [x, 0.06, 0.033]);
  }
  for (const [x, y, face] of [
    [-0.05, 0.0, dialFace({ labels: ['0', '1', '2', '3', '4', '5'], from: -130, to: 130, needle: 0.0, minor: 1 })],
    [0.05, 0.0, dialFace({ title: 'HYD', labels: ['0', '1', '2', '3', '4'], from: -120, to: 120, needle: 0.75, minor: 1 })],
    [-0.05, -0.07, dialFace({ labels: ['0', '2', '4', '6', '8', '10'], from: -120, to: 120, needle: 0.4, minor: 1 })],
  ]) {
    s.add(cylinder(0.021, 0.021, 0.008, 22), COLOR.bezel, [x, y, 0.005], [Math.PI / 2, 0, 0]);
    s.decal(0.034, 0.034, face, [x, y, 0.0095], { round: true, density: 2800 });
  }
}
