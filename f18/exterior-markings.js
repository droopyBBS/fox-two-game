// The Hornet's low-visibility paint work: letters and numbers drawn as thin strips, the star and
// bar, warning chevrons and arrows. All of it is geometry laid on the skin, so it costs no texture.
// A "place" function turns (u to the reader's right, v up), in metres, into a point on the skin.
import * as THREE from 'three';
import { PAINT, skin } from './shapes.js';

// Strokes on a grid 4 wide and 6 high.
const FONT = {
  0: ['0,0 0,6 4,6 4,0 0,0'], 1: ['1,5 2,6 2,0'], 2: ['0,5 0,6 4,6 4,3 0,0 4,0'], 3: ['0,6 4,6 4,0 0,0', '1,3 4,3'],
  5: ['4,6 0,6 0,3 4,3 4,0 0,0'], 8: ['0,0 0,6 4,6 4,0 0,0', '0,3 4,3'],
  A: ['0,0 2,6 4,0', '0.8,2 3.2,2'], C: ['4,6 0,6 0,0 4,0'], D: ['0,0 0,6 2.5,6 4,4.5 4,1.5 2.5,0 0,0'],
  E: ['4,6 0,6 0,0 4,0', '0,3 3,3'], F: ['4,6 0,6 0,0', '0,3 3,3'], G: ['4,6 0,6 0,0 4,0 4,3 2,3'],
  J: ['4,6 4,0 0,0 0,2'], N: ['0,0 0,6 4,0 4,6'], R: ['0,0 0,6 4,6 4,3 0,3', '1.5,3 4,0'],
  S: ['4,6 0,6 0,3 4,3 4,0 0,0'], U: ['0,6 0,0 4,0 4,6'], V: ['0,6 2,0 4,6'], Y: ['0,6 2,3 4,6', '2,3 2,0'],
  V1: [],
};

function stroke(solids, place, [u0, v0], [u1, v1], width, colour) {
  const length = Math.hypot(u1 - u0, v1 - v0);
  const du = (u1 - u0) / length, dv = (v1 - v0) / length, h = width / 2;
  const steps = Math.max(1, Math.ceil(length / 0.06));
  solids.add(skin(Array.from({ length: steps + 1 }, (_, i) => {
    const d = -h + (length + width) * (i / steps);
    return [-h, h].map((o) => place(u0 + du * d - dv * o, v0 + dv * d + du * o));
  })), colour);
}

// text in letters `height` metres high. u starts at 0 (or the middle, with centre).
export function write(solids, text, place, height, { colour = PAINT.mark, centre = false } = {}) {
  const unit = height / 6, step = unit * 5.4;
  let u = centre ? -(text.length * step - unit * 1.4) / 2 : 0;
  for (const letter of text) {
    for (const path of FONT[letter] ?? []) {
      const points = path.split(' ').map((p) => p.split(',').map((v) => Number(v) * unit));
      for (let i = 1; i < points.length; i++) {
        const [a, b] = [points[i - 1], points[i]];
        stroke(solids, place, [u + a[0], a[1]], [u + b[0], b[1]], unit * 0.85, colour);
      }
    }
    u += step;
  }
}

// A flat shape bent onto the skin: its triangles are split until they follow the curve.
function lay(solids, points, place, colour, splits = 2) {
  let triangles = THREE.ShapeUtils.triangulateShape(points.map((p) => new THREE.Vector2(...p)), [])
    .map((t) => t.map((i) => points[i]));
  for (let k = 0; k < splits; k++) {
    triangles = triangles.flatMap(([a, b, c]) => {
      const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
      return [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]];
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(triangles.flatMap((t) => t.flatMap(([u, v]) => place(u, v))), 3));
  g.computeVertexNormals();
  solids.add(g, colour);
}
export { lay };

// The low-visibility star and bar, centred on u 0, v 0. r is the radius of its disc.
export function insignia(solids, place, r) {
  const ring = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    return [Math.sin(a) * r, Math.cos(a) * r];
  });
  for (let i = 0; i < ring.length; i++) stroke(solids, place, ring[i], ring[(i + 1) % ring.length], r * 0.1, PAINT.mark);
  const star = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2, k = i % 2 ? r * 0.36 : r * 0.9;
    return [Math.sin(a) * k, Math.cos(a) * k];
  });
  lay(solids, star, place, PAINT.mark);
  for (const s of [-1, 1]) {
    const bar = [[r, r * 0.32], [r * 2.1, r * 0.32], [r * 2.1, -r * 0.32], [r, -r * 0.32], [r, r * 0.32]];
    for (let i = 1; i < bar.length; i++) {
      stroke(solids, place, [s * bar[i - 1][0], bar[i - 1][1]], [s * bar[i][0], bar[i][1]], r * 0.1, PAINT.mark);
    }
  }
}
