// The LAU-118, the HARM's launcher under an F-16 pylon: a long shallow box with sloped ends, its
// rail lips underneath and rows of fasteners along the sides, from photos of the real one. One mesh.
// The origin is the station point (world/jet-stores.js); nose to -z. Numbers in config/harm.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { HARM } from '../config/harm.js';

const L = HARM.launcher;
const material = new THREE.MeshLambertMaterial({ vertexColors: true });
let shape = null;

function painted(geometry, hex) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  const c = new THREE.Color(hex);
  const colours = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < colours.length; i += 3) colours.set([c.r, c.g, c.b], i);
  g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  g.deleteAttribute('uv');
  return g;
}

function build() {
  // Places along the missile (metres behind its nose) in the station's own z.
  const at = (d) => d - HARM.length / 2 - HARM.ahead;
  const front = at(L.from), back = at(L.to), mid = (front + back) / 2, long = back - front;
  const bottom = L.top - L.height;
  const box = (wide, tall, deep, y, z, hex) => painted(new THREE.BoxGeometry(wide, tall, deep).translate(0, y, z), hex);

  // The side view, extruded across: the ends slope back from the top towards the bottom.
  const side = new THREE.Shape([[front, L.top], [back, L.top], [back - 0.05, bottom], [front + 0.16, bottom], [front, bottom + 0.07]]
    .map(([z, y]) => new THREE.Vector2(z, y)));
  const body = new THREE.ExtrudeGeometry(side, { depth: L.width, bevelEnabled: false });
  body.translate(0, 0, -L.width / 2);
  body.rotateY(-Math.PI / 2); // the shape's x becomes z

  const parts = [painted(body, L.color)];
  for (const s of [-1, 1]) { // the rail lips the missile's hangers slide in
    parts.push(painted(new THREE.BoxGeometry(0.018, 0.022, long - 0.25).translate(s * 0.032, bottom - 0.008, mid + 0.05), L.dark));
    for (let k = 0; k < 11; k++) {
      const z = front + 0.2 + (k * (long - 0.35)) / 10;
      parts.push(painted(new THREE.BoxGeometry(0.004, 0.014, 0.014).translate(s * (L.width / 2 + 0.001), bottom + 0.035, z), L.dark));
    }
  }
  parts.push(
    box(L.width + 0.012, 0.018, long - 0.3, L.top - 0.04, mid, L.color), // a lengthwise stiffener
    box(0.05, 0.03, 0.18, bottom - 0.002, front + 0.28, L.dark),         // the front stop
  );
  return mergeGeometries(parts);
}

export function buildHarmLauncher() {
  const mesh = new THREE.Mesh(shape ??= build(), material);
  mesh.frustumCulled = false;
  return mesh;
}
