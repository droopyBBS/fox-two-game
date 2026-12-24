// Floor, side walls and the two side consoles. What is on the console panels is listed in
// config/f16-consoles.js. The stick sits on a plain plate, the panels stay clear of the throttle,
// and the right wall is kept flat beside the stick, so the hands do not run into anything.
import { COLORS as C, rounded, block, cylinder, tube } from './parts.js';
import { COCKPIT } from '../config/cockpit.js';
import { LEFT, RIGHT, CONSOLE_TOP } from '../config/f16-consoles.js';
import { section } from './panel-section.js';
import { buildPanel } from './console-panels.js';

const TOP = -0.535;

// solids and decals are lowered by seatDrop; rawSolids and rawDecals are not (the panels are placed
// in real cockpit coordinates).
export function buildConsoles(solids, decals, rawSolids, rawDecals) {
  for (const panel of [...LEFT, ...RIGHT]) {
    const { x, z } = panel;
    const s = section(rawSolids, rawDecals, [(x[0] + x[1]) / 2, CONSOLE_TOP - 0.0018, (z[0] + z[1]) / 2], [-Math.PI / 2, 0, 0]);
    buildPanel(s, panel, x[1] - x[0], z[1] - z[0]);
  }
  solids.add(rounded(0.9, 0.04, 2.0), C.black, [0, -1.14, -0.3]);
  // Rudder pedals, far down the footwell.
  for (const side of [-1, 1]) {
    solids.add(rounded(0.09, 0.15, 0.025), C.grey, [side * 0.19, -0.93, -0.8], [-0.5, 0, 0]);
    solids.add(cylinder(0.012, 0.012, 0.22), C.metal, [side * 0.19, -1.05, -0.83]);
    solids.add(tube([[side * 0.19, -0.98, -0.82], [side * 0.2, -1.05, -0.9], [side * 0.22, -1.1, -1.0]], 0.009), C.grey);
  }
  for (const side of [-1, 1]) {
    wall(solids, side);
    console_(solids, side);
  }
  stickPlate(solids);
  solids.add(rounded(0.09, 0.03, 0.17, 0.014), C.black, [0.4, TOP + 0.016, -0.03]); // armrest, behind and outboard of the stick
}

// Wall with padded sill, ribs, pipes and a few plain angled plates above the console.
function wall(solids, side) {
  // Beside the stick and the throttle nothing may stick out: the hands go there.
  const clear = (z) => z > -0.5 && z < (side > 0 ? 0.05 : -0.1);
  const out = 0.018; // pipes and ledge sit close to the wall
  solids.add(rounded(0.035, 0.78, 1.9), C.grey, [side * 0.466, -0.75, -0.16]);
  solids.add(rounded(0.085, 0.06, 1.41, 0.028), C.black, [side * 0.462, -0.357, 0.085]);
  // Ahead of the panel it is slimmer and a little lower, so it stays inside the skin.
  solids.add(rounded(0.05, 0.05, 0.42, 0.022), C.black, [side * 0.428, -0.388, -0.78]);
  solids.add(block(0.02, 0.016, 1.8), C.panel, [side * (0.44 + out), -0.4, -0.15]); // ledge under the sill
  for (const z of [-0.68, -0.44, -0.18, 0.1, 0.4]) {
    if (clear(z)) continue;
    solids.add(rounded(0.035, 0.17, 0.028, 0.006), C.grey, [side * 0.437, -0.465, z]);
  }
  solids.add(tube([[side * (0.425 + out), -0.405, -0.72], [side * (0.418 + out), -0.425, -0.3], [side * (0.425 + out), -0.41, 0.15], [side * (0.43 + out), -0.45, 0.55]], 0.009), C.black);
  solids.add(tube([[side * (0.43 + out), -0.43, -0.7], [side * (0.424 + out), -0.445, -0.2], [side * (0.43 + out), -0.43, 0.45]], 0.005), C.olive);

  for (const z of [-0.56, -0.31, -0.04]) {
    if (clear(z)) continue;
    const tilt = side * 0.45; // face turned up towards the pilot
    solids.add(rounded(0.022, 0.07, 0.19, 0.005), C.panel, [side * 0.428, -0.49, z], [0, 0, tilt]);
  }
}

// The console's body, outer ledge and inner rail.
function console_(solids, side) {
  solids.add(rounded(0.225, 0.08, 0.8, 0.012), C.black, [side * 0.325, TOP - 0.042, -0.17]);
  solids.add(rounded(0.2, 0.5, 0.76, 0.03), C.grey, [side * 0.335, -0.87, -0.19]);
  solids.add(rounded(0.022, 0.035, 0.8, 0.008), C.grey, [side * 0.437, TOP + 0.005, -0.17]); // outer ledge
  solids.add(tube([[side * 0.214, -0.545, -0.57], [side * 0.214, -0.545, 0.23]], 0.008, 4), C.grey); // inner rail
}

// The plain mounting plate under the stick, with a screw in each corner.
function stickPlate(solids) {
  const x = 0.318, from = -0.31, to = -0.177;
  solids.add(block(0.196, 0.006, to - from), C.panel, [x, TOP + 0.003, (from + to) / 2]);
  for (const dx of [-0.084, 0.084]) {
    for (const z of [from + 0.012, to - 0.012]) solids.add(cylinder(0.005, 0.005, 0.003, 10), C.metal, [x + dx, TOP + 0.007, z]);
  }
}
