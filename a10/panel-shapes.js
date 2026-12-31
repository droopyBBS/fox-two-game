// The raised parts the A-10's front panel, glareshield and HUD frame share: instrument housings with
// a round opening, knobs, toggles (looks only) and push keys with their legend on top.
import * as THREE from 'three';
import { block, cylinder } from '../cockpit/parts.js';
import { PANEL } from '../config/a10-layout.js';
import { sheet, INK } from './panel-kit.js';

export const BEZEL = 0x2c2f33, BUTTON = 0xa9adb0, BLACK = 0x0c0d0e, KNOB = 0x8d9195, CASE = 0x1c1e21,
  YELLOW = 0xd8b21a, RED = 0xb3261c, STRUCTURE = 0x747a7e, KEY = 0x53585d;
const FRONT = [Math.PI / 2, 0, 0]; // turns a cylinder to point out at the pilot

// Flat shape from [x, y] points, `depth` thick, its back face at z.
export function slab(solids, points, z, depth, colour, hole) {
  const shape = new THREE.Shape(points.map((p) => new THREE.Vector2(...p)));
  if (hole) shape.holes.push(new THREE.Path().absarc(...hole, 0, Math.PI * 2, true));
  solids.add(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 10 }), colour, [0, 0, z]);
}

// A square instrument case standing out of the panel, clipped corners, a round opening with a rim,
// and a screw in each corner. The painted face and the needles stay down inside it.
export function housing(solids, [x, y, r], half = r + 0.005, depth = 0.008) {
  const c = half * 0.16;
  slab(solids, [[x - half + c, y - half], [x + half - c, y - half], [x + half, y - half + c], [x + half, y + half - c],
    [x + half - c, y + half], [x - half + c, y + half], [x - half, y + half - c], [x - half, y - half + c]],
  PANEL, depth, CASE, [x, y, r + 0.001]);
  solids.add(new THREE.TorusGeometry(r + 0.0018, 0.0018, 4, 24), BEZEL, [x, y, PANEL + depth]);
  const s = half - 0.0045;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) solids.add(cylinder(0.0026, 0.0026, 0.002, 6), KNOB, [x + sx * s, y + sy * s, PANEL + depth], FRONT);
}

export function knob(solids, x, y, r = 0.008, colour = KNOB, z = PANEL, depth = 0.016) {
  solids.add(cylinder(r, r * 1.12, depth, 12), colour, [x, y, z + depth / 2], FRONT);
}

// A toggle switch, tipped up. paddle: the big flat-ended levers of the armament panel.
export function toggle(solids, x, y, { paddle = false, z = PANEL } = {}) {
  const long = paddle ? 0.022 : 0.015;
  solids.add(cylinder(0.0048, 0.0056, 0.004, 8), BEZEL, [x, y, z + 0.002], FRONT);
  solids.add(cylinder(0.0022, 0.0028, long, 6), BUTTON, [x, y + long * 0.22, z + long * 0.46], [1.1, 0, 0]);
  if (paddle) solids.add(block(0.0075, 0.012, 0.006), BUTTON, [x, y + long * 0.45, z + long * 0.9], [-0.47, 0, 0]);
}

// A square push key, `rise` out from z, with its legend painted on the cap.
export function key(solids, decals, x, y, z, w, h, label = '', { size = h * 0.55, face = '#4b5055', rise = 0.005 } = {}) {
  solids.add(block(w, h, rise), KEY, [x, y, z + rise / 2]);
  const area = { left: -w * 0.43, right: w * 0.43, top: h * 0.41, bottom: -h * 0.41 };
  sheet(decals, area, [x, y, z + rise + 0.0002], [0, 0, 0], (c) => {
    c.fill(0, 0, w, h, face);
    const lines = label.split(' ');
    lines.forEach((line, i) => c.text(line, 0, ((lines.length - 1) / 2 - i) * size * 1.05, size, INK));
  });
}
