// The carrier's hull below the flight deck, and the catwalks and safety nets along the deck edge. Looks only
// (the crash boxes are CARRIER_BOXES in config/carrier.js). The hull is lofted from the deck outline: it starts
// at the deck's own edge, so there is never a gap under the angled deck, drops to a knuckle (no wider than
// the crash hull, 34 m a side) and flares in to a narrower waterline. Under the port overhang the slope
// is the deck's big sponson. Nothing is drawn in the keep-out round the optical landing aid.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CARRIER, LANDING } from '../config/carrier.js';
import { fromStrip } from '../sim/carrier.js';
import { hullTexture, netTexture } from './carrier-hull-texture.js';

const { deckHeight, hullHalfWidth, outline } = CARRIER;
const KNUCKLE = 9.5;                       // height of the hull's knuckle above the sea (estimate)
const WATERLINE = 0.8;                     // the waterline is this fraction of the knuckle's width; the bow narrows it more
const STATIONS = [-166.5, -130, -90, -50, -10, 30, 60, 76, 95, 100, 115, 130, 150, 158, 162, 166.5];
const KEEP_CLEAR = 14;                     // metres round the landing aid where no catwalk, net or post is drawn
const lens = fromStrip(LANDING.lens.along, -LANDING.lens.aside);
const nearLens = (x, y) => Math.hypot(x - lens.x, y - lens.y) < KEEP_CLEAR;

// The deck outline's port and starboard y at a given x.
function edges(x) {
  const ys = [];
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % outline.length];
    if (a[0] !== b[0] && (a[0] - x) * (b[0] - x) <= 0) ys.push(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]));
  });
  return [Math.min(...ys), Math.max(...ys)];
}

// One cross section: six (across, height) points from the port deck edge round the waterline to the starboard deck edge.
function ring(x, bottom) {
  const [p, s] = edges(x), kp = Math.max(p, -hullHalfWidth), ks = Math.min(s, hullHalfWidth);
  const mid = (kp + ks) / 2, half = ((ks - kp) / 2) * WATERLINE * (x > 60 ? 1 - 0.55 * Math.min(1, (x - 60) / 100) : 1);
  return [[p, bottom], [kp, KNUCKLE], [mid - half, 0], [mid + half, 0], [ks, KNUCKLE], [s, bottom]];
}

export function createHull(slabThickness) {
  const bottom = deckHeight - slabThickness, pos = [], uvs = [], nrm = [];
  const rings = STATIONS.map((x) => ring(x, bottom));
  // A flat piece with its corners given as [x, across, height]; it is turned to face away from the hull's axis.
  // `norm` gives each corner's normal; the side profile's own slope, so the shading is smooth along the ship.
  const face = (corners, axis, norm, uAxis = 0) => {
    let v = corners.map(([x, z, h]) => new THREE.Vector3(x, h, z));
    const n = new THREE.Vector3().subVectors(v[1], v[0]).cross(new THREE.Vector3().subVectors(v[2], v[0]));
    const mid = v.reduce((m, p) => m.add(p), new THREE.Vector3()).multiplyScalar(1 / v.length);
    if (n.dot(mid.sub(axis)) < 0) { v = v.reverse(); corners = corners.slice().reverse(); norm = norm.slice().reverse(); }
    for (let k = 1; k < v.length - 1; k++) for (const i of [0, k, k + 1]) { pos.push(v[i].x, v[i].y, v[i].z); uvs.push(corners[i][uAxis], corners[i][2] + 1); nrm.push(...norm[i]); }
  };
  for (let i = 0; i < STATIONS.length - 1; i++) {
    const [r0, r1, x0, x1] = [rings[i], rings[i + 1], STATIONS[i], STATIONS[i + 1]];
    const axis = new THREE.Vector3((x0 + x1) / 2, 8, (r0[1][0] + r0[4][0] + r1[1][0] + r1[4][0]) / 4);
    const slope = (r, k) => { const dz = r[k + 1][0] - r[k][0], dh = r[k + 1][1] - r[k][1], l = Math.hypot(dz, dh); return [0, -dz / l, dh / l]; };
    for (const k of [0, 1, 3, 4]) face([[x0, ...r0[k]], [x0, ...r0[k + 1]], [x1, ...r1[k + 1]], [x1, ...r1[k]]], axis, [slope(r0, k), slope(r0, k), slope(r1, k), slope(r1, k)]);
  }
  face(rings[0].map((p) => [STATIONS[0], ...p]), new THREE.Vector3(0, 8, (rings[0][1][0] + rings[0][4][0]) / 2), rings[0].map(() => [-1, 0, 0]), 1); // the stern, its picture running across
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: hullTexture() }));
}

