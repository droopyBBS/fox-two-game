// The targeting pod (LITENING) on station 10, under the right wing: its pylon, the grey body, the dark
// sensor ball at the nose and the glass. Drawn from the A-10C photos; sizes are estimates. y is before
// the outside is lowered by COCKPIT.railDrop.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';

const X = 5.6, Y = -1.98, NOSE = 3.0, LENGTH = 2.2, RADIUS = 0.2;

export function createA10Pod() {
  const group = new THREE.Group();
  group.position.y = -COCKPIT.railDrop;
  const body = new THREE.MeshLambertMaterial({ color: 0x8a9097 });
  const dark = new THREE.MeshLambertMaterial({ color: 0x23272b });
  const add = (geometry, material, x, y, z, turn = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.x = turn;
    group.add(mesh);
  };
  const along = Math.PI / 2; // a cylinder lying nose to tail
  add(new THREE.CylinderGeometry(RADIUS, RADIUS, LENGTH - 0.45, 16), body, X, Y, NOSE + 0.45 + (LENGTH - 0.45) / 2, along);
  add(new THREE.CylinderGeometry(RADIUS * 0.62, RADIUS, 0.3, 16), body, X, Y, NOSE + LENGTH + 0.15, along);
  add(new THREE.CylinderGeometry(RADIUS * 0.92, RADIUS * 0.92, 0.24, 16), dark, X, Y, NOSE + 0.33, along);
  add(new THREE.SphereGeometry(RADIUS * 0.9, 16, 12), body, X, Y, NOSE + 0.2);
  add(new THREE.BoxGeometry(0.17, 0.12, 0.04), dark, X, Y - 0.01, NOSE + 0.02);
  add(new THREE.BoxGeometry(0.1, 0.24, 1.0), body, X, Y + RADIUS + 0.09, NOSE + 1.3); // up to the wing
  return group;
}
