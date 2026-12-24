// The ILS-31 HUD as in the photos: the glass between two black pierced side plates (an A-frame
// with triangular cut-outs) under a thin curved hood, the fat black roll over its control box, the
// two "eye" boxes beside it, the collimator lens, the thick hose off to the left and the standby
// compass. The symbols are drawn in ui/hud-su27.js on the glass every jet shares (UI.hudGlass), so
// this frame keeps clear of it.
import * as THREE from 'three';
import { UI } from '../config/ui.js';
import { PANEL, HUD_BOX } from '../config/su27-layout.js';
import { block, cylinder, rounded, tube } from '../cockpit/parts.js';
import { rod } from './rod.js';
import { hose } from './hardware.js';

const FRAME = 0x22262a, DEEP = 0x141618, METAL = 0x8d9498, PIPE = 0x3a3d40;

export function buildSu27HudFrame(solids) {
  const { width, height, y, z } = UI.hudGlass;
  const half = width / 2, low = y - height / 2, high = y + height / 2;

  // One side plate, drawn in (forward-back, up) and stood on edge.
  const outline = (points) => new THREE.Shape(points.map(([a, b]) => new THREE.Vector2(a, b)));
  const plate = outline([[0.006, low - 0.02], [0.006, high + 0.008], [-0.02, high + 0.008], [-0.036, high - 0.05], [-0.08, low - 0.02]]);
  plate.holes.push(
    outline([[-0.004, high - 0.006], [-0.022, high - 0.006], [-0.03, high - 0.05], [-0.004, high - 0.07]]),
    outline([[-0.004, high - 0.092], [-0.038, high - 0.066], [-0.05, low + 0.05], [-0.004, low + 0.05]]),
    outline([[-0.004, low + 0.034], [-0.052, low + 0.034], [-0.062, low - 0.004], [-0.004, low - 0.004]]),
  );
  for (const s of [-1, 1]) {
    const x = s * (half + 0.008);
    const g = new THREE.ExtrudeGeometry(plate, { depth: 0.007, bevelEnabled: false }).rotateY(-Math.PI / 2);
    solids.add(g, FRAME, [x + 0.0035, 0, z]);
    for (const [dz, at] of [[0.001, high], [0.001, low + 0.042], [-0.026, high - 0.056], [-0.064, low - 0.012]]) {
      solids.add(cylinder(0.0036, 0.0036, 0.011, 8), METAL, [x, at, z + dz], [0, 0, Math.PI / 2]);
    }
    solids.add(rounded(0.022, 0.03, 0.095, 0.005), FRAME, [x + s * 0.003, low - 0.026, z - 0.035]);
    // The boxes with a little window that flank the control box.
    const ex = s * (HUD_BOX.size[0] / 2 + 0.019), ez = HUD_BOX.z;
    solids.add(rounded(0.038, 0.056, 0.055, 0.006), FRAME, [ex, HUD_BOX.at[1] + 0.004, ez - 0.02]);
    solids.add(rounded(0.042, 0.01, 0.058, 0.003), DEEP, [ex, HUD_BOX.at[1] + 0.034, ez - 0.02]);
    solids.add(rounded(0.019, 0.03, 0.004, 0.002), 0x6a7d84, [ex, HUD_BOX.at[1], ez + 0.008]);
    solids.add(block(0.005, 0.02, 0.001), 0xc59a9a, [ex - s * 0.002, HUD_BOX.at[1], ez + 0.0105]);
  }
  // The hood over the top of the glass: two thin curved plates with a padded lip.
  solids.add(rounded(width + 0.036, 0.007, 0.045, 0.003), FRAME, [0, high + 0.016, z - 0.006], [0.1, 0, 0]);
  solids.add(rounded(width + 0.03, 0.006, 0.04, 0.003), FRAME, [0, high + 0.01, z - 0.042], [-0.22, 0, 0]);
  rod(solids, [-half - 0.018, high + 0.012, z + 0.017], [half + 0.018, high + 0.012, z + 0.017], 0.0055, DEEP);
  rod(solids, [-half - 0.008, low - 0.002, z], [half + 0.008, low - 0.002, z], 0.0035, FRAME);
  // The fat roll across the top of the control box, held by two screws.
  solids.add(cylinder(0.0125, 0.0125, 0.128, 20), DEEP, [0, low - 0.0145, z + 0.004], [0, 0, Math.PI / 2]);
  for (const s of [-1, 1]) solids.add(new THREE.SphereGeometry(0.0125, 14, 10), DEEP, [s * 0.064, low - 0.0145, z + 0.004]);
  // The collimator: a wide lens in a ring, forward of the glass and looking up into it.
  const at = [0, low - 0.028, z - 0.07];
  solids.add(cylinder(0.052, 0.058, 0.03, 28), FRAME, at);
  solids.add(new THREE.TorusGeometry(0.046, 0.005, 8, 32), METAL, [at[0], at[1] + 0.016, at[2]], [Math.PI / 2, 0, 0]);
  solids.add(cylinder(0.042, 0.042, 0.004, 28), 0x8a7a2e, [at[0], at[1] + 0.016, at[2]]);
  solids.add(cylinder(0.02, 0.02, 0.0045, 20), 0xd2c25a, [at[0] - 0.008, at[1] + 0.0165, at[2] - 0.006]);
  solids.add(rounded(0.17, 0.06, 0.13, 0.012), DEEP, [0, low - 0.072, z - 0.075]);
  // The thick ribbed hose from the projector away to the left, with its screwed collar.
  hose(solids, [[-0.098, low - 0.03, z - 0.075], [-0.165, low - 0.002, z - 0.085], [-0.235, low - 0.045, z - 0.065], [-0.285, low - 0.115, z - 0.035]], 0.0145, PIPE, 34, 32);
  for (let i = 0; i < 3; i++) solids.add(cylinder(0.019 - (i % 2) * 0.003, 0.019 - (i % 2) * 0.003, 0.008, 16), i % 2 ? METAL : DEEP, [-0.094 + i * 0.001 - i * 0.008, low - 0.032 + i * 0.002, z - 0.075], [0, 0, Math.PI / 2 - 0.35]);
  // The standby compass, a black ball hung on the right of the windscreen frame.
  const compass = [0.25, 0.075, PANEL + 0.06];
  solids.add(new THREE.SphereGeometry(0.026, 16, 12), DEEP, compass);
  solids.add(new THREE.TorusGeometry(0.0262, 0.0022, 6, 24), METAL, compass, [Math.PI / 2, 0, 0]);
  solids.add(block(0.024, 0.01, 0.004), 0xd8dbd4, [compass[0], compass[1] - 0.006, compass[2] + 0.025]);
  solids.add(cylinder(0.009, 0.009, 0.03, 10), METAL, [compass[0] + 0.004, compass[1] + 0.035, compass[2] - 0.004]);
  rod(solids, [compass[0], compass[1] + 0.045, compass[2] - 0.006], [0.345, 0.135, PANEL + 0.08], 0.006, FRAME);
  solids.add(tube([[0.262, 0.11, PANEL + 0.055], [0.31, 0.14, PANEL + 0.07], [0.375, 0.07, PANEL + 0.08], [0.4, -0.02, PANEL + 0.08]], 0.0035), PIPE);
}

// The faint tint of the combining glass.
export function createSu27HudTint() {
  const { width, height, y, z } = UI.hudGlass;
  const tint = new THREE.Mesh(new THREE.PlaneGeometry(width + 0.008, height), new THREE.MeshBasicMaterial({
    color: 0xc9b98a, transparent: true, opacity: 0.055, depthWrite: false,
  }));
  tint.position.set(0, y, z - 0.001);
  tint.renderOrder = 1;
  return tint;
}
