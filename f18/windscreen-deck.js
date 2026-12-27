// What the canopy and windscreen sit on. The fuselage has a straight-edged hole in its top line,
// but the glass stands higher than that edge and narrows to a point at both ends. A sill wall on
// each side joins the edge of the hole to the foot of the glass all the way round, so no gap shows
// under the canopy; and a deck under the windscreen, ahead of the panel, closes the nose.
// Heights are before the canopy rails are lowered, like CANOPY's.
import * as THREE from 'three';
import { F18 } from './exterior-numbers.js';
import { BODY, rowAt } from './loft.js';
import { CANOPY, HORNET } from './cockpit-numbers.js';
import { PAINT, skin, smooth, smoothRows, ring } from './shapes.js';

// Height of the fuselage skin at the edge of the opening, at depth z.
export function edgeHeight(z, x) {
  const rows = F18.body, i = Math.max(1, rows.findIndex((r) => r[0] >= z));
  const [a, b] = [rows[i - 1], rows[i]], f = Math.min(1, Math.max(0, (z - a[0]) / ((b[0] - a[0]) || 1)));
  const [half, top, bottom, n] = [1, 2, 3, 4].map((k) => a[k] + (b[k] - a[k]) * f);
  const angle = Math.asin(Math.min(1, (x / half) ** (n / 2)));
  return (top + bottom) / 2 + Math.cos(angle) ** (2 / n) * (top - bottom) / 2;
}

// Value k of the rows [z, ...] at depth z, straight between one row and the next.
function along(rows, z, k) {
  const i = Math.max(1, rows.findIndex((r) => r[0] >= z));
  const [a, b] = [rows[i - 1], rows[i]], f = Math.min(1, Math.max(0, (z - a[0]) / ((b[0] - a[0]) || 1)));
  return a[k] + (b[k] - a[k]) * f;
}

// Gives the sill wall the fuselage's own shading at the edge of the opening, so no crease shows
// where one grows out of the other. The wall has two points at each depth.
function shadeAsSkin(geometry, depths, x) {
  const normal = geometry.attributes.normal;
  depths.forEach((z, i) => {
    const [, half, top, bottom, n] = rowAt(BODY, z);
    const y = edgeHeight(z, Math.abs(x)), h = (top - bottom) / 2;
    const out = new THREE.Vector3(Math.sign(x) * (Math.abs(x) / half) ** (n - 1) / half,
      Math.max(0, (y - (top + bottom) / 2) / h) ** (n - 1) / h, 0).normalize();
    for (const k of [i * 2, i * 2 + 1]) {
      if (out.x * normal.getX(k) + out.y * normal.getY(k) < 0) out.negate();
      normal.setXYZ(k, out.x, out.y, out.z);
    }
  });
  return geometry;
}

export function buildWindscreenDeck(solids) {
  const { front, back, half: edge } = F18.opening;
  // The very same smoothed rows the fuselage and the glass are drawn from, so the edges meet.
  const hole = smoothRows(F18.body).filter(([z]) => z >= front - 1e-6 && z <= back + 1e-6)
    .map(([z, half, top, bottom, n]) => [z, ring(0, half, top, bottom, n, edge, 1)[0][1]]);
  const glass = [...smooth(CANOPY.windscreen, 6), ...smooth(CANOPY.bubble, 6).slice(1)]; // [z, half, sill, top]
  const depths = [...new Set([...hole, ...glass].map((r) => r[0]))].filter((z) => z >= front && z <= back)
    .sort((a, b) => a - b);

  for (const side of [-1, 1]) {
    const wall = depths.map((z) => [
      [side * edge, along(hole, z, 1) - 0.004, z],
      [side * along(glass, z, 1) * 0.98, along(glass, z, 2), z],
    ]);
    solids.add(shadeAsSkin(skin(wall), depths, side * edge), PAINT.top);
    // Its cockpit side is dark, a few millimetres inside the painted skin.
    solids.add(skin(wall.map((row) => row.map(([x, y, z]) => [x - side * Math.min(0.004, Math.abs(x)), y - 0.002, z]))), HORNET.panel);
  }

  // The deck under the windscreen, from foot of glass to foot of glass. The glareshield slopes down into it.
  const nose = CANOPY.windscreen[CANOPY.windscreen.length - 1][0];
  const deck = depths.filter((z) => z <= nose + 1e-6).map((z) => {
    const half = along(glass, z, 1) * 0.98, y = along(glass, z, 2) - 0.002;
    return [[-half, y, z], [0, y, z], [half, y, z]];
  });
  solids.add(skin(deck), HORNET.hood);
}
