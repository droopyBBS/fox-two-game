// The part of the canopy that opens: the bubble glass, its rails and the arch behind the seat.
// The Hornet's canopy lifts up and back on a hinge at its rear end.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { createSolids } from '../cockpit/parts.js';
import { buildF18CanopyFrame } from './canopy.js';
import { createF18BubbleGlass } from './canopy-glass.js';
import { CANOPY } from './cockpit-numbers.js';

const HINGE = new THREE.Vector3(0, CANOPY.hingeY - COCKPIT.railDrop, CANOPY.hingeZ);

export function createF18CanopyHood() {
  const group = new THREE.Group(); // turns about the hinge
  group.position.copy(HINGE);
  const hood = new THREE.Group();  // back in cockpit coordinates
  hood.position.copy(HINGE).negate();
  group.add(hood);

  const frame = createSolids();
  buildF18CanopyFrame(frame);
  const mesh = frame.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  mesh.position.y = -COCKPIT.railDrop;
  hood.add(mesh, createF18BubbleGlass());

  // open: 0 latched shut, 1 fully open.
  const set = (open) => { group.rotation.x = CANOPY.openAngle * open; };
  return { group, set };
}