function box(x0, x1, h0, h1, z0, z1, color) {
  const g = new THREE.BoxGeometry(x1 - x0, h1 - h0, z1 - z0).toNonIndexed();
  g.translate((x0 + x1) / 2, (h0 + h1) / 2, (z0 + z1) / 2);
  g.deleteAttribute('uv');
  const c = new THREE.Color(color), rgb = [];
  for (let i = 0; i < g.attributes.position.count; i++) rgb.push(c.r, c.g, c.b);
  g.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
  return g;
}

// Catwalks, posts and gun-tub sponsons (one dark mesh) and the nets (one see-through mesh), all round the deck edge.
export function createGallery(slabThickness) {
  const solid = [], nets = [], walk = deckHeight - slabThickness - 1.5, reach = 3.2;
  for (let s = 0; s < outline.length - 1; s++) {                      // every edge but the stern
    const a = outline[s], b = outline[s + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), pieces = Math.max(1, Math.round(len / 3));
    const dx = (b[0] - a[0]) / len, dy = (b[1] - a[1]) / len, step = len / pieces; // inwards is (-dy, dx) on every edge
    for (let i = 0; i < pieces; i++) {
      const p = [a[0] + dx * step * i, a[1] + dy * step * i], q = [p[0] + dx * step, p[1] + dy * step], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      if (nearLens(mx, my)) continue;
      const c = [p, q, [q[0] - dy * reach, q[1] + dx * reach], [p[0] - dy * reach, p[1] + dx * reach]];
      const flat = [0, 1, 2, 0, 2, 3].flatMap((k) => [c[k][0], walk, c[k][1]]);
      const plate = new THREE.BufferGeometry();
      plate.setAttribute('position', new THREE.Float32BufferAttribute(flat, 3));
      plate.setAttribute('color', new THREE.Float32BufferAttribute(flat.map((_, k) => [0.2, 0.22, 0.24][k % 3]), 3));
      plate.computeVertexNormals();
      solid.push(plate, box(p[0] - 0.05, p[0] + 0.05, walk, walk + 1.5, p[1] - 0.05, p[1] + 0.05, 0x30353a));  // the catwalk plate and a net post
      const net = new THREE.PlaneGeometry(step, 1.5);                                                          // the net: a vertical sheet along the edge
      net.rotateY(Math.atan2(-dy, dx));
      net.translate(mx, walk + 0.75, my);
      const uv = net.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * step / 0.8, uv.getY(k) * 1.5 / 0.8);
      nets.push(net);
    }
  }
  for (const [x, side] of [[-125, 1], [-20, 1], [55, 1], [-125, -1], [40, -1]]) { // gun tubs hung on the deck edge
    const y = edges(x)[side < 0 ? 0 : 1];
    if (!nearLens(x, y)) solid.push(box(x, x + 8, walk - 3.2, walk - 0.2, y - 1.8, y + 1.8, 0x5d666d));
  }
  const group = new THREE.Group();
  group.add(new THREE.Mesh(mergeGeometries(solid.map((g) => { g.deleteAttribute('uv'); return g; })), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })),
    new THREE.Mesh(mergeGeometries(nets), new THREE.MeshLambertMaterial({ map: netTexture(), alphaTest: 0.4, side: THREE.DoubleSide })));
  return group;
}
