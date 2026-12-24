// Head-up display frame. Keep this window clear for the HUD symbols:
// x from -0.1 to 0.1, y from -0.123 to 0.061, at z = -0.7. The symbols and glass are drawn elsewhere.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { COLORS as C, rounded, cylinder, tube } from './parts.js';

const AMBER = 0xb59a6a;

// The faint green tint of the glass. The symbols are drawn over it.
export function createHudTint() {
  const tint = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.29), new THREE.MeshBasicMaterial(
    { color: 0x7fe0a8, transparent: true, opacity: 0.07, depthWrite: false }));
  tint.position.set(0, -0.074, -0.702);
  tint.renderOrder = 1;
  return tint;
}

export function buildHudFrame(solids) {
  // The frame is lowered with the eye but the glareshield is not, so nothing here may reach
  // below the glareshield's underside. This is that height, before the frame is lowered.
  const floor = COCKPIT.eyeDrop - 0.29;
  // Projector housing on the glareshield, with its green lens dome.
  solids.add(rounded(0.27, 0.044, 0.12, 0.012), C.hood, [0, floor + 0.022, -0.755]);
  const dome = new THREE.SphereGeometry(0.062, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  dome.scale(1, 0.4, 0.8);
  solids.add(dome, 0x1d5c34, [0, Math.min(floor + 0.022, -0.15), -0.73]);
  solids.add(cylinder(0.011, 0.014, 0.04, 12), C.black, [0, Math.min(floor + 0.055, -0.145), -0.69]);

  // Thick side frames and top bar, with a tan cap.
  for (const side of [-1, 1]) {
    solids.add(rounded(0.028, 0.08 - floor, 0.04, 0.008), C.face, [side * 0.126, (0.08 + floor) / 2, -0.718]);
    solids.add(rounded(0.004, 0.27, 0.006, 0.002), AMBER, [side * 0.11, -0.055, -0.699]);
    solids.add(rounded(0.046, -0.162 - floor, 0.056, 0.01), C.face, [side * 0.13, (floor - 0.162) / 2, -0.712]);
    solids.add(cylinder(0.004, 0.004, 0.006, 8), C.metal, [side * 0.128, -0.02, -0.696], [Math.PI / 2, 0, 0]);
    // Small indicator stalks standing either side.
    solids.add(rounded(0.022, 0.075, 0.026, 0.006), C.black, [side * 0.182, floor + 0.0375, -0.72]);
    solids.add(rounded(0.012, 0.036, 0.004), C.metal, [side * 0.182, floor + 0.048, -0.705]);
  }
  solids.add(rounded(0.28, 0.024, 0.04, 0.011), C.face, [0, 0.083, -0.718]);
  solids.add(tube([[-0.128, 0.093, -0.715], [0, 0.106, -0.715], [0.128, 0.093, -0.715]], 0.005), AMBER);
}
