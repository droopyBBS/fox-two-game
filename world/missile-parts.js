// The shapes and paints the missile models are built from (missile-model.js, missile-model-ru.js).
import * as THREE from 'three';

export const PAINT = {
  body: 0xcfd2d3, warm: 0xc4c0b6, dark: 0x181b20, steel: 0x8b9196, nozzle: 0x2a2623, burnt: 0x4d3f33,
  yellow: 0xd2a922, brown: 0x6b4a2a, radome: 0xdcddd8, tip: 0x5f5f5c, blue: 0x2d5ea8, fin: 0xb7bbbd, fin2: 0x9ea3a6,
};
const SIDES = 20;

export const painted = (geometry, hex) => {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  const c = new THREE.Color(hex);
  const colours = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < colours.length; i += 3) colours.set([c.r, c.g, c.b], i);
  g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  g.deleteAttribute('uv');
  return g;
};

// A turned shape along the body: points [z, radius] from the nose backwards.
export function turned(points, hex) {
  const lathe = new THREE.LatheGeometry(points.map(([z, r]) => new THREE.Vector2(r, z)), SIDES);
  lathe.rotateX(Math.PI / 2); // the lathe's up becomes +z
  return painted(lathe, hex);
}

// A band of body between z0 and z1 (radius r), slightly proud so it shows.
export const band = (z0, z1, r, hex) => turned([[z0, r], [z1, r]], hex);

// An ogive nose from z0 (the tip) back to z1, up to radius r: a rounded point.
export function ogive(z0, z1, r, hex, blunt = 0) {
  const points = [];
  for (let k = 0; k <= 8; k++) {
    const t = k / 8;
    points.push([z0 + (z1 - z0) * t, Math.max(blunt, r * Math.sqrt(1 - (1 - t) ** 2.0))]);
  }
  return turned(points, hex);
}

// One flat fin sticking out from the body at angle `turn` (radians round the z axis).
// root: [front, back] along the body at the body surface; tip: the same at the far edge; span: how far out.
export function fin(root, tip, span, thick, radius, turn, hex) {
  const shape = new THREE.Shape([[root[0], 0], [root[1], 0], [tip[1], span], [tip[0], span]].map(([a, b]) => new THREE.Vector2(a, b)));
  const flat = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false });
  flat.translate(0, 0, -thick / 2); // x along the body, y outwards, z across: turn it so x is the body's z
  flat.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0)));
  flat.translate(0, radius * 0.8, 0);
  flat.rotateZ(turn);
  return painted(flat, hex);
}
export const fourFins = (root, tip, span, thick, radius, hex, offset = Math.PI / 4) =>
  [0, 1, 2, 3].map((k) => fin(root, tip, span, thick, radius, offset + (k * Math.PI) / 2, hex));
