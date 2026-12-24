// Small shape tools for the A-10's outside: a fuselage ring, a lathe along z, a rod, and a list of
// rows read between the given ones. Geometry only.
import * as THREE from 'three';
import { skin } from '../cockpit/exterior-shapes.js';

export { skin };

const pow = (v, n) => Math.sign(v) * Math.abs(v) ** (2 / n);

// A ring round a fuselage section: [x, y, z] points from the right edge of the top gap, down the
// right side, under the belly and up the left side. gap: half width left open at the top.
export function ring([z, half, top, bottom, n], gap, sides = 28) {
  const a0 = Math.asin(Math.min(1, (gap / half) ** (n / 2)));
  return Array.from({ length: sides + 1 }, (_, i) => {
    const a = a0 + (Math.PI * 2 - 2 * a0) * (i / sides);
    return [pow(Math.sin(a), n) * half, (top + bottom) / 2 + pow(Math.cos(a), n) * (top - bottom) / 2, z];
  });
}

// A round body along z at [x, y]: rows of [z, radius].
export function lathe(rows, x, y, sides = 24) {
  return skin(rows.map(([z, r]) => Array.from({ length: sides + 1 }, (_, i) => {
    const a = (i / sides) * Math.PI * 2;
    return [x + Math.sin(a) * r, y + Math.cos(a) * r, z];
  })));
}

// A round rod from one point to another.
export function rod(solids, a, b, radius, colour, sides = 8) {
  const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b);
  const mid = from.clone().add(to).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
  const e = new THREE.Euler().setFromQuaternion(q);
  solids.add(new THREE.CylinderGeometry(radius, radius, from.distanceTo(to), sides), colour, mid.toArray(), [e.x, e.y, e.z]);
}

// The values of a row list (first column rising) at a given first value.
export function between(rows, v) {
  const above = rows.findIndex((r) => r[0] > v);
  const i = above < 0 ? rows.length - 2 : Math.max(0, above - 1);
  const a = rows[i], b = rows[i + 1];
  const f = (v - a[0]) / (b[0] - a[0]);
  return a.map((value, k) => value + (b[k] - value) * f);
}
