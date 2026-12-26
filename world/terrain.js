// Draws the hills and mountains from the same heights the physics uses. North is -z, east is +x.
// The land is built in square pieces around the jet, so it never runs out.
import * as THREE from 'three';
import { TERRAIN, corner, dryness } from '../sim/terrain.js';
import { shade } from './mountain-colors.js';
import { createGroundMaterial, groundUV } from './ground-material.js';

const SQUARES = 30;  // ground squares along one side of a piece
const REACH = 4;     // pieces drawn out to this many away (about 36 km)
const PER_FRAME = 2; // new pieces built in one frame, to avoid a stutter

// One piece, or null if it is all flat. Its points are measured from its own corner, so they
// stay exact however far from the start it is.
function build(row, column, material) {
  const { cell } = TERRAIN;
  const points = SQUARES + 1, around = points + 2; // one extra ring, for the slopes at the edges
  const first = row * SQUARES, firstColumn = column * SQUARES;
  const heights = new Float32Array(around * around);
  for (let i = 0; i < around; i++) {
    for (let j = 0; j < around; j++) heights[i * around + j] = corner(first + i - 1, firstColumn + j - 1);
  }
  const height = (i, j) => heights[(i + 1) * around + j + 1];

  const index = [];
  // Completely flat triangles are left out: the floor and runway show there.
  const add = (a, b, d, ha, hb, hd) => { if (ha > 0 || hb > 0 || hd > 0) index.push(a, b, d); };
  for (let i = 0; i < SQUARES; i++) {
    for (let j = 0; j < SQUARES; j++) {
      const at = i * points + j;
      add(at, at + 1, at + points, height(i, j), height(i, j + 1), height(i + 1, j));
      add(at + 1, at + points + 1, at + points, height(i, j + 1), height(i + 1, j + 1), height(i + 1, j));
    }
  }
  if (!index.length) return null;

  const position = new Float32Array(points * points * 3);
  const normal = new Float32Array(points * points * 3), color = new Float32Array(points * points * 3);
  const uv = new Float32Array(points * points * 2);
  const dry = new Float32Array(points * points);
  const c = new THREE.Color(), up = new THREE.Vector3();
  for (let i = 0; i < points; i++) {
    for (let j = 0; j < points; j++) {
      const at = (i * points + j) * 3, h = height(i, j);
      const north = (height(i + 1, j) - height(i - 1, j)) / (2 * cell);
      const east = (height(i, j + 1) - height(i, j - 1)) / (2 * cell);
      position.set([j * cell, h, -i * cell], at);
      // From the piece's own corner: pieces are a whole number of texture repeats across.
      groundUV(j * cell, i * cell, uv, (i * points + j) * 2);
      up.set(-east, 1, north).normalize();
      normal.set([up.x, up.y, up.z], at);
      // Above (a ridge) or below (a gully) the ground around it.
      const relief = h - (height(i + 1, j) + height(i - 1, j) + height(i, j + 1) + height(i, j - 1)) / 4;
      dry[i * points + j] = dryness((first + i) * cell, (firstColumn + j) * cell);
      shade(h, Math.hypot(north, east), relief, first + i, firstColumn + j, dry[i * points + j], c);
      color.set([c.r, c.g, c.b], at);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(color, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geometry.setAttribute('dry', new THREE.BufferAttribute(dry, 1));
  geometry.setIndex(index);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(firstColumn * cell, 0, -first * cell);
  return mesh;
}

export function createTerrain() {
  const group = new THREE.Group();
  const material = createGroundMaterial({ hills: true });
  const pieces = new Map(); // "row,column" -> mesh or null
  let waiting = [];
  let here = '';

  function update(north, east) {
    const size = SQUARES * TERRAIN.cell;
    const row = Math.floor(north / size), column = Math.floor(east / size);
    const now = `${row},${column}`;
    if (now !== here) {
      here = now;
      const wanted = new Map();
      for (let i = -REACH; i <= REACH; i++) {
        for (let j = -REACH; j <= REACH; j++) {
          if (i * i + j * j > (REACH + 0.5) ** 2) continue; // a circle, not a square
          wanted.set(`${row + i},${column + j}`, [row + i, column + j, i * i + j * j]);
        }
      }
      for (const [key, mesh] of pieces) {
        if (wanted.has(key)) continue;
        if (mesh) { group.remove(mesh); mesh.geometry.dispose(); }
        pieces.delete(key);
      }
      waiting = [...wanted].filter(([key]) => !pieces.has(key)).sort((a, b) => a[1][2] - b[1][2]);
    }
    // At the start, or after a restart far away, build everything at once.
    const count = waiting.length > pieces.size ? waiting.length : PER_FRAME;
    for (const [key, [i, j]] of waiting.splice(0, count)) {
      const mesh = build(i, j, material);
      pieces.set(key, mesh);
      if (mesh) group.add(mesh);
    }
  }
  update(0, 0);

  return { group, update };
}
