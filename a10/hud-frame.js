// The A-10's HUD (the glass in its frame on the projector) and what hangs on the windscreen frame:
// the G meter, standby compass, angle-of-attack indexer and the three rear-view mirrors. The glass
// is where the symbols are drawn (UI.hudGlass, shared by every jet).
import * as THREE from 'three';
import { UI } from '../config/ui.js';
import { BOW, PANEL } from '../config/a10-layout.js';
import { block, cylinder, rounded, createDecals } from '../cockpit/parts.js';
import { rod } from './shapes.js';
import { sheet } from './panel-kit.js';
import { SCALES, sweep } from './dials.js';

const FRAME = 0x191b1d, BLACK = 0x0d0e0f, METAL = 0x6c7175;

export function buildA10HudFrame(solids, decals) {
  const { width, height, y, z } = UI.hudGlass;
  const half = width / 2, low = y - height / 2, high = y + height / 2;
  // The projector housing rising behind the keypad, and its lens.
  solids.add(rounded(0.2, 0.05, 0.11, 0.012), FRAME, [0, -0.29, PANEL - 0.062]);
  solids.add(cylinder(0.05, 0.055, 0.012, 24), 0x2a3a4a, [0, -0.262, PANEL - 0.07]);
  // Two side plates holding the glass, a thin top edge, and the lower cross piece.
  for (const s of [-1, 1]) {
    const x = s * (half + 0.006);
    solids.add(block(0.009, high - low + 0.012, 0.014), FRAME, [x, (high + low) / 2, z - 0.004]);
    solids.add(block(0.012, 0.09, 0.05), FRAME, [x, low + 0.02, z - 0.03]);
    rod(solids, [x, low + 0.07, z - 0.008], [x, low, z - 0.075], 0.0045, FRAME);
    solids.add(cylinder(0.0045, 0.0045, 0.012, 8), METAL, [x, low + 0.02, z], [0, 0, Math.PI / 2]);
  }
  rod(solids, [-half - 0.006, high + 0.006, z - 0.004], [half + 0.006, high + 0.006, z - 0.004], 0.0035, FRAME);
  solids.add(block(width + 0.02, 0.008, 0.012), FRAME, [0, low - 0.004, z - 0.006]);

  // The instruments on the windscreen frame, each on a bracket out to the bow.
  for (const [at, side] of [[BOW.gMeter, -1], [BOW.compass, 1]]) {
    solids.add(rounded(0.064, 0.064, 0.024, 0.008), BLACK, at);
    rod(solids, [at[0] + side * 0.02, at[1] + 0.02, at[2] - 0.01], [side * 0.28, at[1] + 0.075, at[2] - 0.02], 0.007, FRAME);
  }
  const [gx, gy, gz] = BOW.gMeter;
  sheet(decals, { left: gx - 0.028, right: gx + 0.028, top: gy + 0.028, bottom: gy - 0.028 }, [gx, gy, gz + 0.0125], [0, 0, 0], (c) => {
    c.fill(gx, gy, 0.056, 0.056, '#0a0b0c');
    c.dial(gx, gy, 0.027, { ticks: [sweep(SCALES.g, -4), sweep(SCALES.g, 10), 27], labels: [-4, -2, 0, 2, 4, 6, 8, 10].map((v) => [sweep(SCALES.g, v), String(v)]), title2: 'G', size: 0.22 });
  });
  const [ix, iy, iz] = BOW.indexer;
  solids.add(rounded(0.026, 0.056, 0.018, 0.005), BLACK, [ix, iy, iz]);
  rod(solids, [ix, iy, iz - 0.006], [-half - 0.006, iy - 0.02, z - 0.006], 0.004, FRAME); // a stub off the HUD's frame
}

// Mirrors along the top of the windscreen bow (dark glass, not working).
export function addA10Mirrors(solids) {
  for (const [x, y, roll] of [[-0.19, 0.245, 0.35], [0, 0.278, 0], [0.19, 0.245, -0.35]]) {
    solids.add(rounded(0.11, 0.032, 0.018, 0.012), BLACK, [x, y, -0.645], [0.2, 0, roll]);
    solids.add(rounded(0.096, 0.022, 0.004, 0.008), 0x55636e, [x, y, -0.635], [0.2, 0, roll]);
  }
}

// The faint tint of the combining glass.
export function createA10HudTint() {
  const { width, height, y, z } = UI.hudGlass;
  const tint = new THREE.Mesh(new THREE.PlaneGeometry(width + 0.004, height), new THREE.MeshBasicMaterial({
    color: 0x86b8a0, transparent: true, opacity: 0.05, depthWrite: false,
  }));
  tint.position.set(0, y, z - 0.001);
  tint.renderOrder = 1;
  return tint;
}
