// Building blocks for the island's geometry. Positions are given in the island's own measures:
// `a` along the ship from the aft end, `c` across from the deck side, `h` up from the flight deck.
// A Soup collects triangles (position, picture coordinates, baked shade colour) for one material.
import * as THREE from 'three';
import { CARRIER } from '../config/carrier.js';
import { WALL_TILE } from './carrier-island-textures.js';
import { CELLS, ATLAS } from './carrier-island-decals.js';

const { island } = CARRIER;

export class Soup {
  constructor() { this.p = []; this.u = []; this.c = []; }
  // Four corners (a, h, c) in order round the quad, their picture coordinates and colours.
  quad(corners, uvs, cols) {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const [a, h, c] = corners[i];
      this.p.push(island.aft + a, h, island.inner + c);
      this.u.push(uvs[i][0], uvs[i][1]);
      this.c.push(...cols[i]);
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeVertexNormals(); // flat: every triangle has its own corners
    return g;
  }
}

const lerp = (a, b, t) => a + (b - a) * t;
const rectAt = (s, t) => ({ a0: lerp(s.r0.a0, s.r1.a0, t), a1: lerp(s.r0.a1, s.r1.a1, t), c0: lerp(s.r0.c0, s.r1.c0, t), c1: lerp(s.r0.c1, s.r1.c1, t) });
const cornerOf = (r, k) => [[r.a0, r.c0], [r.a1, r.c0], [r.a1, r.c1], [r.a0, r.c1]][k % 4];
// Outward direction of each side (a, c): the deck side, the fore end, the sea side, the aft end.
export const OUT = [[0, -1], [1, 0], [0, 1], [-1, 0]];

// A tapered block: bottom rectangle r0 at h0, top rectangle r1 at h1 (the same rectangle for a plain box).
export function slab(r0, r1, h0, h1) { return { r0: { ...r0 }, r1: { ...(r1 || r0) }, h0, h1 }; }
export function sideLength(s, side) { const r = s.r0; return side % 2 ? r.c1 - r.c0 : r.a1 - r.a0; }

// The point on a side: `d` metres along it from its start corner, at height h, pushed `off` metres outwards.
export function facePoint(s, side, d, h, off = 0, exact = false) {
  const r = rectAt(s, (h - s.h0) / (s.h1 - s.h0));
  const [a0, c0] = cornerOf(r, side), [a1, c1] = cornerOf(r, side + 1);
  const len = Math.hypot(a1 - a0, c1 - c0), t = exact ? d / len : d / sideLength(s, side); // by default d is measured on the bottom edge, so fittings follow the taper
  return [lerp(a0, a1, t) + OUT[side][0] * off, h, lerp(c0, c1, t) + OUT[side][1] * off];
}

// Cheap repeatable noise for colour variation.
export function hash(x, y, z) { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); }

// Shade at height `hh` above the foot of a wall: dark where wall meets wall or deck, grime run-down, patchiness.
function shade(tint, hh, a, h, c, side, wet) {
  const foot = 1 - 0.2 * Math.exp(-hh / 1.2) - (h < 4 ? 0.1 * (1 - h / 4) : 0) - wet * 0.1 * Math.exp(-h / 4);
  const patch = 0.94 + 0.12 * hash(Math.floor(a * 0.7), Math.floor(h * 0.9), side + c * 0.01);
  const k = foot * patch;
  return [tint[0] * k, tint[1] * k, tint[2] * k];
}

// Length of a side at height h (a leaning block is longer or shorter higher up).
function lenAt(s, side, h) { const r = rectAt(s, (h - s.h0) / (s.h1 - s.h0)); return side % 2 ? r.c1 - r.c0 : r.a1 - r.a0; }

