// The Su-27's canopy: a rounded windscreen with a frame hoop, fixed, and behind it the long bubble
// that hinges up at the back.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { SU27 } from '../config/su27-model.js';
import { createSolids, tube } from '../cockpit/parts.js';
import { skin } from './shapes.js';

const SILL = -0.34;

// [z, half width, top]
const SCREEN = [[-1.32, 0.3, -0.3], [-1.1, 0.39, 0.02], [-0.85, 0.44, 0.24], [-0.6, 0.47, 0.38]];
const BUBBLE = [[-0.6, 0.47, 0.38], [-0.1, 0.49, 0.48], [0.45, 0.49, 0.47], [0.95, 0.47, 0.37], [1.4, 0.43, 0.06]];

const arch = ([z, half, top]) => Array.from({ length: 21 }, (_, i) => {
  const a = -Math.PI / 2 + Math.PI * (i / 20);
  const curve = (v) => Math.sign(v) * Math.abs(v) ** 0.85;
  return [curve(Math.sin(a)) * half, SILL + curve(Math.cos(a)) * (top - SILL), z];
});

// The pale grey-blue inner face of a frame, just inside its painted outside, with a row of bolts.
const LINER = 0x8fa6ac, BOLT = 0xc9d0d2;
const inward = ([z, half, top], by) => arch([z, half - by, top - by]);
function lined(solids, row, by, radius, bolts = 24) {
  solids.add(tube(inward(row, by), radius, 40), LINER);
  const points = inward(row, by + radius);
  for (let i = 1; i < bolts; i++) {
    const at = (i / bolts) * (points.length - 1), k = Math.floor(at), t = at - k;
    const p = points[k].map((v, j) => v + (points[Math.min(k + 1, points.length - 1)][j] - v) * t);
    solids.add(new THREE.SphereGeometry(0.0038, 6, 4), BOLT, p);
  }
}

function glass(rows) {
  const mesh = new THREE.Mesh(skin(rows.map(arch)), new THREE.MeshBasicMaterial({
    color: 0x9fc4d6, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false,
  }));
  mesh.position.y = -COCKPIT.railDrop;
  mesh.renderOrder = 1;
  return mesh;
}

// The fixed windscreen: frame into `solids` (lowered by the caller), and its glass as a mesh.
export function createSu27Windscreen(solids) {
  const frame = SU27.paint.frame;
  solids.add(tube(arch(SCREEN.at(-1)), 0.018, 40), frame);
  for (const edge of [0, 20]) solids.add(tube(SCREEN.map((r) => arch(r)[edge]), 0.022, 12), frame);
  solids.add(tube(arch(SCREEN[0]), 0.016, 24), frame);
  for (const edge of [0, 20]) solids.add(tube(SCREEN.map((r) => inward(r, 0.02)[edge]), 0.009, 16), LINER);
  return glass(SCREEN);
}

const HINGE = new THREE.Vector3(0, -0.02 - COCKPIT.railDrop, BUBBLE.at(-1)[0]);
const OPEN = 0.42; // radians

// The part that opens: same interface as the F-16's hood ({ group, set(open) }).
export function createSu27Hood() {
  const group = new THREE.Group();
  group.position.copy(HINGE);
  const hood = new THREE.Group(); // back in cockpit coordinates
  hood.position.copy(HINGE).negate();
  group.add(hood);
  const frame = createSolids();
  const colour = SU27.paint.frame;
  const front = arch([BUBBLE[0][0] + 0.04, BUBBLE[0][1] + 0.004, BUBBLE[0][2] + 0.004]);
  frame.add(tube(front, 0.012, 40), colour);
  frame.add(tube(arch(BUBBLE.at(-1)), 0.03, 30), colour);
  for (const edge of [0, 20]) frame.add(tube(BUBBLE.map((r) => arch(r)[edge]), 0.016, 20), colour);
  lined(frame, [BUBBLE[0][0] + 0.04, BUBBLE[0][1], BUBBLE[0][2]], 0.014, 0.009, 34);
  lined(frame, BUBBLE.at(-1), 0.03, 0.01, 16);
  for (const edge of [0, 20]) frame.add(tube(BUBBLE.map((r) => inward(r, 0.016)[edge]), 0.008, 24), LINER);
  const mesh = frame.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  mesh.position.y = -COCKPIT.railDrop;
  hood.add(mesh, glass(BUBBLE));
  const set = (open) => { group.rotation.x = OPEN * open; };
  return { group, set };
}

