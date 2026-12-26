// The enemy base's buildings, drawn: a hardened aircraft shelter (an earth-covered concrete arch, both
// door leaves slid open, after the Soviet shelters made for Su-27s), the heap left of a destroyed one,
// and a control tower, barrack blocks, a store shed and fuel tanks, with the defences' earth banks. Its shapes follow
// ENEMY_BASE.shelterParts and .buildings, which are what you crash into. Front is -z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ENEMY_BASE as B } from '../config/enemy-base.js';
import { paint, box } from './ground-target-models.js';
import { addGrain } from './enemy-texture.js';
import { revetments } from './enemy-earthworks.js';

const EARTH = 0x8a7350, EARTH_TOP = 0x97805a, BANK = 0x927a54, CONCRETE = 0xaaa393, LIP = 0x99937f, JOINT = 0x6c685c, INSIDE = 0x55514a, FLOOR = 0x6e6a60;
const STEEL = 0x5d6150, DARK = 0x2e2c27, BURNT = 0x34302b, WALL = 0xc2b394, ROOF = 0x8a5540, GLASS = 0x263840, WHITE = 0xc9c6bb;

// A flat panel through corners [right, up, forward], facing towards `way`.
function panel(colour, corners, way) {
  const p = corners.map(([x, up, f]) => new THREE.Vector3(x, up, -f));
  const n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0]));
  if (n.dot(new THREE.Vector3(way[0], way[1], -way[2])) < 0) p.reverse();
  const points = [];
  for (let i = 1; i < p.length - 1; i++) points.push(p[0], p[i], p[i + 1]);
  const g = new THREE.BufferGeometry().setFromPoints(points);
  g.computeVertexNormals();
  return paint(g, colour);
}

export function shelter() {
  // The arch from the front, outside and inside, [right, up]: one half, then mirrored. The inside
  // follows shelterParts, what you crash into.
  const whole = (half) => [...half, ...half.slice(0, -1).reverse().map(([x, up]) => [-x, up])];
  const out = whole([[-10, 0], [-10, 4.6], [-9.5, 5.9], [-8.6, 7], [-7, 7.75], [-4, 8], [0, 8.05]]);
  const inner = whole([[-8.4, 0], [-8.4, 4.6], [-7.67, 5.23], [-6.93, 5.87], [-6.2, 6.5], [-3, 6.5], [0, 6.5]]);
  const back = -13, front = 13, lip = front - 0.7;
  const parts = [];
  for (let i = 0; i < out.length - 1; i++) {
    const [a, b, c, d] = [out[i], out[i + 1], inner[i + 1], inner[i]];
    const way = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 2, 0];
    parts.push(panel(a[1] > 7.5 && b[1] > 7.5 ? EARTH_TOP : EARTH, [[a[0], a[1], back], [b[0], b[1], back], [b[0], b[1], lip], [a[0], a[1], lip]], way));
    parts.push(panel(INSIDE, [[d[0], d[1], back + 1], [c[0], c[1], back + 1], [c[0], c[1], front], [d[0], d[1], front]], [-way[0], -way[1], 0]));
    // The concrete arch shows at the door end: its face, and a lip where the earth stops.
    parts.push(panel(CONCRETE, [[a[0], a[1], front], [b[0], b[1], front], [c[0], c[1], front], [d[0], d[1], front]], [0, 0, 1]));
    parts.push(panel(LIP, [[a[0], a[1], lip], [b[0], b[1], lip], [b[0], b[1], front], [a[0], a[1], front]], way));
    parts.push(panel(EARTH, [[a[0], a[1], back], [b[0], b[1], back], [c[0], c[1], back], [d[0], d[1], back]], [0, 0, -1]));
    // A dark joint between the face's two pours of concrete.
    const mid = (p, q, drop) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - drop, front + 0.02];
    parts.push(panel(JOINT, [mid(a, d, 0), mid(b, c, 0), mid(b, c, 0.09), mid(a, d, 0.09)], [0, 0, 1]));
  }
  parts.push(panel(INSIDE, inner.map(([x, up]) => [x, up, back + 1]), [0, 0, 1]));
  parts.push(panel(EARTH, inner.map(([x, up]) => [x, up, back]), [0, 0, -1]));
  parts.push(panel(FLOOR, [[-8.4, 0.05, back + 1], [8.4, 0.05, back + 1], [8.4, 0.05, front], [-8.4, 0.05, front]], [0, 1, 0]));
  // Earth banked against the sides and the back.
  const along = [back, -5, 3, 11];
  for (const x of [-1, 1]) {
    const foot = [[x * 13.8, 0, back - 3], [x * 13.2, 0, -5], [x * 13.8, 0, 3], [x * 12, 0, 11]];
    const top = [3.6, 3.2, 3.5, 1.2].map((up, i) => [x * 10, up, along[i]]);
    for (let i = 0; i < 3; i++) parts.push(panel(BANK, [foot[i], foot[i + 1], top[i + 1], top[i]], [x, 1, 0]));
    parts.push(panel(BANK, [foot[3], top[3], [x * 10, 0, 11]], [0, 0, 1]));
    parts.push(panel(BANK, [foot[0], top[0], [x * 10, 0, back]], [0, 0, -1]));
  }
  parts.push(panel(BANK, [[-13.8, 0, back - 3], [13.8, 0, back - 3], [10, 3.6, back], [-10, 3.6, back]], [0, 1, -1]));
  for (const x of [-3.5, 3.5]) parts.push(box(CONCRETE, 0.8, -7, -6.2, 7.9, 8.7, x), box(DARK, 1, -7.1, -6.1, 8.7, 8.85, x)); // vents
  for (const x of [-1, 1]) {
    parts.push(box(STEEL, 5, 12.2, 13, 0, 6, x * 12.5)); // a door leaf
    for (const at of [10.9, 12.5, 14.1]) parts.push(box(DARK, 0.25, 13, 13.1, 0.2, 5.8, x * at)); // its ribs
    for (const up of [0.9, 4.9]) parts.push(box(DARK, 4.8, 13, 13.06, up, up + 0.18, x * 12.5));
    parts.push(box(CONCRETE, 7, 11.9, 12.2, 6, 6.35, x * 12)); // the rail it hangs from
  }
  return addGrain(mergeGeometries(parts));
}

