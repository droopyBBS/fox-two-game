// Shapes shared by the parts of the Hornet's outside: paint, a fuselage ring that can be open at the
// top, smoothing, and a rod between two points.
import * as THREE from 'three';
import { skin, smooth } from '../cockpit/exterior-shapes.js';
import { F18 } from './exterior-numbers.js';

export const PAINT = F18.paint;
export { skin, smooth };

const power = (v, n) => Math.sign(v) * Math.abs(v) ** (2 / n);

// A ring round a fuselage section: [x, y] points from the right edge of the top gap, down the
// right side, under the belly and up the left side. gap is the half width left open at the top.
export function ring(cx, half, top, bottom, n, gap, sides) {
  const a0 = Math.asin(Math.min(1, (gap / half) ** (n / 2)));
  return Array.from({ length: sides + 1 }, (_, i) => {
    const a = a0 + (Math.PI * 2 - 2 * a0) * (i / sides);
    return [cx + power(Math.sin(a), n) * half, (top + bottom) / 2 + power(Math.cos(a), n) * (top - bottom) / 2];
  });
}

// Rows [z, ...numbers] smoothed without letting z overshoot between close stations.
export function smoothRows(list, steps = 4) {
  const rows = smooth(list.map((r, i) => [i, ...r.slice(1)]), steps);
  return rows.map(([i, ...rest]) => {
    const k = Math.min(list.length - 2, Math.floor(i + 1e-9)), f = i - k;
    return [list[k][0] + (list[k + 1][0] - list[k][0]) * f, ...rest];
  });
}

// A round rod from one point to another.
export function rod(solids, a, b, radius, colour, sides = 8) {
  const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b);
  const mid = from.clone().add(to).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
  const e = new THREE.Euler().setFromQuaternion(q);
  solids.add(new THREE.CylinderGeometry(radius, radius, from.distanceTo(to), sides), colour, mid.toArray(), [e.x, e.y, e.z]);
}
