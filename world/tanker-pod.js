// The boom operator's station under the tail: a blister with a wide sloping window that looks back
// and down, the operator lying behind it. The glass is returned apart (it is see-through).
import * as THREE from 'three';
import { TANKER_MODEL as M } from '../config/tanker-model.js';
import { loft, solid, panel, bar } from './tanker-geo.js';
import { section } from './tanker-body.js';

// The window: bottom edge forward and low, top edge aft and high.
const SILL = { z: -1.62, y: -1.12, half: 0.72 }, BROW = { z: -0.55, y: -0.2, half: 0.98 };

// The blister's outline at one station, from the left side under to the right.
const outline = (half, low, z) => Array.from({ length: 13 }, (_, i) => {
  const a = (i / 12) * Math.PI, s = Math.sin(a), c = Math.cos(a);
  return [-Math.sign(c) * Math.abs(c) ** 0.6 * half, 0.25 + (low - 0.25) * s ** 0.6, z];
});
const MOUTH = 1.07; // half width where it opens into the window

function blister() {
  const rings = [];
  const from = -5.2, to = SILL.z;
  for (let k = 0; k <= 10; k++) {
    const t = k / 10, z = from + (to - from) * t, full = Math.sin((Math.PI / 2) * t) ** 0.8;
    const { bottom } = section(z);
    const half = 0.35 + (MOUTH - 0.35) * full, low = bottom - 0.04 + (SILL.y - bottom + 0.04) * full;
    rings.push(outline(half, low, z));
  }
  return loft(rings, { hex: M.paint.grey });
}

export function buildPod() {
  const parts = [blister()];
  const { dark, grey, metal, black } = M.paint;
  const corner = (edge, side) => [side * edge.half, edge.y, edge.z];
  const mouth = outline(MOUTH, SILL.y, SILL.z);
  // The cheeks beside the window, filling the mouth out to its rounded edge.
  parts.push(panel([corner(BROW, -1), ...mouth.slice(0, 4), corner(SILL, -1)], grey));
  parts.push(panel([corner(BROW, 1), corner(SILL, 1), ...mouth.slice(9)], grey));
  parts.push(panel([corner(BROW, -1), [-1.02, -0.47, SILL.z + 0.02], [1.02, -0.47, SILL.z + 0.02], corner(BROW, 1)], black)); // the ceiling
  // Inside: a dark back wall and floor, and the lit edges of the operator's panels.
  parts.push(panel([[-0.68, -1.04, SILL.z + 0.02], [0.68, -1.04, SILL.z + 0.02], [0.98, -0.47, SILL.z + 0.02], [-0.98, -0.47, SILL.z + 0.02]], black));
  for (const side of [-1, 1]) {
    parts.push(solid(new THREE.BoxGeometry(0.32, 0.22, 0.05), dark, [side * 0.52, -0.6, -1.5], [-0.5, side * 0.3, 0]));
    for (let k = 0; k < 3; k++) parts.push(solid(new THREE.BoxGeometry(0.04, 0.03, 0.02), [0x38d060, 0xd0a030, 0xc0c8d0][k], [side * (0.44 + k * 0.08), -0.56, -1.46]));
  }
  // The frame round the glass, and the rubbing strip under it.
  const edges = [[corner(SILL, -1), corner(SILL, 1)], [corner(SILL, 1), corner(BROW, 1)], [corner(BROW, 1), corner(BROW, -1)], [corner(BROW, -1), corner(SILL, -1)]];
  for (const [a, b] of edges) parts.push(bar(a, b, 0.05, metal, 8));
  // The operator, lying on the couch: helmet, dark visor, mask and boom, shoulders, a hand on the stick.
  const head = [0.04, -0.6, -1.2];
  parts.push(solid(new THREE.SphereGeometry(0.17, 14, 10), 0xb9bdc0, head));
  parts.push(solid(new THREE.SphereGeometry(0.13, 12, 8), 0x0c1016, [head[0], head[1] - 0.04, head[2] + 0.085]));
  parts.push(solid(new THREE.SphereGeometry(0.065, 8, 6), 0x9a6e54, [head[0], head[1] - 0.135, head[2] + 0.11]));
  parts.push(solid(new THREE.CapsuleGeometry(0.17, 0.42, 4, 10), 0x4d5540, [head[0], -0.76, -1.36], [0, 0, Math.PI / 2]));
  parts.push(bar([-0.26, -0.76, -1.34], [-0.34, -0.86, -1.14], 0.055, 0x4d5540));
  parts.push(solid(new THREE.SphereGeometry(0.052, 8, 6), 0x22251e, [-0.34, -0.86, -1.13]));
  parts.push(bar([-0.34, -0.96, -1.13], [-0.34, -0.86, -1.13], 0.015, metal));

  const glass = new THREE.BufferGeometry();
  const q = [corner(SILL, -1), corner(SILL, 1), corner(BROW, 1), corner(BROW, -1)];
  glass.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap((i) => q[i]), 3));
  return { parts, glass };
}
