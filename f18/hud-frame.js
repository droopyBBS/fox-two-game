// The Hornet's head-up display: the glass held between two slanted black struts that stand on the
// glareshield, with the lens box below. The brightness knob is on the HUD control panel
// (panel-knobs.js). The window the symbols are drawn in is UI.hudGlass (config/ui.js):
// x -0.1..0.1, y -0.123..0.061 before the frame is lowered, at z -0.7.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { UI } from '../config/ui.js';
import { rounded, cylinder } from '../cockpit/parts.js';
import { HORNET as C } from './cockpit-numbers.js';

// The faint green tint of the glass. The symbols are drawn over it.
export function createF18HudTint() {
  const { width, height, x, y, z } = UI.hudGlass;
  const tint = new THREE.Mesh(new THREE.PlaneGeometry(width * 1.1, height * 1.1), new THREE.MeshBasicMaterial(
    { color: 0x7fe0a8, transparent: true, opacity: 0.07, depthWrite: false }));
  tint.position.set(x, y, z - 0.002); // already lowered with the eye
  tint.renderOrder = 1;
  return tint;
}

export function buildF18HudFrame(solids) {
  // Nothing may reach below the glareshield's underside: that height, before the frame is lowered.
  const floor = COCKPIT.eyeDrop - 0.29;
  const { width, height } = UI.hudGlass;
  const top = -0.031 + height / 2, bottom = -0.031 - height / 2; // the window, before lowering
  // A straight bar from one point to another.
  const bar = (from, to, wide, deep, color = C.black) => {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
    const along = b.clone().sub(a);
    const turn = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.clone().normalize()));
    solids.add(rounded(wide, along.length(), deep, 0.003), color, a.add(b).multiplyScalar(0.5).toArray(), [turn.x, turn.y, turn.z]);
  };
  // Lens box on the glareshield, with its dark lens facing up at the glass.
  solids.add(rounded(0.2, 0.04, 0.13, 0.012), C.hood, [0, floor + 0.02, -0.775]);
  solids.add(cylinder(0.05, 0.05, 0.012, 20), 0x14301f, [0, floor + 0.042, -0.745]);
  // Each strut is an open frame: a front leg, a rear leg and a cross piece.
  for (const s of [-1, 1]) {
    const x = s * (width / 2 + 0.013);
    const head = [x, top + 0.014, -0.703], foot = [s * 0.128, floor, -0.685], back = [s * 0.128, floor, -0.775];
    bar(foot, head, 0.01, 0.014);
    bar(back, [x, top - 0.035, -0.71], 0.007, 0.01);
    bar([s * 0.122, floor + 0.055, -0.695], [s * 0.122, floor + 0.075, -0.752], 0.006, 0.008);
    bar(head, [x, top + 0.014, -0.73], 0.012, 0.012);
  }
  // The thin edges of the two glass plates.
  solids.add(rounded(width + 0.02, 0.004, 0.004, 0.0015), 0x8fa39a, [0, top + 0.012, -0.703]);
  solids.add(rounded(width, 0.004, 0.006, 0.0015), C.black, [0, bottom - 0.006, -0.7]);
}
