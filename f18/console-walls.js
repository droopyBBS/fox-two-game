// The Hornet's side walls: padded sill, ribs, pipes, the circuit breaker panel behind the seat, the
// red countermeasures button on the left and the CANOPY and FCS BIT plates on the right.
// Built in the lowered frame (before the seat drop).
import { rounded, block, cylinder, tube } from '../cockpit/parts.js';
import { HORNET as C, WALL_X, LEVER, SWITCH_AT, DROP } from './console-numbers.js';
import { WALL } from './cockpit-numbers.js';
import * as draw from './console-faces.js';

const BREAKERS = {
  '-1': [['FCS 1', 3], ['FCS 2', 3], ['SPD BRK', 2], ['L BAR', 2]],
  1: [['HOOK', 2], ['GEAR', 3], ['FCS 3', 3], ['FCS 4', 3]],
};

export function buildWalls(solids, decals) {
  for (const side of [-1, 1]) wall(solids, decals, side);
  canopyPlate(solids, decals);
}

function wall(solids, decals, side) {
  // Beside the throttle (left) and the canopy lever (right) nothing sticks out: the hands go there.
  const clear = side < 0 ? (z) => z > -0.5 && z < -0.1 : (z) => z > -0.32 && z < 0.02;
  const x = side * (WALL.x - WALL.thick / 2); // the wall's middle; its inside is WALL_X
  solids.add(rounded(WALL.thick, 0.78, 1.9), C.grey, [x, -0.75, -0.16]);
  solids.add(rounded(0.05, 0.06, 1.41, 0.022), C.black, [side * 0.405, -0.357, 0.085]); // padded sill
  solids.add(rounded(0.05, 0.05, 0.42, 0.022), C.black, [side * 0.415, -0.388, -0.78]);  // ahead of the panel
  // Ledge under the sill; on the right it stops short of the canopy switch and its plate.
  const ledge = side < 0 ? [[-1.05, 0.75]] : [[-1.05, -0.3], [-0.02, 0.75]];
  for (const [a, b] of ledge) solids.add(block(0.016, 0.016, b - a), C.panel, [side * WALL_X, -0.4, (a + b) / 2]);
  for (const z of [-0.68, -0.44, -0.18, 0.1, 0.4]) {
    if (clear(z)) continue;
    solids.add(rounded(0.03, 0.17, 0.028, 0.006), C.grey, [side * 0.425, -0.465, z]);
  }
  solids.add(tube([[side * 0.425, -0.405, -0.72], [side * 0.418, -0.425, -0.3], [side * 0.425, -0.41, 0.15], [side * 0.43, -0.45, 0.55]], 0.009), C.black);
  solids.add(tube([[side * 0.43, -0.43, -0.7], [side * 0.424, -0.445, -0.2], [side * 0.43, -0.43, 0.45]], 0.005), C.olive);

  // Circuit breakers on the wall behind the seat.
  solids.add(rounded(0.012, 0.24, 0.5, 0.004), C.panel, [x - side * 0.012, -0.43, 0.6]);
  decals.add(0.46, 0.22, draw.breakers(BREAKERS[side]), [x - side * 0.0185, -0.43, 0.6], [0, -side * Math.PI / 2, 0], { density: 1500 });
  if (side < 0) dispenseButton(solids, decals);
  else bitSwitch(solids, decals);
}

// The big red countermeasures dispense button at the front of the left console edge.
function dispenseButton(solids, decals) {
  const [y, z] = [-0.43, -0.54];
  solids.add(block(0.006, 0.05, 0.05), C.panel, [-WALL_X + 0.003, y, z]);
  solids.add(cylinder(0.018, 0.02, 0.006, 16), C.black, [-WALL_X + 0.008, y, z], [0, 0, Math.PI / 2]);
  solids.add(cylinder(0.014, 0.015, 0.012, 16), C.red, [-WALL_X + 0.014, y, z], [0, 0, Math.PI / 2]);
  decals.add(0.05, 0.012, draw.plate('DISPENSE'), [-WALL_X + 0.0065, y - 0.034, z], [0, Math.PI / 2, 0], { density: 1500 });
}

// The FCS BIT toggle on the right wall, a hand's width behind the canopy switch.
function bitSwitch(solids, decals) {
  const y = SWITCH_AT.canopy[1] + DROP, z = SWITCH_AT.canopy[2] - 0.08;
  solids.add(block(0.006, 0.03, 0.05), C.panel, [WALL_X - 0.003, y, z]);
  solids.add(cylinder(0.0075, 0.009, 0.004, 10), C.metal, [WALL_X - 0.008, y, z], [0, 0, Math.PI / 2]);
  solids.add(cylinder(0.0033, 0.0043, 0.022, 8), C.metal, [WALL_X - 0.019, y + 0.003, z], [0, Math.PI / 2 - 0.1, Math.PI / 2 + 0.4]);
  decals.add(0.05, 0.012, draw.plate('FCS BIT'), [WALL_X - 0.0065, y - 0.022, z], [0, -Math.PI / 2, 0], { density: 1500 });
}

// The plate behind the canopy lever; the lever itself is in canopy-lever.js.
function canopyPlate(solids, decals) {
  const [, y, z] = [0, SWITCH_AT.canopy[1] + DROP, SWITCH_AT.canopy[2]];
  const [t, h, d] = LEVER.plate;
  solids.add(block(t, h, d), C.panel, [WALL_X - t / 2, y, z]);
  decals.add(0.058, 0.014, draw.plate('CANOPY'), [WALL_X - t - 0.0005, y - 0.026, z], [0, -Math.PI / 2, 0], { density: 1500 });
}
