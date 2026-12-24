// The Su-27 cockpit's fixed structure: the floor and end walls, the thick pale turquoise canopy
// rails and the windscreen's inner frame. The footwell is tub.js, the mirrors mirrors.js, the seat
// seat.js.
import { PANEL } from '../config/su27-layout.js';
import { block, cylinder, rounded, tube } from '../cockpit/parts.js';
import { rod } from './rod.js';
import { buildSu27Tub } from './tub.js';

const RAIL = 0x93aab0, RAIL_DARK = 0x6c878d, BLACK = 0x111213, METAL = 0xa4a9ab;

export function buildSu27Interior(solids) {
  solids.add(block(0.92, 0.02, 2.1), 0x3c4648, [0, -1.14, -0.25]);
  solids.add(block(0.94, 0.66, 0.03), RAIL_DARK, [0, -0.81, 0.8]);
  buildSu27Tub(solids);
}

// Rails and frames, at the canopy's height: lowered by COCKPIT.railDrop by the caller.
export function buildSu27Rails(solids) {
  const sill = -0.34;
  for (const s of [-1, 1]) {
    solids.add(rounded(0.055, 0.045, 2.0, 0.018), RAIL, [s * 0.485, sill - 0.012, -0.15]);
    solids.add(block(0.012, 0.1, 2.0), RAIL_DARK, [s * 0.487, sill - 0.08, -0.15]);
    for (let z = -0.8; z < 0.8; z += 0.055) solids.add(cylinder(0.0038, 0.0044, 0.005, 8), METAL, [s * 0.472, sill + 0.01, z]);
    for (let z = -0.79; z < 0.8; z += 0.11) solids.add(cylinder(0.0062, 0.0062, 0.005, 8), 0x7b9298, [s * 0.493, sill + 0.012, z]);
    for (const z of [-0.45, 0.2]) { // canopy hooks
      solids.add(rounded(0.022, 0.016, 0.07, 0.006), BLACK, [s * 0.462, sill + 0.002, z]);
      solids.add(rounded(0.012, 0.022, 0.018, 0.004), 0xc4cacc, [s * 0.462, sill + 0.016, z - 0.012], [0.4, 0, 0]);
    }
    rod(solids, [s * 0.485, sill, PANEL - 0.1], [s * 0.31, sill - 0.01, -1.31], 0.022, RAIL); // on to the windscreen's foot
  }
  // The windscreen's inner frame: a thick pale hoop inside the outer one, with its bolts.
  const curve = (v) => Math.sign(v) * Math.abs(v) ** 0.85;
  const point = (i, n, half, rise) => {
    const a = -Math.PI / 2 + Math.PI * (i / n);
    return [curve(Math.sin(a)) * half, sill + curve(Math.cos(a)) * rise, -0.612];
  };
  solids.add(tube(Array.from({ length: 17 }, (_, i) => point(i, 16, 0.45, 0.695)), 0.019, 48), RAIL);
  for (let i = 1; i < 40; i++) {
    const [x, y] = point(i, 40, 0.444, 0.688);
    solids.add(cylinder(0.0042, 0.0048, 0.008, 8), METAL, [x, y, -0.593], [Math.PI / 2, 0, 0]);
  }
}
