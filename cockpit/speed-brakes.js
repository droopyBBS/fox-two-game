// The speed brakes: on each side of the rear fuselage, an upper and a lower panel that split open
// outwards like jaws when the brake is used (viewed from behind they make an X). Each turns about a
// fore-and-aft line along its outer edge. Only the player's jet has them, and only the outside
// view can see them. Positions and angles are estimates.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { SURFACES } from '../config/surfaces.js';
import { createSolids } from './parts.js';
import { PAINT, skin } from './exterior-shapes.js';
import { BELLY } from './exterior-body.js';

const RAD = Math.PI / 180;
const Z0 = 8.0, Z1 = 9.1;            // the panels run from here to here, metres behind the eye
const LIFT = 0.012;                  // they stand this far outside the skin, so they do not flicker with it
const RECESS = 0.004;                // the dark floor under them
// Angles round the tail from the top (0) to the side (pi/2) and the bottom (pi): [hinge edge, free edge].
const UPPER = [0.9, 1.5], LOWER = [2.3, 1.65];

// The oval of the rear fuselage at z, taken from the last two stations of BELLY.
function ring(z, angle, side, lift) {
  const [a, b] = BELLY.slice(-2), f = (z - a[0]) / (b[0] - a[0]);
  const [half, top, bottom] = [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * f);
  return [side * (half + lift) * Math.sin(angle), (top + bottom) / 2 + Math.cos(angle) * ((top - bottom) / 2 + lift), z];
}

// A strip of the skin between two angles; the hinge is at its first angle.
function strip(side, [from, to], lift) {
  return skin(Array.from({ length: 5 }, (_, i) => {
    const z = Z0 + (Z1 - Z0) * (i / 4);
    return Array.from({ length: 6 }, (_, j) => ring(z, from + (to - from) * (j / 5), side, lift));
  }));
}

// For jets whose brakes never open (the other F-16s): the panels shut, with their dark join lines.
export function addFixedSpeedBrakes(solids) {
  for (const side of [-1, 1]) {
    for (const angles of [UPPER, LOWER]) {
      solids.add(strip(side, angles, LIFT), PAINT.side);
    }
  }
}

export function createSpeedBrakes() {
  const group = new THREE.Group();
  group.position.y = -COCKPIT.railDrop; // lowered with the rest of the outside
  const paint = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const panels = [];
  for (const side of [-1, 1]) {
    for (const [angles, sign] of [[UPPER, 1], [LOWER, -1]]) {
      const hinge = new THREE.Vector3(...ring((Z0 + Z1) / 2, angles[0], side, LIFT));
      const solids = createSolids();
      solids.add(strip(side, angles, LIFT), PAINT.side, undefined, undefined, new THREE.Matrix4().makeTranslation(-hinge.x, -hinge.y, -hinge.z));
      const mesh = solids.mesh(paint);
      mesh.position.copy(hinge);
      group.add(mesh);
      panels.push({ mesh, turn: side * sign }); // the right upper panel opens one way, the others mirror it
    }
    const floor = createSolids();
    for (const angles of [UPPER, LOWER]) floor.add(strip(side, angles, RECESS), PAINT.inside);
    group.add(floor.mesh(paint));
  }
  const axis = new THREE.Vector3(0, 0, 1);
  // brake: how far the brake is open, 0..1 (surfaces.brake).
  function update(brake = 0) {
    for (const { mesh, turn } of panels) mesh.quaternion.setFromAxisAngle(axis, turn * brake * SURFACES.brakeAngle * RAD);
  }
  return { group, update };
}
