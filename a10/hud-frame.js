// The A-10's HUD (the glass in its open black truss on the glareshield) and what is bolted to it:
// the G meter and standby compass boxes at its top corners, the angle-of-attack indexer under the
// G meter. The refuelling lights under the compass are refuel-lights.js. The glass is where the
// symbols are drawn (UI.hudGlass, shared by every jet); nothing here comes inside it.
import * as THREE from 'three';
import { UI } from '../config/ui.js';
import { BOW, HUD_TRUSS, PANEL } from '../config/a10-layout.js';
import { block, cylinder, rounded } from '../cockpit/parts.js';
import { rod } from './shapes.js';
import { sheet } from './panel-kit.js';
import { SCALES, sweep } from './dials.js';

const FRAME = 0x2e3236, BLACK = 0x0d0e0f, METAL = 0x6c7175;

// One side's truss: two raked struts that open upward, zigzag bracing between them, and the post
// along the glass's edge.
function side(solids, s, half, low, high) {
  const { front, aft, top } = HUD_TRUSS, z = UI.hudGlass.z;
  const mirror = ([x, y, depth]) => [s * x, y, depth];
  const [f, a, t] = [front, aft, top].map(mirror);
  const at = (from, to, k) => from.map((v, i) => v + (to[i] - v) * k);
  rod(solids, f, t, 0.0062, FRAME, 4);
  rod(solids, a, t, 0.0055, FRAME, 4);
  const points = [at(a, t, 0.04), at(f, t, 0.24), at(a, t, 0.36), at(f, t, 0.54), at(a, t, 0.64), at(f, t, 0.8)];
  for (let i = 1; i < points.length; i++) rod(solids, points[i - 1], points[i], 0.0028, FRAME, 4);
  // The glass's edge post, tied to the struts at the bottom, middle and top.
  const x = s * (half + 0.004);
  solids.add(block(0.007, high - low + 0.01, 0.012), FRAME, [x, (high + low) / 2, z - 0.005]);
  for (const k of [0.04, 0.5, 1]) {
    const y = low + (high - low) * k;
    rod(solids, [x, y, z - 0.005], at(a, t, (y - a[1]) / (t[1] - a[1])), 0.0032, FRAME, 4);
    solids.add(cylinder(0.0038, 0.0038, 0.01, 6), METAL, [x, y, z + 0.001], [Math.PI / 2, 0, 0]);
  }
  solids.add(block(0.022, 0.02, 0.12), FRAME, [s * aft[0], aft[1], (aft[2] + front[2]) / 2]); // the foot on the glareshield
}

export function buildA10HudFrame(solids, decals) {
  const { width, height, y, z } = UI.hudGlass;
  const half = width / 2, low = y - height / 2, high = y + height / 2;
  // The projector housing rising behind the keypad, its lens and the collar round it.
  solids.add(rounded(0.2, 0.05, 0.11, 0.012), FRAME, [0, -0.29, PANEL - 0.062]);
  solids.add(cylinder(0.05, 0.055, 0.012, 24), 0x2a3a4a, [0, -0.262, PANEL - 0.07]);
  solids.add(new THREE.TorusGeometry(0.052, 0.006, 5, 24), METAL, [0, -0.257, PANEL - 0.07], [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) side(solids, s, half, low, high);
  solids.add(block(width + 0.014, 0.0065, 0.014), FRAME, [0, high + 0.0045, z - 0.005]); // top edge
  solids.add(block(width + 0.014, 0.007, 0.012), FRAME, [0, low - 0.0045, z - 0.006]);

  // The G meter and standby compass boxes, each hung from the windscreen arch as well.
  const [bw, bh, bd] = BOW.box;
  for (const [at, s] of [[BOW.gMeter, -1], [BOW.compass, 1]]) {
    solids.add(rounded(bw, bh, bd, 0.007), BLACK, at);
    solids.add(rounded(bw * 0.7, bh * 0.7, 0.02, 0.005), FRAME, [at[0], at[1], at[2] - bd / 2 - 0.008]);
    solids.add(block(0.022, 0.012, 0.022), FRAME, [s * HUD_TRUSS.top[0], at[1] - 0.012, at[2]]);
    rod(solids, [at[0] + s * 0.012, at[1] + bh / 2 - 0.004, at[2] - 0.008], [s * HUD_TRUSS.arch[0], HUD_TRUSS.arch[1], HUD_TRUSS.arch[2]], 0.0075, FRAME, 6);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      solids.add(cylinder(0.0026, 0.0026, 0.002, 6), METAL, [at[0] + sx * (bw / 2 - 0.0065), at[1] + sy * (bh / 2 - 0.0065), at[2] + bd / 2], [Math.PI / 2, 0, 0]);
    }
  }
  const [gx, gy, gz] = BOW.gMeter, face = gz + bd / 2 + 0.0004, r = BOW.dial;
  sheet(decals, { left: gx - r, right: gx + r, top: gy + r, bottom: gy - r }, [gx, gy, face], [0, 0, 0], (c) => {
    c.fill(gx, gy, r * 2, r * 2, '#0d0e0f');
    c.dial(gx, gy, r, { ticks: [sweep(SCALES.g, -4), sweep(SCALES.g, 10), 27], labels: [-4, -2, 0, 2, 4, 6, 8, 10].map((v) => [sweep(SCALES.g, v), String(v)]), title2: 'G', size: 0.22 });
  });
  const [cx, cy, cz] = BOW.compass;
  solids.add(new THREE.TorusGeometry(r, 0.0022, 4, 24), FRAME, [cx, cy, cz + bd / 2]);

  // The indexer's hooded box.
  const [ix, iy, iz] = BOW.indexer;
  solids.add(rounded(0.03, 0.05, 0.022, 0.005), BLACK, [ix, iy, iz]);
  for (const s of [-1, 1]) solids.add(block(0.003, 0.05, 0.016), BLACK, [ix + s * 0.0175, iy, iz + 0.016], [0, s * 0.35, 0]);
  solids.add(block(0.038, 0.003, 0.018), BLACK, [ix, iy + 0.027, iz + 0.015]);
  rod(solids, [ix, iy + 0.02, iz - 0.008], [gx, gy - bh / 2 + 0.004, gz - 0.008], 0.006, FRAME, 6);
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
