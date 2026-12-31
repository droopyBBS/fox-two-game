// The front panel's right side under the display: the twelve engine instruments in their raised
// frame, the two hydraulic gauges, the fuel quantity gauge and the fuel display selector. The faces
// are painted by dials.js and the needles move in instruments.js.
import * as THREE from 'three';
import { block, cylinder } from '../cockpit/parts.js';
import { PANEL, GAUGES, ENGINE } from '../config/a10-layout.js';
import { housing, knob, slab, BEZEL, BLACK, BUTTON, CASE } from './panel-shapes.js';

const FRONT = [Math.PI / 2, 0, 0];

export function paintRight(c) {
  const [left, right] = [ENGINE.columns[0] - 0.025, ENGINE.columns[3] + 0.025];
  c.panel((left + right) / 2, -0.564, right - left, 0.148);
  c.text('L', left + 0.006, -0.495, 0.0045);
  c.text('R', right - 0.006, -0.495, 0.0045);
  c.panel(0.321, -0.564, 0.078, 0.166);
  c.text('HYD SYS', 0.322, -0.4825, 0.0046);
  c.text('L', 0.291, -0.506, 0.005);
  c.text('R', 0.355, -0.506, 0.005);
  c.text('FUEL DISPLAY SEL', 0.322, -0.5925, 0.0046);
  for (const [x, y, label] of [[0.297, -0.601, 'INT'], [0.32, -0.599, 'MAIN'], [0.345, -0.601, 'WING'], [0.351, -0.624, 'EXT'],
    [0.349, -0.631, 'WING'], [0.339, -0.64, 'EXT CTR'], [0.297, -0.639, 'TEST IND']]) c.text(label, x, y, 0.0041);
  c.frame(0.322, -0.564, 0.068, 0.0005);
}

export function rightHardware(solids) {
  // The engine instruments: a rim round each, a test knob at its upper right, and the frame's bars.
  for (const y of ENGINE.rows) {
    for (const x of ENGINE.columns) {
      solids.add(new THREE.TorusGeometry(ENGINE.radius + 0.0014, 0.0019, 4, 20), BEZEL, [x, y, PANEL + 0.0065]);
      solids.add(new THREE.CylinderGeometry(ENGINE.radius + 0.0022, ENGINE.radius + 0.0022, 0.0065, 20, 1, true), CASE, [x, y, PANEL + 0.0032], FRONT);
      solids.add(cylinder(0.0042, 0.0048, 0.012, 8), BEZEL, [x + 0.0175, y + 0.0175, PANEL + 0.009], FRONT);
    }
  }
  const [left, right] = [ENGINE.columns[0] - 0.0245, ENGINE.columns[3] + 0.0245];
  const middle = (ENGINE.columns[1] + ENGINE.columns[2]) / 2;
  for (const x of [left, middle, right]) solids.add(block(0.0025, 0.146, 0.008), CASE, [x, ENGINE.rows[1], PANEL + 0.004]);
  for (const y of [-0.491, -0.637]) solids.add(block(right - left, 0.0025, 0.008), CASE, [(left + right) / 2, y, PANEL + 0.004]);

  // Hydraulics and fuel.
  for (const name of ['hydLeft', 'hydRight']) housing(solids, GAUGES[name], GAUGES[name][2] + 0.0025, 0.007);
  housing(solids, GAUGES.fuel, GAUGES.fuel[2] + 0.004, 0.009);
  knob(solids, 0.322, -0.62, 0.012);
  solids.add(block(0.006, 0.026, 0.007), BUTTON, [0.322, -0.62, PANEL + 0.0185], [0, 0, 0.7]);
  knob(solids, 0.297, -0.628, 0.0055, BLACK, PANEL, 0.009);
  // The grab handle's bracket under the engine block, and the panel's foot.
  slab(solids, [[0.1, -0.646], [0.25, -0.646], [0.238, -0.666], [0.112, -0.666]], PANEL, 0.012, BEZEL);
}
