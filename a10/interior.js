// The A-10 cockpit's fixed structure: the medium grey tub with its floor, the rudder pedals, the bay
// behind the seat, and (in their own files) the glareshield, the sill rails and the ACES II seat.
// The front panel is front-panel.js, the side consoles consoles.js.
import { PANEL } from '../config/a10-layout.js';
import { block, cylinder, tube } from '../cockpit/parts.js';
import { buildA10Coaming } from './coaming.js';
import { buildA10Sills } from './sills.js';
import { buildA10Seat } from './seat.js';

const GREY = 0x737980, FLOOR = 0x666c72, RIB = 0x848a90, DARK = 0x3a3e43, BLACK = 0x141517,
  METAL = 0xaeb3b7, PEDAL = 0x2b2e32;

function tub(solids) {
  solids.add(block(1.06, 0.02, 2.1), FLOOR, [0, -1.14, -0.25]);
  for (const s of [-1, 1]) {
    solids.add(block(0.02, 0.62, 2.1), GREY, [s * 0.53, -0.84, -0.25]);
    // Heel plates, the floor's ribs and their rivets.
    solids.add(block(0.13, 0.006, 0.24), DARK, [s * 0.165, -1.127, -0.47]);
    for (let i = 0; i < 5; i++) solids.add(block(0.11, 0.005, 0.008), RIB, [s * 0.165, -1.123, -0.56 + i * 0.045]);
    solids.add(block(0.012, 0.016, 1.3), RIB, [s * 0.09, -1.124, -0.45]);
    for (let z = -1.05; z < 0.2; z += 0.1) solids.add(cylinder(0.006, 0.006, 0.004, 6), METAL, [s * 0.115, -1.128, z]);
    // A cable run along the floor beside each console.
    solids.add(tube([[s * 0.19, -1.11, -1.1], [s * 0.19, -1.12, -0.5], [s * 0.2, -1.1, -0.1]], 0.009, 16), BLACK);
  }
  solids.add(block(1.08, 0.66, 0.03), GREY, [0, -0.81, 0.8]);
  solids.add(block(1.08, 0.5, 0.03), DARK, [0, -0.9, -1.2]);
  solids.add(block(0.74, 0.36, 0.02), DARK, [0, -0.495, PANEL - 0.02]); // behind the panel
}

// The two rudder pedals on their arms, ahead of the pilot's boots.
function pedals(solids) {
  for (const s of [-1, 1]) {
    const x = s * 0.19, tilt = [-0.45, 0, 0];
    solids.add(block(0.1, 0.15, 0.014), PEDAL, [x, -1.035, -0.775], tilt);
    for (let i = 0; i < 5; i++) solids.add(block(0.085, 0.008, 0.008), METAL, [x, -1.085 + i * 0.027, -0.743 - i * 0.012], tilt);
    for (const t of [-1, 1]) solids.add(block(0.008, 0.155, 0.022), RIB, [x + t * 0.052, -1.035, -0.772], tilt);
    solids.add(block(0.022, 0.028, 0.26), GREY, [x, -1.07, -0.9], [0.2, 0, 0]);
    solids.add(cylinder(0.014, 0.014, 0.13, 8), METAL, [x, -1.095, -0.8], [0, 0, Math.PI / 2]);
    solids.add(block(0.05, 0.1, 0.05), DARK, [x, -1.09, -1.03]);
  }
}

// Behind the seat: the ledges beside it, the deck over the bay and the boxes on them.
function rearBay(solids) {
  for (const s of [-1, 1]) {
    solids.add(block(0.27, 0.02, 0.48), GREY, [s * 0.38, -0.76, 0.55]);
    solids.add(block(0.02, 0.39, 0.48), DARK, [s * 0.24, -0.946, 0.55]); // just under the ledge
    solids.add(block(0.11, 0.06, 0.14), DARK, [s * 0.41, -0.72, 0.52]);
    for (const z of [0.48, 0.52, 0.56]) solids.add(cylinder(0.008, 0.009, 0.014, 8), METAL, [s * 0.41, -0.683, z]);
    for (const z of [0.47, 0.57]) solids.add(cylinder(0.012, 0.012, 0.03, 8), METAL, [s * 0.32, -0.71, z], [0, 0, Math.PI / 2]);
    solids.add(tube([[s * 0.33, -0.71, 0.57], [s * 0.28, -0.66, 0.68], [s * 0.34, -0.6, 0.76]], 0.012, 12), BLACK);
    solids.add(block(0.2, 0.1, 0.22), DARK, [s * 0.26, -0.56, 1.0]);
    for (let z = 0.86; z < 1.5; z += 0.12) solids.add(cylinder(0.007, 0.007, 0.004, 6), METAL, [s * 0.42, -0.577, z]);
  }
  solids.add(block(0.92, 0.02, 0.73), DARK, [0, -0.59, 1.18]);
  solids.add(block(0.14, 0.07, 0.3), GREY, [0, -0.545, 1.1]); // the canopy actuator's housing
  solids.add(cylinder(0.022, 0.022, 0.12, 10), METAL, [0, -0.49, 1.22], [0.9, 0, 0]);
}

export function buildA10Interior(solids) {
  tub(solids);
  pedals(solids);
  rearBay(solids);
  buildA10Coaming(solids);
  buildA10Sills(solids);
  buildA10Seat(solids);
}
