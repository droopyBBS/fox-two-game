// The part of the canopy that opens: the glass, the arch behind the seat and the glass's own
// lower rim. It swings up about a hinge at the back of the rear glass.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { createSolids } from './parts.js';
import { buildCanopyFrame } from './canopy.js';
import { createCanopyGlass } from './canopy-glass.js';

const OPEN = 0.42; // radians
const HINGE = new THREE.Vector3(0, -0.19 - COCKPIT.railDrop, 2.2);

export function createCanopyHood() {
  const group = new THREE.Group(); // turns about the hinge
  group.position.copy(HINGE);
  const hood = new THREE.Group();  // back in cockpit coordinates
  hood.position.copy(HINGE).negate();
  group.add(hood);

  const frame = createSolids();
  buildCanopyFrame(frame);
  const mesh = frame.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  mesh.position.y = -COCKPIT.railDrop;
  hood.add(mesh, createCanopyGlass());

  // open: 0 latched shut, 1 fully open.
  const set = (open) => { group.rotation.x = OPEN * open; };
  return { group, set };
}
