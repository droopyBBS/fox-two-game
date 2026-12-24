// The flight deck as a solid: the painted top (three tiles, one mesh each), the edge and the underside. Built
// from CARRIER.outline, so the deck follows the same shape as the physics ground. Looks only.
import * as THREE from 'three';
import { CARRIER } from '../config/carrier.js';
import { deckTexture } from './carrier-deck-picture.js';
import { undersideTexture } from './carrier-hull-texture.js';
import { TILES, MARGIN, Y0, Y1, OUTLINE } from './carrier-deck-paint.js';

const { length, deckHeight } = CARRIER;

// Cut a polygon to the strip of deck between two x values (Sutherland-Hodgman).
function clip(poly, x0, x1) {
  const cut = (pts, inside, at) => pts.flatMap((a, i) => {
    const b = pts[(i + 1) % pts.length], out = [];
    if (inside(a)) out.push(a);
    if (inside(a) !== inside(b)) out.push(at(a, b));
    return out;
  });
  const cross = (x) => (a, b) => [x, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])];
  return cut(cut(poly, (p) => p[0] >= x0, cross(x0)), (p) => p[0] <= x1, cross(x1));
}

// Triangles of a flat polygon at height y, facing up or down; `uv` gives the picture coordinates of a point.
function flat(poly, y, up, uv) {
  const pos = [], uvs = [];
  for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(poly.map((p) => new THREE.Vector2(p[0], p[1])), [])) {
    let [a, b, c] = [poly[i], poly[j], poly[k]];
    const n = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]); // y component of the facing
    if ((n > 0) !== up) [b, c] = [c, b];
    for (const p of [a, b, c]) { pos.push(p[0], y, p[1]); uvs.push(...uv(p)); }
  }
  return { pos, uvs };
}

function geometry(pos, uvs) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.computeVertexNormals();
  return g;
}

export function createDeck(thickness) {
  const group = new THREE.Group(), bottom = deckHeight - thickness;
  for (let t = 0; t < 3; t++) {
    const x0 = TILES[t] - MARGIN, span = TILES[t + 1] - TILES[t] + 2 * MARGIN;
    const { pos, uvs } = flat(clip(OUTLINE, TILES[t], TILES[t + 1]), deckHeight, true, (p) => [(p[0] - x0) / span, 1 - (p[1] - Y0) / (Y1 - Y0)]);
    group.add(new THREE.Mesh(geometry(pos, uvs), new THREE.MeshLambertMaterial({ map: deckTexture(t) })));
  }
  // The edge: one flat strip of plating per outline segment, and the underside.
  const cx = OUTLINE.reduce((s, p) => s + p[0], 0) / OUTLINE.length, cy = OUTLINE.reduce((s, p) => s + p[1], 0) / OUTLINE.length;
  const side = [], sideUv = [];
  OUTLINE.forEach((a, i) => {
    const b = OUTLINE[(i + 1) % OUTLINE.length], quad = [[a, deckHeight], [a, bottom], [b, bottom], [a, deckHeight], [b, bottom], [b, deckHeight]];
    const facing = (b[1] - a[1]) * ((a[0] + b[0]) / 2 - cx) - (b[0] - a[0]) * ((a[1] + b[1]) / 2 - cy); // positive: the order below faces outwards
    for (const [p, h] of facing > 0 ? quad.slice().reverse() : quad) { side.push(p[0], h, p[1]); sideUv.push(0, 0); }
  });
  const under = flat(OUTLINE, bottom, false, (p) => [(p[0] + length / 2) / length, (p[1] - Y0) / (Y1 - Y0)]);
  const g = geometry([...side, ...under.pos], [...sideUv, ...under.uvs]);
  g.addGroup(0, side.length / 3, 0);
  g.addGroup(side.length / 3, under.pos.length / 3, 1);
  group.add(new THREE.Mesh(g, [new THREE.MeshLambertMaterial({ color: 0x4d5155 }), new THREE.MeshLambertMaterial({ map: undersideTexture() })]));
  return group;
}