// Walls of a block with the plating picture: each side in rows so the grime can vary with height. The
// vertical corners are cut off at 45 degrees (a chamfer) and the top is drawn to match.
// `tint` is a colour multiplier (1, 1, 1 is plain haze grey). The top face is added unless `open`.
export function addWalls(soup, s, tint, seed, open = false) {
  const rows = Math.max(1, Math.ceil((s.h1 - s.h0) / 1.5));
  const ch = Math.min(0.32, 0.12 * Math.min(sideLength(s, 0), sideLength(s, 1)));
  // A point on a side: x is 0 to 1 between the two chamfer cuts, at height h.
  const at = (side, x, h) => { const l = lenAt(s, side, h); return facePoint(s, side, ch + x * (l - 2 * ch), h, 0, true); };
  const uvOf = (side, x, h, u0, v0) => [u0 + (ch + x * (lenAt(s, side, h) - 2 * ch)) / WALL_TILE, v0 + h / WALL_TILE];
  const colOf = (side, x, h, tt) => { const p = at(side, x, h); return shade(tt, h - s.h0, p[0], h, p[2], side, side === 0 ? 0 : 1); };
  for (let side = 0; side < 4; side++) {
    const len = sideLength(s, side), cols = Math.max(1, Math.ceil(len / 3));
    const tt = [0, 1, 2].map((k) => tint[k] * (0.97 + 0.06 * hash(seed, side, k + 1)));
    const u0 = hash(seed, side, 5) * 4, v0 = hash(seed, side, 6) * 4;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const hs = [lerp(s.h0, s.h1, j / rows), lerp(s.h0, s.h1, (j + 1) / rows)], xs = [i / cols, (i + 1) / cols];
      const pts = [[xs[0], hs[0]], [xs[1], hs[0]], [xs[1], hs[1]], [xs[0], hs[1]]];
      soup.quad(pts.map(([x, h]) => at(side, x, h)), pts.map(([x, h]) => uvOf(side, x, h, u0, v0)), pts.map(([x, h]) => colOf(side, x, h, tt)));
    }
    // The chamfer to the next side.
    const nx = (side + 1) % 4, tn = [0, 1, 2].map((k) => tint[k] * 0.9);
    for (let j = 0; j < rows; j++) {
      const hs = [lerp(s.h0, s.h1, j / rows), lerp(s.h0, s.h1, (j + 1) / rows)];
      const pts = [[side, 1, hs[0]], [nx, 0, hs[0]], [nx, 0, hs[1]], [side, 1, hs[1]]];
      soup.quad(pts.map(([sd, x, h]) => at(sd, x, h)), pts.map(([sd, x, h], q) => [u0 + (q % 3 ? 0.1 : 0) + (sideLength(s, side) - ch) / WALL_TILE, v0 + h / WALL_TILE]), pts.map(([sd, x, h]) => colOf(sd, x, h, tn)));
    }
  }
  const outline = (h, rect) => { const pts = []; for (let k = 0; k < 4; k++) { const l = lenAt(s, k, h); pts.push(facePoint(s, k, ch, h, 0, true), facePoint(s, k, l - ch, h, 0, true)); } return pts; };
  // The underside, dark, so overhangs do not show the sky or the sea through them.
  const under = outline(s.h0), cu = [0, 1, 2].map((k) => k * 0 + [0.14, 0.17, 0.22][k]);
  const mid = (pts, h) => [pts.reduce((t, p) => t + p[0], 0) / pts.length, h, pts.reduce((t, p) => t + p[2], 0) / pts.length];
  const fan = (pts, h, color) => { const m = mid(pts, h); for (let k = 0; k < pts.length; k++) { const p = pts[k], q = pts[(k + 1) % pts.length]; soup.quad([m, p, q, q], [m, p, q, q].map((v) => [v[0] / WALL_TILE + 0.3, v[2] / WALL_TILE + 0.6]), [m, p, q, q].map((v) => color(v))); } };
  fan(under, s.h0, () => cu);
  if (open) return;
  fan(outline(s.h1), s.h1, (v) => { const k = 0.8 + 0.1 * hash(Math.floor(v[0] * 0.5), s.h1, Math.floor(v[2] * 0.5)); return [tint[0] * k, tint[1] * k, tint[2] * k * 1.03]; });
}

// A drum lying along the ship (a life raft canister, a gas bottle): from a0 to a1, centre at (c, h).
export function addDrum(soup, a0, a1, c, h, r, sides, tint) {
  const ring = (a, k) => [a, h + Math.sin(k / sides * 6.2832) * r, c + Math.cos(k / sides * 6.2832) * r];
  for (let k = 0; k < sides; k++) {
    const pts = [ring(a0, k), ring(a1, k), ring(a1, k + 1), ring(a0, k + 1)], lit = 0.75 + 0.25 * Math.sin(k / sides * 6.2832 + 1);
    soup.quad(pts, [[0, k / sides], [(a1 - a0) / WALL_TILE, k / sides], [(a1 - a0) / WALL_TILE, (k + 1) / sides], [0, (k + 1) / sides]], pts.map(() => tint.map((t) => t * lit)));
  }
}

