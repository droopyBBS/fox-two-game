// Ejection seat, leaned back, with harness and the yellow ejection handle.
import * as THREE from 'three';
import { COLORS as C, rounded, cylinder, tube } from './parts.js';
import * as face from './faces.js';
import { EJECTION } from '../config/ejection.js';

export function buildSeat(solids, decals, lean) {
  solids.add(rounded(0.38, 0.09, 0.42, 0.035), C.fabric, [0, -0.86, -0.03], [-0.12, 0, 0]);
  solids.add(rounded(0.36, 0.72, 0.08, 0.035), C.fabric, [0, -0.48, 0.32], [lean, 0, 0]);
  solids.add(rounded(0.42, 0.84, 0.06), C.black, [0, -0.47, 0.375], [lean, 0, 0]);

  for (const side of [-1, 1]) {
    solids.add(rounded(0.04, 0.16, 0.46, 0.015), C.panel, [side * 0.205, -0.87, -0.01], [-0.12, 0, 0]);
    solids.add(rounded(0.04, 0.9, 0.09, 0.012), C.panel, [side * 0.21, -0.42, 0.4], [lean, 0, 0]);
    solids.add(cylinder(0.012, 0.012, 0.95), C.metal, [side * 0.17, -0.4, 0.47], [lean, 0, 0]);
    // Shoulder straps and buckles.
    solids.add(tube([[side * 0.1, -0.2, 0.42], [side * 0.11, -0.27, 0.25], [side * 0.09, -0.48, 0.137], [side * 0.04, -0.69, 0.035]], 0.012), C.olive);
    solids.add(rounded(0.035, 0.05, 0.02), C.metal, [side * 0.1, -0.38, 0.185], [lean, 0, 0]);
    solids.add(tube([[side * 0.2, -0.8, 0.1], [side * 0.12, -0.71, 0.02], [side * 0.02, -0.695, 0.0]], 0.013), C.olive);
  }
  solids.add(cylinder(0.035, 0.035, 0.02, 16), C.metal, [0, -0.695, -0.002], [Math.PI / 2 - 0.9, 0, 0]);

  // Headrest and parachute box.
  solids.add(rounded(0.29, 0.24, 0.12, 0.04), C.black, [0, 0.0, 0.57], [lean * 0.5, 0, 0]);
  solids.add(rounded(0.21, 0.14, 0.05, 0.02), C.fabric, [0, -0.02, 0.5], [lean * 0.5, 0, 0]);
  for (const side of [-1, 1]) solids.add(rounded(0.035, 0.09, 0.07), C.yellow, [side * 0.165, 0.09, 0.59]);

  // Ejection handle at the front of the seat pan, raised on a stem to where the hand grabs it
  // (EJECTION.handle: the game's grab point is the middle of the ring).
  const { y, z } = EJECTION.handle;
  solids.add(new THREE.TorusGeometry(0.075, 0.017, 10, 28), C.yellow, [0, y, z], [-0.9, 0, 0]);
  solids.add(cylinder(0.014, 0.014, y + 0.8, 8), C.yellow, [0, (y - 0.8) / 2, z]);
  solids.add(rounded(0.09, 0.03, 0.04), C.panel, [0, -0.825, -0.17]);
  decals.add(0.09, 0.02, face.stripes(), [0, -0.812, -0.148], [-0.5, 0, 0]);
}
