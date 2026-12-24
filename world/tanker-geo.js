// Shape helpers for the tanker: everything becomes one kind of geometry (position, normal, uv,
// colour, not indexed) so it can be merged into very few draw calls.
import * as THREE from 'three';

export const ATLAS = 2048; // the painted picture, pixels square (tanker-paint*.js)
// Places in the picture: [left, top, width, height] in pixels.
export const REGION = {
  body: [0, 0, 2048, 1024],       // u: nose to tail, v: round the fuselage from the top, left side first
  underRight: [0, 1024, 1024, 448], underLeft: [1024, 1024, 1024, 448], // u: root to tip, v: front to back
  upper: [0, 1472, 1024, 448], fin: [1024, 1472, 576, 576],
  white: [1900, 1900, 148, 148],  // plain parts point here and take their colour from the vertices
};

export function uvIn(region, u, v) {
  const [x, y, w, h] = region;
  return [(x + u * w) / ATLAS, 1 - (y + v * h) / ATLAS];
}
const WHITE = uvIn(REGION.white, 0.5, 0.5);

function finish(g, hex, uvs) {
  const n = g.attributes.position.count, c = new THREE.Color(hex);
  const color = new Float32Array(n * 3), uv = uvs ?? new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    color.set([c.r, c.g, c.b], i * 3);
    if (!uvs) uv.set(WHITE, i * 2);
  }
  g.setAttribute('color', new THREE.BufferAttribute(color, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

// Any Three.js shape in one plain colour, moved and turned into place.
export function solid(geometry, hex, position = [0, 0, 0], rotation = [0, 0, 0]) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  g.applyMatrix4(new THREE.Matrix4().compose(
    new THREE.Vector3(...position),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),
    new THREE.Vector3(1, 1, 1),
  ));
  if (!g.attributes.normal) g.computeVertexNormals();
  return finish(g, hex);
}

// A skin stretched over rings of points. Each ring is a list of [x, y, z, u, v] (u, v in the atlas,
// or left out for a plain colour). The faces look outwards when the ring runs anticlockwise seen
// from the end of the ring list; flip turns them over (for the mirrored side). `closed` smooths
// the seam where a ring meets itself.
export function loft(rings, { hex = 0xffffff, flip = false, closed = false } = {}) {
  const n = rings[0].length, position = [], uv = [], index = [];
  for (const ring of rings) for (const p of ring) {
    position.push(p[0], p[1], p[2]);
    uv.push(...(p.length > 3 ? [p[3], p[4]] : WHITE));
  }
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n - 1; i++) {
    const a = r * n + i, b = a + 1, c = a + n, d = c + 1;
    if (flip) index.push(a, c, b, b, c, d);
    else index.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  if (closed) {
    const normal = g.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3();
    for (let r = 0; r < rings.length; r++) {
      a.fromBufferAttribute(normal, r * n);
      b.fromBufferAttribute(normal, r * n + n - 1);
      a.add(b).normalize();
      normal.setXYZ(r * n, a.x, a.y, a.z);
      normal.setXYZ(r * n + n - 1, a.x, a.y, a.z);
    }
  }
  const flat = g.toNonIndexed();
  return finish(flat, hex, flat.attributes.uv.array);
}

// A round shape turned about the Z axis: profile is [z, radius] pairs in order of rising z.
export function turned(profile, { hex, segments = 20, inside = false, squash = 1 } = {}) {
  const rings = profile.map(([z, r]) => Array.from({ length: segments + 1 }, (_, i) => {
    const a = (i / segments) * Math.PI * 2;
    return [Math.cos(a) * r, Math.sin(a) * r * squash, z];
  }));
  return loft(rings, { hex, closed: true, flip: inside });
}

// A flat panel between corner points (in order round the edge), seen from the side they run anticlockwise.
export function panel(points, hex) {
  const position = [];
  for (let i = 1; i < points.length - 1; i++) position.push(...points[0], ...points[i], ...points[i + 1]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.computeVertexNormals();
  return finish(g, hex);
}

// A straight round bar from one point to another.
export function bar(from, to, radius, hex, sides = 6) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), way = b.clone().sub(a);
  const g = new THREE.CylinderGeometry(radius, radius, way.length(), sides).toNonIndexed();
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize()));
  g.translate(...a.add(b).multiplyScalar(0.5).toArray());
  return finish(g, hex);
}