// A picture (from a cell of the fittings atlas, or any rectangle given as 0 to 1 coordinates) laid on one
// side of a block, from `d0` to `d1` metres along it and from height `h0` to `h1`. `off` pushes it clear
// of the wall; `light` is a colour multiplier. Opposite corners are given a uv rect of [u0, v0, u1, v1].
export function addOnSide(soup, s, side, d0, d1, h0, h1, uv, off = 0.03, light = [1, 1, 1], flip = true) {
  const pts = [[d0, h0], [d1, h0], [d1, h1], [d0, h1]];
  let [u0, v0, u1, v1] = uv;
  if (flip) [u0, u1] = [u1, u0];
  soup.quad(pts.map(([d, h]) => facePoint(s, side, d, h, off)), [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], pts.map(() => light));
}

// A cell of the fittings atlas as a 0 to 1 rectangle (v counts up from the bottom), a hair inside the edges.
export function cellUv(name) {
  const [x, y, w, h] = CELLS[name], e = 1.2;
  return [(x + e) / ATLAS.w, 1 - (y + h - e) / ATLAS.h, (x + w - e) / ATLAS.w, 1 - (y + e) / ATLAS.h];
}

// A fitting standing free: a flat picture on a vertical plane between two points on the roof (railings, lattice),
// from height h0 to h1.
export function addPlane(soup, p0, p1, h0, h1, uv, light = [1, 1, 1]) {
  const cs = [[p0[0], h0, p0[1]], [p1[0], h0, p1[1]], [p1[0], h1, p1[1]], [p0[0], h1, p0[1]]];
  soup.quad(cs, [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]], cs.map(() => light));
}

// A round post, funnel or radome: sides only, with the plating picture running round it.
export function addRound(soup, a, c, h0, h1, r0, r1, sides, tint, cap = true) {
  const ring = (h, r, k) => [a + Math.cos(k / sides * 6.2832) * r, h, c + Math.sin(k / sides * 6.2832) * r];
  for (let k = 0; k < sides; k++) {
    const pts = [ring(h0, r0, k), ring(h0, r0, k + 1), ring(h1, r1, k + 1), ring(h1, r1, k)];
    const u = [k / sides * 2 * Math.PI * Math.max(r0, 0.05) / WALL_TILE, (k + 1) / sides * 2 * Math.PI * Math.max(r0, 0.05) / WALL_TILE];
    const dark = (h) => 0.82 + 0.18 * Math.min(1, (h - h0) / 1.5);
    soup.quad(pts, [[u[0], h0 / WALL_TILE], [u[1], h0 / WALL_TILE], [u[1], h1 / WALL_TILE], [u[0], h1 / WALL_TILE]],
      pts.map((p, i) => tint.map((t) => t * (i < 2 ? dark(h0) : 1))));
  }
  if (cap) for (let k = 0; k < sides; k++) {
    const pts = [[a, h1, c], ring(h1, r1, k), ring(h1, r1, k + 1), [a, h1, c]];
    soup.quad(pts, pts.map((p) => [p[0] / WALL_TILE, p[2] / WALL_TILE]), pts.map(() => tint));
  }
}

// A raised strip standing `out` metres proud of a side, from d0 to d1 along it and h0 to h1 up: a rain ledge
// (wide and thin), a stiffening rib (tall and narrow) or a coaming. Five faces, shaded so the top is lit and
// the underside dark.
export function addBand(soup, s, side, d0, d1, h0, h1, out, tint) {
  const P = (d, h, o) => facePoint(s, side, d, h, o);
  const shadeOf = (k) => tint.map((t) => t * k), uv = (p) => [(p[0] + p[2]) / WALL_TILE, p[1] / WALL_TILE];
  const face = (c, k) => soup.quad(c, c.map(uv), c.map(() => shadeOf(k)));
  face([P(d0, h0, out), P(d1, h0, out), P(d1, h1, out), P(d0, h1, out)], 1);              // front
  face([P(d0, h1, 0), P(d1, h1, 0), P(d1, h1, out), P(d0, h1, out)], 1.1);                 // top
  face([P(d0, h0, 0), P(d1, h0, 0), P(d1, h0, out), P(d0, h0, out)], 0.3);                 // underside
  face([P(d0, h0, 0), P(d0, h0, out), P(d0, h1, out), P(d0, h1, 0)], 0.85);                // ends
  face([P(d1, h0, 0), P(d1, h0, out), P(d1, h1, out), P(d1, h1, 0)], 0.85);
}
