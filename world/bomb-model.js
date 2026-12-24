// What a GBU-12 looks like: a Mk 82 body with the laser seeker and its four guidance fins on the front
// and the wing kit on the back. One mesh with painted vertex colours. Nose to -z, the middle of the
// bomb at the origin. The tail wings are folded on the pylon and open once it is away. Sizes follow
// public figures; paint and fin shapes are estimates.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GBU12 as B } from '../config/gbu12.js';

const PAINT = { olive: 0x4f5640, grey: 0x8a8f8c, fin: 0x6f756c, dark: 0x1b1e1c, steel: 0x9aa0a3, yellow: 0xd2a922 };
const R = B.width / 2, NOSE = -B.length / 2;

function painted(geometry, hex) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  const c = new THREE.Color(hex);
  const colours = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < colours.length; i += 3) colours.set([c.r, c.g, c.b], i);
  g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  g.deleteAttribute('uv');
  return g;
}

// A turned shape along the body: points [metres behind the nose, radius].
function turned(points, hex) {
  const lathe = new THREE.LatheGeometry(points.map(([z, r]) => new THREE.Vector2(r, NOSE + z)), 16);
  lathe.rotateX(Math.PI / 2);
  return painted(lathe, hex);
}

// Four flat fins set as an X. outline: [metres behind the nose, metres from the centre line].
function fins(outline, hex) {
  return [0, 1, 2, 3].map((k) => {
    const shape = new THREE.Shape(outline.map(([z, out]) => new THREE.Vector2(NOSE + z, out)));
    const flat = new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: false });
    flat.translate(0, 0, -0.006);
    flat.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0)));
    flat.rotateZ(Math.PI / 4 + (k * Math.PI) / 2);
    return painted(flat, hex);
  });
}

function build(open) {
  const L = B.length, reach = open ? B.tail / 2 : R + 0.05;
  return mergeGeometries([
    turned([[0, 0.004], [0.04, 0.07], [0.12, 0.085], [0.13, 0.06]], PAINT.dark),   // the seeker's glass
    turned([[0.02, 0.095], [0.1, 0.1]], PAINT.steel),                               // and its ring tail
    turned([[0.13, 0.05], [0.24, 0.085], [0.75, 0.1], [0.8, R * 0.75]], PAINT.grey), // the guidance section
    turned([[0.8, R * 0.75], [1.05, R * 0.96], [1.3, R], [2.35, R]], PAINT.olive),  // the warhead
    turned([[1.08, R * 1.02], [1.14, R * 1.02]], PAINT.yellow),                     // live explosive band
    turned([[2.35, R], [2.6, R * 0.8], [L - 0.05, R * 0.72], [L, 0.004]], PAINT.grey), // the wing kit
    ...fins([[0.42, 0.08], [0.72, 0.09], [0.72, B.canard / 2], [0.62, B.canard / 2]], PAINT.fin),
    ...fins([[2.55, R * 0.7], [L - 0.04, R * 0.7], [L, reach], [L - 0.28, reach]], PAINT.fin),
  ]);
}

const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
const shared = {};

// open: the tail wings are out. The geometry is shared between copies.
export function buildBomb(open = false) {
  const mesh = new THREE.Mesh(shared[open] ??= build(open), material);
  mesh.frustumCulled = false;
  return mesh;
}
