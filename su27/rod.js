// A round rod from one point to another, added to a set of solids.
import * as THREE from 'three';

export function rod(solids, a, b, radius, colour, sides = 8) {
  const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b);
  const mid = from.clone().add(to).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
  const e = new THREE.Euler().setFromQuaternion(q);
  solids.add(new THREE.CylinderGeometry(radius, radius, from.distanceTo(to), sides), colour, mid.toArray(), [e.x, e.y, e.z]);
}
