// The Su-27's side consoles: their bodies, the sloped panels that run up to the instrument panel,
// and the painted tops and walls with their solid keys, knobs and toggles. Only the switches in
// config/su27-layout.js work: the rest is as in the photos.
import * as THREE from 'three';
import { TOP } from '../config/su27-layout.js';
import { block, cylinder, rounded } from '../cockpit/parts.js';
import { sheet, BLACK, INK } from './panel-kit.js';
import { createKeys, hose } from './hardware.js';
import { buildRightConsole } from './console-right.js';
import { buildLeftConsole } from './console-left.js';
import { buildSu27Walls } from './walls.js';

const BODY = 0x66898d, LIP = 0x86a4a8;
const IN = 0.262, OUT = 0.452; // the console's inner and outer edges, from the middle
const FRONT = -0.6, BACK = 0.3;

export function buildSu27Consoles(solids, atlas) {
  const keys = createKeys(solids, atlas);
  for (const s of [-1, 1]) {
    const mid = s * (IN + OUT) / 2;
    solids.add(block(OUT - IN, 0.41, BACK - FRONT), BODY, [mid, TOP - 0.207, (FRONT + BACK) / 2]);
    // A rounded rail along the inner edge, with its screws, and the aft end of the console.
    solids.add(rounded(0.012, 0.02, BACK - FRONT, 0.005), LIP, [s * (IN - 0.004), TOP - 0.008, (FRONT + BACK) / 2]);
    for (let z = FRONT + 0.04; z < BACK; z += 0.11) solids.add(cylinder(0.004, 0.004, 0.003, 8), 0xc6cccd, [s * (IN - 0.011), TOP - 0.009, z], [0, 0, Math.PI / 2]);
    solids.add(block(0.018, 0.4, 0.62), BODY, [s * 0.468, TOP - 0.19, 0.05]);
    solids.add(block(0.018, 0.27, 1.13), BODY, [s * 0.469, TOP + 0.125, -0.19]);
    // The sloped panel up to the instrument panel.
    solids.add(block(OUT - IN, 0.018, 0.14), BODY, [mid, TOP + 0.05, FRONT - 0.052], [0.77, 0, 0]);
  }
  buildRightConsole(solids, atlas, keys, FRONT, BACK);
  buildLeftConsole(solids, atlas, keys, FRONT, BACK);
  buildSu27Walls(solids, atlas);
  for (const s of [-1, 1]) slope(solids, atlas, s);
  keys.paint();
}

// The painted face of one sloped panel, with its two small gauges.
function slope(solids, atlas, s) {
  const tilt = 0.77, x = s * (IN + OUT) / 2, y = TOP + 0.05, z = FRONT - 0.052;
  const at = [x, y + Math.cos(tilt) * 0.01, z + Math.sin(tilt) * 0.01];
  sheet(atlas, { left: x - 0.092, right: x + 0.092, top: 0.068, bottom: -0.068 }, at, [tilt - Math.PI / 2, 0, 0], (c) => {
    c.panel(x, 0, 0.184, 0.136, null);
    for (const gx of [-0.035, 0.03]) c.dial(x + gx, 0.018, 0.022, { ticks: [225, 495, 27], labels: [[225, '0'], [360, '5'], [495, '10']], size: 0.28 });
    c.plate(s > 0 ? 'ДАВЛЕНИЕ  ВОЗДУХА' : 'АВАР  ТОРМОЖ', x, -0.022, 0.0062);
    for (let i = 0; i < 4; i++) c.lamp(x - 0.056 + i * 0.038, -0.048, 0.028, 0.017, '#232527', String(i + 1));
    c.line([[x - 0.06, 0.05], [x + 0.06, 0.05]], INK, 0.001);
    c.fill(x + s * 0.072, 0.018, 0.012, 0.036, BLACK);
  }, 2000);
  const out = (d, along) => [at[1] + Math.cos(tilt) * d + Math.sin(tilt) * along, at[2] + Math.sin(tilt) * d - Math.cos(tilt) * along];
  for (const gx of [-0.035, 0.03]) {
    const [gy, gz] = out(0.001, 0.018);
    solids.add(new THREE.TorusGeometry(0.023, 0.0027, 6, 22), 0x1b1d1f, [x + gx, gy, gz], [tilt - Math.PI / 2, 0, 0]);
  }
  hose(solids, [[x - s * 0.06, TOP - 0.02, FRONT - 0.03], [x, TOP - 0.09, FRONT - 0.09], [x + s * 0.05, TOP - 0.18, FRONT - 0.12]], 0.012, 0x232526, 12, 20);
}
