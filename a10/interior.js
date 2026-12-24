// The A-10 cockpit's fixed structure: the armoured tub, sills, coaming and the ACES II seat.
// The front panel is front-panel.js, the side consoles consoles.js.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { EJECTION } from '../config/ejection.js';
import { PANEL } from '../config/a10-layout.js';
import { block, cylinder, rounded } from '../cockpit/parts.js';

const DARK = 0x2a2e32, BLACK = 0x141517, GREY = 0x6f757a, SEAT = 0x35382f, CUSHION = 0x565c45,
  FRAME = 0x7d8388, YELLOW = 0xd8b21a, STRAP = 0x4d523a, METAL = 0xaeb3b7;
const SILL = -0.475;

export function buildA10Interior(solids) {
  // The tub: floor, walls up to the sills, and the ends.
  solids.add(block(1.06, 0.02, 2.1), BLACK, [0, -1.14, -0.25]);
  for (const s of [-1, 1]) {
    solids.add(block(0.02, 0.67, 2.1), DARK, [s * 0.53, -0.81, -0.25]);
    solids.add(rounded(0.05, 0.03, 2.1, 0.012), BLACK, [s * 0.515, SILL, -0.25]);
    for (let z = -0.6; z < 0.7; z += 0.12) solids.add(cylinder(0.006, 0.006, 0.006, 8), GREY, [s * 0.515, SILL + 0.017, z]); // rivets
    // Pedal troughs beside the pedestal.
    solids.add(rounded(0.09, 0.11, 0.02, 0.006), GREY, [s * 0.17, -1.02, -0.72], [-0.5, 0, 0]);
  }
  solids.add(block(1.08, 0.66, 0.03), DARK, [0, -0.81, 0.8]);
  solids.add(block(1.08, 0.5, 0.03), BLACK, [0, -0.9, -1.2]);

  // Behind the panel, and the coaming sloping away to the windscreen.
  solids.add(block(0.74, 0.36, 0.02), DARK, [0, -0.495, PANEL - 0.02]);
  solids.add(block(0.8, 0.014, 0.07), BLACK, [0, -0.311, PANEL - 0.035]);
  solids.add(block(0.8, 0.012, 0.56), BLACK, [0, -0.395, PANEL - 0.3], [-0.3, 0, 0]);
  for (const s of [-1, 1]) solids.add(block(0.13, 0.03, 0.2), BLACK, [s * 0.34, -0.33, PANEL - 0.11], [-0.2, 0, 0]);

  // The ACES II seat: rails, back, pan, headrest, harness.
  const tilt = 0.3;
  const back = (y) => 0.4 + (y + 0.62) * Math.tan(tilt); // the back pad's z at a height
  solids.add(rounded(0.44, 0.74, 0.07, 0.02), SEAT, [0, -0.63, back(-0.63) + 0.04], [tilt, 0, 0]);
  solids.add(rounded(0.3, 0.56, 0.04, 0.02), CUSHION, [0, -0.66, back(-0.66) - 0.012], [tilt, 0, 0]);
  solids.add(rounded(0.3, 0.2, 0.12, 0.035), SEAT, [0, -0.2, back(-0.2) + 0.08], [tilt, 0, 0]);
  solids.add(rounded(0.18, 0.12, 0.05, 0.02), BLACK, [0, -0.19, back(-0.19) + 0.01], [tilt, 0, 0]);
  solids.add(rounded(0.36, 0.05, 0.34, 0.02), CUSHION, [0, -1.055, 0.09]);
  for (const s of [-1, 1]) {
    solids.add(block(0.022, 1.0, 0.05), FRAME, [s * 0.19, -0.55, back(-0.55) + 0.09], [tilt, 0, 0]);
    solids.add(cylinder(0.018, 0.018, 0.2, 10), METAL, [s * 0.14, -0.08, back(-0.08) + 0.12], [tilt, 0, 0]); // drogue tubes
    solids.add(rounded(0.045, 0.56, 0.012, 0.004), STRAP, [s * 0.075, -0.56, back(-0.56) - 0.036], [tilt, 0, 0]);
    solids.add(rounded(0.035, 0.09, 0.3, 0.01), DARK, [s * 0.195, -1.02, 0.09]); // seat sides
    // The yellow "pull to eject" loops at the seat's sides. Scenery: the handle that works is in the middle.
    const loop = new THREE.TorusGeometry(0.05, 0.01, 8, 20);
    loop.scale(1, 1.5, 1);
    solids.add(loop, YELLOW, [s * 0.212, -0.935, 0.1], [0.45, Math.PI / 2, 0]);
  }
  const y = EJECTION.handle.y - COCKPIT.chairDrop, z = EJECTION.handle.z;
  solids.add(new THREE.TorusGeometry(0.055, 0.009, 8, 24), YELLOW, [0, y, z], [-0.5, 0, 0]);
  solids.add(cylinder(0.008, 0.008, 0.19, 8), BLACK, [0, y - 0.13, z + 0.02], [-0.12, 0, 0]);
}
