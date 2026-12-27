// The Hornet's skins: smooth lofted surfaces painted panel by panel, and questions about where the
// fuselage and engine bays are (so gear doors, panel lines and markings can lie on them).
import * as THREE from 'three';
import { F18 } from './exterior-numbers.js';
import { skin, smoothRows } from './shapes.js';

export const BODY = smoothRows(F18.body, 4);   // [z, halfWidth, top, bottom, boxiness]
export const TRUNK = smoothRows(F18.trunk, 4); // [z, centre x, halfWidth, top, bottom, boxiness]

const clamp = THREE.MathUtils.clamp;

export function rowAt(rows, z) {
  const i = Math.max(1, rows.findIndex((r) => r[0] >= z));
  const a = rows[i - 1], b = rows[i] ?? rows[rows.length - 1];
  const t = clamp((z - a[0]) / (b[0] - a[0] || 1), 0, 1);
  return a.map((v, k) => v + (b[k] - v) * t);
}

// A point at angle a (0 top, a quarter turn is the right side) on an oval-to-square section.
export function around(a, cx, half, top, bottom, n) {
  const s = Math.sin(a), c = Math.cos(a);
  return [cx + Math.sign(s) * Math.abs(s) ** (2 / n) * half,
    (top + bottom) / 2 + Math.sign(c) * Math.abs(c) ** (2 / n) * (top - bottom) / 2];
}

// The point on the fuselage (or on the right-hand trunk) at depth z and angle a, lifted off the skin.
export function bodyPoint(z, a, lift = 0) {
  const [, half, top, bottom, n] = rowAt(BODY, z);
  return [...around(a, 0, half + lift, top + lift, bottom - lift, n), z];
}
export function trunkPoint(z, a, lift = 0) {
  const [, cx, half, top, bottom, n] = rowAt(TRUNK, z);
  return [...around(a, cx, half + lift, top + lift, bottom - lift, n), z];
}

// How far out the side of the fuselage, or of a trunk, is at height y.
const reach = (y, half, top, bottom, n) =>
  half * Math.max(0, 1 - Math.abs((y - (top + bottom) / 2) / ((top - bottom) / 2)) ** n) ** (1 / n);
export function bodySide(z, y) {
  const [, half, top, bottom, n] = rowAt(BODY, z);
  return reach(y, half, top, bottom, n);
}
export function trunkSide(z, y) {
  const [, cx, half, top, bottom, n] = rowAt(TRUNK, z);
  return cx + reach(y, half, top, bottom, n);
}

// The height of the underside at (x, z): the fuselage, or the trunk where that hangs lower.
export function belly(x, z) {
  const under = (dx, half, top, bottom, n) =>
    (top + bottom) / 2 - (top - bottom) / 2 * Math.max(0, 1 - Math.abs(dx / half) ** n) ** (1 / n);
  const [, half, top, bottom, n] = rowAt(BODY, z);
  let y = under(x, half, top, bottom, n);
  if (z >= TRUNK[0][0]) {
    const [, cx, w, t, b, m] = rowAt(TRUNK, z);
    const dx = Math.abs(x) - cx;
    if (Math.abs(dx) < w) y = Math.min(y, under(dx, w, t, b, m));
  }
  return y;
}

// A barely-there tone for each panel, so the paint looks like a jet in service and not one sheet.
export function tone(colour, i, j) {
  const h = Math.abs(Math.sin(i * 127.1 + j * 311.7) * 43758.5453) % 1;
  const k = h < 0.3 ? 0.955 : h < 0.75 ? 1 : 1.035;
  return new THREE.Color(colour).multiplyScalar(k).getHex();
}

// A skin through rows of points, smooth shaded right across the colour changes (and across the
// join of a ring that closes on itself). paint(row, column) gives the colour of each square.
export function loft(solids, rows, paint) {
  const g = skin(rows);
  const n = rows[0].length, normal = g.attributes.normal, p = g.attributes.position;
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let r = 0; r < rows.length; r++) {
    const i = r * n, j = i + n - 1;
    if (a.fromBufferAttribute(p, i).distanceTo(b.fromBufferAttribute(p, j)) > 1e-4) continue;
    a.fromBufferAttribute(normal, i).add(b.fromBufferAttribute(normal, j)).normalize();
    normal.setXYZ(i, a.x, a.y, a.z);
    normal.setXYZ(j, a.x, a.y, a.z);
  }
  const index = g.index.array, byColour = new Map();
  for (let r = 0; r < rows.length - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const colour = paint(r, c);
      if (!byColour.has(colour)) byColour.set(colour, []);
      const at = (r * (n - 1) + c) * 6;
      for (let k = 0; k < 6; k++) byColour.get(colour).push(index[at + k]);
    }
  }
  for (const [colour, list] of byColour) {
    const part = new THREE.BufferGeometry();
    for (const name of ['position', 'normal']) {
      const from = g.attributes[name];
      part.setAttribute(name, new THREE.Float32BufferAttribute(list.flatMap((i) => [from.getX(i), from.getY(i), from.getZ(i)]), 3));
    }
    solids.add(part, colour);
  }
}

// A thin line lying on a surface, along a path of points given by at(t), t from 0 to 1.
// across is the offset that gives it its width.
export function seam(solids, at, across, colour = F18.paint.line, steps = 16) {
  const rows = Array.from({ length: steps + 1 }, (_, i) => {
    const p = at(i / steps);
    return [p, p.map((v, k) => v + across[k])];
  });
  solids.add(skin(rows), colour);
}
