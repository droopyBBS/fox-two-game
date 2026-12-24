// The wheel bays and their doors, curved to sit flush on the belly. The fuselage is not cut
// open: each bay is detail laid on its surface, hidden by the doors until they open.
import * as THREE from 'three';
import { COLORS as C, createSolids } from './parts.js';
import { PAINT, skin, smooth } from './exterior-shapes.js';
import { BELLY, INTAKE } from './exterior-body.js';

const WELL = 0xd5d8c8, RIB = 0x8e9385, SHADOW = 0x3a3d36;
const BODIES = [smooth(BELLY), smooth(INTAKE)];

// Height of the underside of the jet at (x, z).
function underside(x, z) {
  let lowest = Infinity;
  for (const rows of BODIES) {
    const i = rows.findIndex((row) => row[0] >= z);
    if (i < 1) continue;
    const a = rows[i - 1], b = rows[i], f = (z - a[0]) / (b[0] - a[0]);
    const [half, top, bottom] = [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * f);
    if (Math.abs(x) >= half) continue;
    lowest = Math.min(lowest, (top + bottom) / 2 - ((top - bottom) / 2) * Math.sqrt(1 - (x / half) ** 2));
  }
  return lowest;
}

// A patch following the underside, standing `proud` metres off it.
function patch(x0, x1, z0, z1, proud) {
  const steps = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);
  return skin(steps(10).map((v) => steps(10).map((u) => {
    const x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * v;
    return [x, underside(x, z) - proud, z];
  })));
}

// The inside of a bay: pale paint, a deeper pocket, ribs across and pipes along.
function well(solids, x0, x1, z0, z1) {
  const w = x1 - x0, long = z1 - z0;
  solids.add(patch(x0, x1, z0, z1, 0.012), WELL);
  solids.add(patch(x0 + w * 0.3, x0 + w * 0.7, z0 + long * 0.15, z0 + long * 0.85, 0.016), SHADOW);
  for (let i = 1; i < 6; i++) {
    const z = z0 + (long * i) / 6;
    solids.add(patch(x0, x1, z - 0.015, z + 0.015, 0.02), RIB);
  }
  for (const [at, wide, color] of [[0.12, 0.03, C.metal], [0.2, 0.012, PAINT.yellow], [0.8, 0.012, PAINT.red], [0.88, 0.035, C.metal]]) {
    solids.add(patch(x0 + w * at, x0 + w * at + wide, z0 + 0.04, z1 - 0.04, 0.024), color);
  }
}

// [x of the hinge edge, x of the free edge, front, back]
const DOORS = [
  [-0.23, 0, 0.2, 1.2], [0.23, 0, 0.2, 1.2],         // nose: a pair opening from the middle
  [-0.05, -0.76, 4.2, 5.55], [0.05, 0.76, 4.2, 5.55], // main: hinged along the keel
];
const OPEN = 1.65; // radians

export function createBays(material) {
  const group = new THREE.Group();
  const inside = createSolids();
  well(inside, -0.23, 0.23, 0.2, 1.2);
  for (const side of [-1, 1]) well(inside, Math.min(side * 0.05, side * 0.76), Math.max(side * 0.05, side * 0.76), 4.2, 5.55);
  const lit = material.clone(); // a little self-lit, or the shade under the jet hides it
  lit.emissive.set(0x3c3e36);
  group.add(inside.mesh(lit));

  const doors = DOORS.map(([hinge, free, z0, z1]) => {
    const solids = createSolids();
    const at = [-hinge, -underside(hinge, (z0 + z1) / 2), 0]; // build around the hinge line
    solids.add(patch(hinge, free, z0, z1, 0.038), PAINT.belly, at);
    solids.add(patch(hinge, free, z0, z1, 0.03), WELL, at);
    solids.add(patch(hinge, free, z0 + 0.1, z0 + 0.14, 0.026), RIB, at);
    solids.add(patch(hinge, free, z1 - 0.14, z1 - 0.1, 0.026), RIB, at);
    const door = solids.mesh(material);
    door.position.set(-at[0], -at[1], 0);
    group.add(door);
    return { door, turn: -Math.sign(free - hinge) };
  });

  // open: 0 closed, 1 fully open.
  function update(open) {
    for (const { door, turn } of doors) door.rotation.z = turn * OPEN * open;
  }
  return { group, update };
}
