// The A-10's canopy: a flat armoured windscreen in a frame, fixed, and behind it the big bubble that
// opens, hinged at the back. The rear view is very good: nothing but glass above the sills.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { A10 } from '../config/a10-model.js';
import { createSolids } from '../cockpit/parts.js';
import { rod, skin } from './shapes.js';

const FRAME = 0x2b2f33;
const SILL = -0.34;
const HALF = A10.opening.half;
const BOW = { z: -0.62, half: 0.46, top: 0.42 };
// The flat front panel: bottom and top corners.
const FRONT = { z0: -1.3, x0: 0.29, y0: -0.34, z1: -0.69, x1: 0.23, y1: 0.36 };
// The bubble, front to back: [z, half width, top].
const BUBBLE = [[BOW.z, BOW.half, BOW.top], [-0.2, 0.47, 0.49], [0.35, HALF, 0.48], [0.9, 0.45, 0.36], [1.55, 0.4, 0.05]];

const arch = ([z, half, top], sides = 20) => Array.from({ length: sides + 1 }, (_, i) => {
  const a = -Math.PI / 2 + Math.PI * (i / sides);
  const curve = (v) => Math.sign(v) * Math.abs(v) ** 0.82;
  return [curve(Math.sin(a)) * half, SILL + curve(Math.cos(a)) * (top - SILL), z];
});
const hoop = (solids, row, radius) => row.slice(1).forEach((p, i) => rod(solids, row[i], p, radius, FRAME, 6));

function glass(geometry) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    color: 0x9fc4d6, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false,
  }));
  mesh.position.y = -COCKPIT.railDrop;
  mesh.renderOrder = 1;
  return mesh;
}

// The fixed windscreen: frame into `solids` (before lowering), and its glass as a mesh.
export function createA10Windscreen(solids) {
  const { z0, x0, y0, z1, x1, y1 } = FRONT;
  const row = arch([BOW.z, BOW.half, BOW.top]);
  hoop(solids, row, 0.016);
  rod(solids, [-x1, y1, z1], [x1, y1, z1], 0.014, FRAME);
  for (const s of [-1, 1]) {
    rod(solids, [s * x0, y0, z0], [s * x1, y1, z1], 0.013, FRAME);                     // the two front posts
    rod(solids, [s * x1, y1, z1], [s * 0.2, BOW.top - 0.012, BOW.z], 0.01, FRAME);   // and on to the bow
    rod(solids, [s * x0, y0, z0], [s * BOW.half, SILL, BOW.z], 0.02, FRAME);           // the lower sides
  }
  // Panes: the flat front one, and one each side between the post and the bow.
  const front = skin([[[-x0, y0, z0], [x0, y0, z0]], [[-x1, y1, z1], [x1, y1, z1]]]);
  const sides = [-1, 1].map((s) => {
    const half = row.slice(s < 0 ? 0 : 10, s < 0 ? 11 : 21);
    const post = half.map((_, i) => {
      const f = s < 0 ? i / 10 : 1 - i / 10;
      return [s * (x0 + (x1 - x0) * f), y0 + (y1 - y0) * f, z0 + (z1 - z0) * f];
    });
    return glass(skin([post, half]));
  });
  const group = new THREE.Group();
  group.add(glass(front), ...sides);
  return group;
}

const HINGE = new THREE.Vector3(0, -0.02 - COCKPIT.railDrop, 1.62);
const OPEN = 0.4; // radians

// The part that opens: same interface as the F-16's hood ({ group, set(open) }).
export function createA10Hood() {
  const group = new THREE.Group();
  group.position.copy(HINGE);
  const hood = new THREE.Group(); // back in cockpit coordinates
  hood.position.copy(HINGE).negate();
  group.add(hood);
  const frame = createSolids();
  hoop(frame, arch([BOW.z + 0.03, BOW.half + 0.003, BOW.top + 0.003]), 0.011);
  const rows = BUBBLE.map((r) => arch(r));
  hoop(frame, rows[rows.length - 1], 0.03);
  for (const edge of [0, 20]) rows.slice(1).forEach((row, i) => rod(frame, rows[i][edge], row[edge], 0.013, FRAME));
  const mesh = frame.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  mesh.position.y = -COCKPIT.railDrop;
  hood.add(mesh, glass(skin(rows)));
  const set = (open) => { group.rotation.x = OPEN * open; };
  return { group, set };
}