// What is left: the arch broken into slabs lying over a heap of earth.
export function rubble() {
  const parts = [box(BURNT, 17, -12, 11, 0, 0.5)];
  const slabs = [[-7, 1.4, 6, 7, 0.5], [6.5, 1.7, -5, 8, -0.6], [0, 1.2, 1, 9, 0.12], [-3, 0.9, -9, 6, -0.25], [4, 1.1, 8, 6, 0.3], [-8, 0.8, -4, 5, -0.45], [8, 0.7, 4, 4, 0.55]];
  slabs.forEach(([x, up, f, size, tilt], k) => {
    const g = new THREE.BoxGeometry(size, 0.7, size * 0.7);
    g.rotateZ(tilt);
    g.rotateY(k * 1.1);
    g.translate(x, up, -f);
    parts.push(paint(g, k % 3 === 0 ? CONCRETE : k % 3 === 1 ? INSIDE : EARTH));
  });
  const door = new THREE.BoxGeometry(5, 0.4, 6);
  door.rotateX(0.25);
  door.translate(11, 0.9, -12);
  parts.push(paint(door, STEEL));
  return addGrain(mergeGeometries(parts));
}

function cylinder(colour, top, bottom, up0, up1, sides = 16) {
  const g = new THREE.CylinderGeometry(top, bottom, up1 - up0, sides);
  g.translate(0, (up0 + up1) / 2, 0);
  return paint(g, colour);
}

// Each is drawn about its own middle, width along x (east), length along z (north), inside its box.
const SHAPES = {
  tower: ({ width: w, height: h }) => [
    box(WALL, w * 0.55, -w * 0.275, w * 0.275, 0, h - 5),
    box(CONCRETE, w, -w / 2, w / 2, h - 5, h - 4.3),
    box(GLASS, w * 0.8, -w * 0.4, w * 0.4, h - 4.3, h - 1.6),
    box(CONCRETE, w * 0.92, -w * 0.46, w * 0.46, h - 1.6, h - 1),
    box(DARK, 0.3, -0.15, 0.15, h - 1, h),
  ],
  barrack: ({ width: w, length: l, height: h }) => {
    const parts = [
      box(WALL, w, -l / 2, l / 2, 0, h - 1.6),
      panel(ROOF, [[-w / 2, h - 1.6, -l / 2], [0, h, -l / 2], [0, h, l / 2], [-w / 2, h - 1.6, l / 2]], [-1, 2, 0]),
      panel(ROOF, [[w / 2, h - 1.6, -l / 2], [0, h, -l / 2], [0, h, l / 2], [w / 2, h - 1.6, l / 2]], [1, 2, 0]),
      panel(WALL, [[-w / 2, h - 1.6, l / 2], [0, h, l / 2], [w / 2, h - 1.6, l / 2]], [0, 0, 1]),
      panel(WALL, [[-w / 2, h - 1.6, -l / 2], [0, h, -l / 2], [w / 2, h - 1.6, -l / 2]], [0, 0, -1]),
    ];
    for (let f = -l / 2 + 3; f < l / 2 - 2; f += 4) for (const x of [-1, 1]) parts.push(box(GLASS, 0.1, f, f + 1.4, 1.1, 2.4, x * w / 2));
    return parts;
  },
  store: ({ width: w, length: l, height: h }) => [
    box(STEEL, w, -l / 2, l / 2, 0, h - 1),
    box(CONCRETE, w * 0.9, -l * 0.47, l * 0.47, h - 1, h),
    box(DARK, 0.2, -3, 3, 0, h - 2, -w / 2),
  ],
  tank: ({ width: w, height: h }) => [cylinder(WHITE, w / 2, w / 2, 0, h - 0.8), cylinder(CONCRETE, w / 5, w / 2, h - 0.8, h)],
};

// Every building and the defences' earth banks in one geometry, placed in the world (x east, z south).
export const buildings = () => addGrain(mergeGeometries([
  ...B.buildings.flatMap((b) => SHAPES[b.kind](b).map((g) => g.translate(b.east, 0, -b.north))),
  ...revetments(B.defences, (B.defenceHeading * Math.PI) / 180),
]));
