// A flat webbing strap laid through a list of points, its width across the cockpit.
import * as THREE from 'three';
import { block } from '../cockpit/parts.js';

const AHEAD = new THREE.Vector3(0, 0, 1);

export function strap(solids, points, width, colour, thick = 0.007) {
  const turn = new THREE.Quaternion(), euler = new THREE.Euler();
  for (let i = 1; i < points.length; i++) {
    const a = new THREE.Vector3(...points[i - 1]), b = new THREE.Vector3(...points[i]);
    const way = b.clone().sub(a);
    euler.setFromQuaternion(turn.setFromUnitVectors(AHEAD, way.clone().normalize()));
    solids.add(block(width, thick, way.length() + thick), colour, a.add(b).multiplyScalar(0.5).toArray(), [euler.x, euler.y, euler.z]);
  }
}
