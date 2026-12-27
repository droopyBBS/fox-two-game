// The speed brake: one big panel on top of the rear fuselage between the fins, hinged at its
// front edge, that rises when the brake is used. It follows the curve of the back, so it lies flush
// when shut. Positions and angle are estimates.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { createSolids } from '../cockpit/parts.js';
import { F18 } from './exterior-numbers.js';
import { PAINT, skin } from './shapes.js';
import { surfaceAt } from './spine.js';

const RAD = Math.PI / 180;
const LIFT = 0.008; // the shut panel stands this far above the skin

export function createF18SpeedBrake() {
  const { x, z0, z1 } = F18.brake;
  const group = new THREE.Group();
  group.position.y = -COCKPIT.railDrop; // lowered with the rest of the outside
  const paint = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });

  // A sheet over the back, `half` wide each side of the middle and `lift` above it.
  const sheet = (half, from, to, lift, at = [0, 0]) => skin(Array.from({ length: 9 }, (_, i) => {
    const z = from + (to - from) * (i / 8);
    return Array.from({ length: 13 }, (_, j) => {
      const px = -half + 2 * half * (j / 12);
      return [px, surfaceAt(px, z) + lift - at[0], z - at[1]];
    });
  }));

  // The bay underneath, seen once the panel is up.
  const floor = createSolids();
  floor.add(sheet(x, z0, z1, 0.002), PAINT.duct);
  group.add(floor.mesh(paint));

  // The panel is drawn with its hinge at the origin and put there by the mesh.
  const y0 = surfaceAt(0, z0), at = [y0, z0];
  const panel = createSolids();
  panel.add(sheet(x, z0, z1, LIFT, at), PAINT.top);
  panel.add(sheet(x - 0.025, z0 + 0.04, z1 - 0.025, LIFT + 0.002, at), PAINT.side);
  const mesh = panel.mesh(paint);
  mesh.position.set(0, y0, z0);
  group.add(mesh);

  const axis = new THREE.Vector3(1, 0, 0);
  // brake: how far the brake is open, 0..1 (surfaces.brake). Rising turns the back edge up.
  function update(brake = 0) {
    mesh.quaternion.setFromAxisAngle(axis, -brake * F18.brake.angle * RAD);
  }
  update(0);
  return { group, update };
}
