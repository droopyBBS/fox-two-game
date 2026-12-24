// The ATFLIR targeting pod on station 4, against the left fuselage cheek under the intake: a slim
// grey body with the faceted sensor head and its window at the nose. Drawn from F/A-18C photos; sizes
// are estimates. y is before the outside is lowered by COCKPIT.railDrop.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';

const X = -1.12, Y = -1.62, NOSE = 3.7, LENGTH = 1.85, RADIUS = 0.17;

export function createF18Pod() {
  const group = new THREE.Group();
  group.position.y = -COCKPIT.railDrop;
  const body = new THREE.MeshLambertMaterial({ color: 0x9096a0 });
  const dark = new THREE.MeshLambertMaterial({ color: 0x1f2226 });
  const add = (geometry, material, x, y, z, turn = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.x = turn;
    group.add(mesh);
  };
  const along = Math.PI / 2;
  add(new THREE.CylinderGeometry(RADIUS, RADIUS, LENGTH - 0.4, 14), body, X, Y, NOSE + 0.4 + (LENGTH - 0.4) / 2, along);
  add(new THREE.CylinderGeometry(RADIUS * 0.5, RADIUS, 0.35, 14), body, X, Y, NOSE + LENGTH + 0.17, along);
  add(new THREE.CylinderGeometry(RADIUS * 0.95, RADIUS * 0.7, 0.34, 8), body, X, Y - 0.02, NOSE + 0.2, along); // the faceted head
  add(new THREE.BoxGeometry(0.15, 0.13, 0.05), dark, X - 0.01, Y - 0.03, NOSE + 0.04);
  add(new THREE.BoxGeometry(0.16, 0.16, 1.1), body, X + 0.1, Y + RADIUS + 0.04, NOSE + 1.05); // into the fuselage
  return group;
}
