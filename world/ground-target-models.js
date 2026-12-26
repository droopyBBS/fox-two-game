// The parked vehicles' shapes: a Ural-4320 6x6 truck with its canvas up and a T-72 tank, each one
// merged, vertex-coloured geometry. Front is -z, up is +y, the origin is on the ground in the middle.
// Matched from photos on Wikimedia Commons; sizes from Wikipedia. Made to read from far above.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const OLIVE = 0x47502f, CAB_ROOF = 0x586140, CANVAS = 0x77775a, CANVAS_SIDE = 0x5e5f45;
const RUBBER = 0x1b1b19, STEEL = 0x2b2d26, GLASS = 0x1c2a31, TANK = 0x3d4a2c, TANK_TOP = 0x4b5936, DARK = 0x262b1c;

export function paint(geometry, colour) {
  const out = geometry.index ? geometry.toNonIndexed() : geometry;
  out.deleteAttribute('uv');
  const c = new THREE.Color(colour), count = out.attributes.position.count;
  const colours = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) colours.set([c.r, c.g, c.b], i * 3);
  out.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return out;
}

// A convex solid from a side view, corners [forward, up] in order, `width` wide at the bottom of each
// corner; narrow(up) can pull the sides in higher up. x: how far right of the middle it sits.
export function prism(colour, corners, width, x = 0, narrow = () => 1) {
  const side = (s) => corners.map(([f, up]) => new THREE.Vector3(x + s * narrow(up) * width / 2, up, -f));
  const left = side(-1), right = side(1);
  const middle = [...left, ...right].reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(left.length * 2);
  const points = [];
  const edge = new THREE.Vector3(), other = new THREE.Vector3();
  const triangle = (a, b, c) => {
    const n = edge.subVectors(b, a).cross(other.subVectors(c, a));
    const outward = n.dot(other.copy(a).add(b).add(c).divideScalar(3).sub(middle)) > 0;
    points.push(...(outward ? [a, b, c] : [a, c, b]));
  };
  for (let i = 0; i < corners.length; i++) {
    const j = (i + 1) % corners.length;
    triangle(left[i], left[j], right[j]);
    triangle(left[i], right[j], right[i]);
    if (i > 0 && j > 0) { triangle(left[0], left[i], left[j]); triangle(right[0], right[i], right[j]); }
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  geometry.computeVertexNormals();
  return paint(geometry, colour);
}

export const box = (colour, width, f0, f1, up0, up1, x = 0) => prism(colour, [[f0, up0], [f1, up0], [f1, up1], [f0, up1]], width, x);

// A wheel or drum lying across the vehicle.
export function drum(colour, radius, width, x, up, f, sides = 8) {
  const g = new THREE.CylinderGeometry(radius, radius, width, sides);
  g.rotateZ(Math.PI / 2);
  g.translate(x, up, -f);
  return paint(g, colour);
}

function truck() {
  const parts = [
    box(STEEL, 1.1, -3.6, 3.3, 0.75, 1.05),                          // the frame
    box(STEEL, 2.5, 3.45, 3.7, 0.8, 1.1),                            // the wide front bumper
    // The long narrow bonnet, sloping down to the flat grille.
    prism(OLIVE, [[1.5, 1.05], [3.45, 1.05], [3.45, 1.95], [1.5, 2.2]], 1.45),
    // The cab, its windscreen leaning back.
    prism(OLIVE, [[0.1, 1.05], [1.6, 1.05], [1.6, 2.1], [1.4, 2.75], [0.1, 2.75]], 2.35),
    prism(GLASS, [[1.56, 2.2], [1.63, 2.2], [1.45, 2.66], [1.38, 2.66]], 2.05),
    box(CAB_ROOF, 2.2, 0.15, 1.3, 2.75, 2.82),
    box(OLIVE, 2.5, -3.7, -0.35, 1.3, 1.85),                         // the cargo bed
    // The canvas tilt, its roof rounded off.
    prism(CANVAS_SIDE, [[-3.68, 1.85], [-0.38, 1.85], [-0.38, 2.65], [-3.68, 2.65]], 2.46),
    prism(CANVAS, [[-3.68, 2.65], [-0.38, 2.65], [-0.38, 3.0], [-3.68, 3.0]], 2.46, 0, (up) => (up > 2.8 ? 0.6 : 1)),
    drum(RUBBER, 0.55, 0.35, -0.75, 1.75, -0.1),                     // the spare behind the cab
  ];
  for (const x of [-1, 1]) {
    for (const f of [2.55, -1.55, -2.95]) parts.push(drum(RUBBER, 0.62, 0.45, x * 1.02, 0.62, f, 10));
    parts.push(prism(OLIVE, [[1.6, 1.2], [3.35, 1.2], [3.1, 1.4], [1.9, 1.4]], 0.55, x * 0.98)); // front mudguard
  }
  return mergeGeometries(parts);
}

function tank() {
  const parts = [
    // The hull between the tracks: a long shallow nose slope and a flat deck.
    prism(TANK, [[-3.4, 0.5], [2.7, 0.5], [3.45, 1.05], [2.0, 1.4], [-3.4, 1.4]], 2.4),
    box(DARK, 2.0, -3.2, -1.5, 1.4, 1.47),                           // engine grilles
  ];
  for (const x of [-1, 1]) {
    parts.push(prism(STEEL, [[-3.1, 0.05], [2.9, 0.05], [3.45, 0.75], [3.2, 0.95], [-3.45, 0.95], [-3.45, 0.55]], 0.55, x * 1.5));
    parts.push(box(TANK_TOP, 0.62, -3.4, 3.4, 0.98, 1.12, x * 1.49));  // mudguard and stowage along the top
    parts.push(box(TANK, 0.06, -3.2, 3.1, 0.65, 1.0, x * 1.79));       // side skirt
    for (let k = 0; k < 6; k++) parts.push(drum(DARK, 0.38, 0.06, x * 1.79, 0.42, -2.55 + k * 0.99));
    parts.push(drum(TANK, 0.3, 1.0, x * 0.75, 1.3, -3.6));             // the two long-range fuel drums
  }
  // The low round turret: a squashed, tapering dome.
  for (const [colour, bottom, top, up0, up1] of [[TANK, 1.45, 1.35, 1.4, 1.75], [TANK_TOP, 1.35, 0.85, 1.75, 2.15]]) {
    const g = new THREE.CylinderGeometry(top, bottom, up1 - up0, 12);
    g.scale(1, 1, 1.08);
    g.translate(0, (up0 + up1) / 2, -0.25);
    parts.push(paint(g, colour));
  }
  parts.push(box(TANK, 1.7, -2.15, -1.1, 1.55, 1.95));                 // the bin on the back of the turret
  const cupola = new THREE.CylinderGeometry(0.34, 0.38, 0.24, 8);
  cupola.translate(0.55, 2.24, 0.45);
  parts.push(paint(cupola, DARK));
  // The long 125 mm gun with its thicker middle.
  for (const [radius, f0, f1] of [[0.11, 1.1, 6.1], [0.16, 3.3, 4.1]]) {
    const g = new THREE.CylinderGeometry(radius, radius, f1 - f0, 8);
    g.rotateX(Math.PI / 2);
    g.translate(0, 1.78, -(f0 + f1) / 2);
    parts.push(paint(g, TANK_TOP));
  }
  return mergeGeometries(parts);
}

export const buildVehicle = { truck, tank };
