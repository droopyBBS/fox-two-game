// Shapes for the A-10's glazing: points on a canopy arch, and frame members with a painted outside
// and a black inside. Geometry only.
import * as THREE from 'three';
import { A10_CANOPY as C } from '../config/a10-canopy.js';
import { skin } from './shapes.js';

const curve = (v) => Math.sign(v) * Math.abs(v) ** 0.82;

// A point on an arch at angle a from its top (-PI/2 left sill, PI/2 right sill). The arch may lean:
// its top is at z = apex, its feet at z = base.
export function archPoint({ half, top, apex, base }, a) {
  const up = curve(Math.cos(a));
  return [curve(Math.sin(a)) * half, C.sill + up * (top - C.sill), base + (apex - base) * up];
}

export const arch = (shape, from = -Math.PI / 2, to = Math.PI / 2, sides = 20) =>
  Array.from({ length: sides + 1 }, (_, i) => archPoint(shape, from + (to - from) * (i / sides)));

export const lerp = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
export const shift = (p, v, d) => p.map((n, i) => n + v[i] * d);

// Away from the middle of the cockpit, square to z.
export function outward([x, y]) {
  const length = Math.hypot(x, y - C.sill + 0.12) || 1;
  return [x / length, (y - C.sill + 0.12) / length, 0];
}

// A frame member along a line of points: `width` along `across`, `thick` along `out`. The outer
// face takes the paint, the inner face and the edges are black.
export function band(solids, line, { width, thick, across = () => [0, 0, 1], out = outward, paint = C.paint, inside = C.black }) {
  const corner = (p, w, t) => shift(shift(p, across(p), w * width / 2), out(p), t * thick / 2);
  const face = (a, b, colour) => solids.add(skin(line.map((p) => [corner(p, ...a), corner(p, ...b)])), colour);
  face([-1, 1], [1, 1], paint);
  face([-1, -1], [1, -1], inside);
  face([-1, -1], [-1, 1], inside);
  face([1, -1], [1, 1], inside);
}

// Small rivet heads every `spacing` along a line of points.
export function rivets(solids, line, spacing = 0.055, size = 0.0065) {
  const head = new THREE.OctahedronGeometry(size);
  let carried = spacing / 2;
  for (let i = 1; i < line.length; i++) {
    const length = Math.hypot(...line[i].map((v, k) => v - line[i - 1][k]));
    for (; carried < length; carried += spacing) solids.add(head, C.rivet, lerp(line[i - 1], line[i], carried / length));
    carried -= length;
  }
}
