// The speed brake: one big panel on top of the rear fuselage between the fins, hinged at its
// front edge, that rises when the brake is used. Positions and angle are estimates.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { createSolids, block } from '../cockpit/parts.js';
import { F18 } from './exterior-numbers.js';
import { PAINT } from './shapes.js';
import { deckAt } from './spine.js';

const RAD = Math.PI / 180;
const LIFT = 0.03;  // the closed panel stands this far above the top line

export function createF18SpeedBrake() {
  const { x, z0, z1 } = F18.brake;
  const group = new THREE.Group();
  group.position.y = -COCKPIT.railDrop; // lowered with the rest of the outside
  const paint = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const y0 = deckAt(z0), y1 = deckAt(z1), length = z1 - z0;
  const slope = Math.atan2(y0 - y1, length); // the top line falls towards the back (down is positive about x)

  const floor = createSolids();
  floor.add(block(x * 2, 0.02, length), PAINT.top, [0, (y0 + y1) / 2 + 0.012, (z0 + z1) / 2], [slope, 0, 0]);
  group.add(floor.mesh(paint));

  // The panel is drawn with its hinge at the origin and put there by the mesh.
  const panel = createSolids();
  panel.add(block(x * 2 - 0.04, 0.05, length - 0.04), PAINT.top, [0, 0, length / 2], [slope, 0, 0]);
  const mesh = panel.mesh(paint);
  mesh.position.set(0, y0 + LIFT, z0);
  group.add(mesh);

  const axis = new THREE.Vector3(1, 0, 0);
  // brake: how far the brake is open, 0..1 (surfaces.brake). Rising turns the back edge up.
  function update(brake = 0) {
    mesh.quaternion.setFromAxisAngle(axis, -brake * F18.brake.angle * RAD);
  }
  update(0);
  return { group, update };
}
