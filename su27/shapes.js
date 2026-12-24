// Shape tools for the Su-27's outside: lofted sections, a round body, and the blue camouflage.
// Geometry only.
import * as THREE from 'three';
import { skin } from '../cockpit/exterior-shapes.js';
import { SU27 } from '../config/su27-model.js';

export { skin };

const pow = (v, n) => Math.sign(v) * Math.abs(v) ** (2 / n);

// A ring round a section: from the right edge of the top gap, down the right side, under and up
// the left. gap: half width left open at the top. x0: the ring's middle.
export function ring([z, half, top, bottom, n = 2], gap = 0, x0 = 0, sides = 32) {
  const a0 = gap ? Math.asin(Math.min(1, (gap / half) ** (n / 2))) : 0;
  return Array.from({ length: sides + 1 }, (_, i) => {
    const a = a0 + (Math.PI * 2 - 2 * a0) * (i / sides);
    return [x0 + pow(Math.sin(a), n) * half, (top + bottom) / 2 + pow(Math.cos(a), n) * (top - bottom) / 2, z];
  });
}

// A round body along z at [x, y]: rows of [z, radius].
export const lathe = (rows, x, y, sides = 20) => skin(rows.map(([z, r]) => ring([z, r, y + r, y - r, 2], 0, x, sides)));

// Cuts the triangles of a painted surface small and gives each the colour of the camouflage patch
// its middle falls in. Only triangles painted SU27.paint.top are touched.
export function camouflage(geometry, shift = [0, 0, 0]) {
  const base = new THREE.Color(SU27.paint.top);
  const blues = SU27.paint.camo.map((c) => new THREE.Color(c));
  const from = ['position', 'normal', 'color'].map((n) => geometry.attributes[n]);
  const out = [[], [], []];
  const corner = (i) => from.map((a) => [a.getX(i), a.getY(i), a.getZ(i)]);
  const middle = (a, b) => a.map((list, k) => list.map((v, j) => (v + b[k][j]) / 2));
  const push = (tri, colour) => tri.forEach((c) => {
    out[0].push(...c[0]); out[1].push(...c[1]); out[2].push(...colour);
  });
  const far = (a, b) => Math.hypot(a[0][0] - b[0][0], a[0][1] - b[0][1], a[0][2] - b[0][2]);
  function cut(tri, depth) {
    const [a, b, c] = tri;
    const lengths = [far(a, b), far(b, c), far(c, a)];
    const longest = Math.max(...lengths);
    if (longest > 0.4 && depth < 12) { // halve the longest side
      const k = lengths.indexOf(longest);
      const p = tri[k], q = tri[(k + 1) % 3], r = tri[(k + 2) % 3];
      const m = middle(p, q);
      cut([p, m, r], depth + 1);
      cut([m, q, r], depth + 1);
      return;
    }
    const x = (a[0][0] + b[0][0] + c[0][0]) / 3 + shift[0], z = (a[0][2] + b[0][2] + c[0][2]) / 3 + shift[2];
    // Two sets of broad wavy patches.
    const one = Math.sin(x * 0.9 + 1.7 * Math.sin(z * 0.45)) + Math.sin(z * 0.62 - x * 0.35 + 1.1);
    const two = Math.sin(x * 0.55 - 2.1 + 1.3 * Math.sin(z * 0.7)) + Math.sin(z * 0.41 + x * 0.5 - 0.6);
    const paint = two > 1.05 ? blues[1] : one > 0.6 ? blues[0] : base;
    push(tri, [paint.r, paint.g, paint.b]);
  }
  for (let i = 0; i < from[0].count; i += 3) {
    const tri = [corner(i), corner(i + 1), corner(i + 2)];
    const [r, g, b] = tri[0][2];
    if (Math.abs(r - base.r) + Math.abs(g - base.g) + Math.abs(b - base.b) < 0.002) cut(tri, 0);
    else tri.forEach((c) => c.forEach((v, k) => out[k].push(...v)));
  }
  const done = new THREE.BufferGeometry();
  ['position', 'normal', 'color'].forEach((n, k) => done.setAttribute(n, new THREE.Float32BufferAttribute(out[k], 3)));
  return done;
}

// A flat five-pointed star with a light edge, lying in the x-z plane (normal up).
export function star(solids, radius, position, rotation) {
  for (const [r, colour, lift] of [[radius * 1.22, SU27.paint.starEdge, 0], [radius, SU27.paint.star, 0.004]]) {
    const shape = new THREE.Shape(Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2, d = i % 2 ? r * 0.4 : r;
      return new THREE.Vector2(Math.sin(a) * d, Math.cos(a) * d);
    }));
    const g = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, lift, 0);
    solids.add(g, colour, position, rotation);
  }
}
