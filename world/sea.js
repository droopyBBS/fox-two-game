// The beach and the sea behind the runway. Flat on the ground like the floor: no depth write,
// drawn after it. Both pieces slide along with the jet, so the coast never ends.
// What the coast looks like across is in sea-bands.js; where it runs is in sim/terrain.js.
import * as THREE from 'three';
import { WAVE, shoreline } from '../sim/terrain.js';
import { COARSE, DEEP, OPEN, TILE, addSurf, column, grain } from './sea-bands.js';

const HALF = 96000;      // metres drawn each side of the jet, past where the haze ends
const CHUNK = 6000;      // the coast is built in lengths of this, a whole number to a WAVE
const NEAR = 3;          // chunks either side of the middle one drawn in full detail (16 km or more)
const HOLD = 1500;       // metres past a chunk's end before refilling, so weaving about a join costs nothing
const PIECE = 4000;      // one square of open sea

// Where to cut a chunk: often round tight curves, so the drawn edge stays within 'bend' metres of
// the true one, and at least every 'longest' metres.
function cuts(from, longest, bend) {
  const out = [from], end = from + CHUNK;
  let at = from;
  while (at < end) {
    let step = Math.min(longest, end - at);
    const off = (s) => Math.max(...[0.25, 0.5, 0.75].map((t) =>
      Math.abs(shoreline(at + s * t) - (shoreline(at) * (1 - t) + shoreline(at + s) * t))));
    while (step > 24 && off(step) > bend) step *= 0.8;
    if (end - at - step < 12) step = end - at;
    at += step;
    out.push(at);
  }
  return out;
}

// One chunk as points (measured east from its own start), colours and triangles.
function chunk(index, longest, bend, keep) {
  const position = [], color = [], surf = [], triangles = [];
  const columns = cuts(index * CHUNK, longest, bend).map((east) => {
    const rows = column(east);
    return { x: east - index * CHUNK, rows: keep ? keep.map((i) => rows[i]) : rows };
  });
  const rows = columns[0].rows.length;
  for (const { x, rows: slice } of columns) {
    for (const [north, tint, solid, foam, mottle, out] of slice) {
      position.push(x, 0, -north);
      color.push(tint.r, tint.g, tint.b, solid);
      surf.push(foam, mottle, out);
    }
  }
  for (let i = 0; i + 1 < columns.length; i++) {
    for (let j = 0; j + 1 < rows; j++) {
      const west = i * rows + j, east = west + rows;
      // South-west, south-east, north-east, north-west. Rows on the same spot (a hard edge) get none.
      const flat = (c, k) => c.rows[k][0] - c.rows[k + 1][0] < 0.01;
      if (flat(columns[i], j) && flat(columns[i + 1], j)) continue;
      triangles.push(west + 1, east + 1, east, west + 1, east, west);
    }
  }
  return { position, color, surf, triangles };
}

function material(extra) {
  return new THREE.MeshLambertMaterial({ vertexColors: true, depthWrite: false, ...extra });
}

// One mesh for the whole coast, refilled only when the jet crosses into another chunk.
function coast() {
  const count = WAVE / CHUNK;
  const fine = Array.from({ length: count }, (_, i) => chunk(i, 120, 2.5));
  const coarse = Array.from({ length: count }, (_, i) => chunk(i, 500, 20, COARSE));
  const wrap = (k) => ((k % count) + count) % count;
  const span = HALF / CHUNK;
  const picked = (here) => Array.from({ length: 2 * span + 1 }, (_, i) => {
    const k = here - span + i;
    return [k, (Math.abs(k - here) <= NEAR ? fine : coarse)[wrap(k)]];
  });

  let points = 0, corners = 0;
  for (let here = 0; here < count; here++) {
    const list = picked(here);
    points = Math.max(points, list.reduce((sum, [, part]) => sum + part.position.length / 3, 0));
    corners = Math.max(corners, list.reduce((sum, [, part]) => sum + part.triangles.length, 0));
  }
  const geometry = new THREE.BufferGeometry();
  const position = new THREE.BufferAttribute(new Float32Array(points * 3), 3);
  const color = new THREE.BufferAttribute(new Float32Array(points * 4), 4);
  const surf = new THREE.BufferAttribute(new Float32Array(points * 3), 3);
  const normal = new THREE.BufferAttribute(new Float32Array(points * 3), 3);
  for (let i = 0; i < points; i++) normal.array[i * 3 + 1] = 1;
  const index = new THREE.BufferAttribute(new Uint32Array(corners), 1);
  geometry.setAttribute('position', position);
  geometry.setAttribute('color', color);
  geometry.setAttribute('normal', normal);
  geometry.setAttribute('surf', surf);
  geometry.setIndex(index);

  // Blended without being "transparent", so it is still drawn with the ground, before the hills:
  // the soft edge of the grass then cannot flicker against them.
  const mesh = new THREE.Mesh(geometry, material({
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  }));
  const picture = grain();
  mesh.material.onBeforeCompile = (shader) => addSurf(shader, picture);
  mesh.renderOrder = -0.95; // after the floor, before the runway
  mesh.frustumCulled = false;

  let filled = null;
  function fill(here) {
    if (here === filled) return;
    filled = here;
    let at = 0, used = 0;
    for (const [k, part] of picked(here)) {
      const n = part.position.length / 3, east = (k - here) * CHUNK;
      position.array.set(part.position, at * 3);
      for (let i = 0; i < n; i++) position.array[(at + i) * 3] += east;
      color.array.set(part.color, at * 4);
      surf.array.set(part.surf, at * 3);
      for (const t of part.triangles) index.array[used++] = at + t;
      at += n;
    }
    position.needsUpdate = color.needsUpdate = surf.needsUpdate = index.needsUpdate = true;
    geometry.setDrawRange(0, used);
    mesh.position.x = here * CHUNK;
  }
  return { mesh, fill };
}

// In pieces like the floor, so the haze comes out right. Its north edge is at z = 0.
function openSea() {
  const position = [], color = [];
  for (let x = -HALF; x < HALF; x += PIECE) {
    for (let north = -2 * HALF; north < 0; north += PIECE) {
      const [w, e, s, n] = [x, x + PIECE, -north, -north - PIECE];
      position.push(w, 0, s, e, 0, s, e, 0, n, w, 0, s, e, 0, n, w, 0, n);
      for (let i = 0; i < 6; i++) color.push(DEEP.r, DEEP.g, DEEP.b);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  const mesh = new THREE.Mesh(geometry, material());
  mesh.renderOrder = -0.95;
  return mesh;
}

export function createSea() {
  const group = new THREE.Group();
  const shore = coast(), sea = openSea();
  group.add(shore.mesh, sea);
  let here = null;
  function follow(north, east) {
    const past = here === null ? Infinity : Math.abs(east - (here + 0.5) * CHUNK) - CHUNK / 2;
    if (past > HOLD) shore.fill(here = Math.floor(east / CHUNK));
    sea.position.x = Math.round(east / PIECE) * PIECE;
    // Far out to sea the water moves south with the jet.
    sea.position.z = -Math.min(OPEN, Math.round(north / PIECE) * PIECE + HALF);
  }
  follow(0, 0);
  return { group, follow };
}
