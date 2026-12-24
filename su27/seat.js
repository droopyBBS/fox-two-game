// The K-36 ejection seat: a tall dark back with its two booms and their pale caps, the headrest
// wings, quilted cushions, flat green-grey harness webbing with its buckles and the two red firing
// loops between the knees (the ones that are pulled).
// Built in the same coordinates as the other seats: the caller lowers it by COCKPIT.chairDrop.
import * as THREE from 'three';
import { EJECTION } from '../config/ejection.js';
import { block, cylinder, rounded, tube } from '../cockpit/parts.js';
import { bevel } from './hardware.js';

const SHELL = 0x25292c, PAD = 0x33383a, QUILT = 0x3e4441, CANVAS = 0x8d8a74, STRAP = 0x9a957c, STITCH = 0xc4bfa2;
const METAL = 0xaab0b4, RED = 0xd1291d, YELLOW = 0xd8b21a, PLACARD = 0xb4581c;

// Flat webbing along a curve: short flat pieces laid end to end, with a line of stitching each side.
function webbing(solids, points, wide, colour = STRAP) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const n = 18, m = new THREE.Matrix4(), x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3();
  const across = new THREE.Vector3(1, 0, 0), e = new THREE.Euler(), mid = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const a = curve.getPointAt(i / n), b = curve.getPointAt((i + 1) / n);
    z.subVectors(b, a);
    const long = z.length();
    z.normalize();
    x.copy(across).addScaledVector(z, -across.dot(z)).normalize();
    y.crossVectors(z, x);
    e.setFromRotationMatrix(m.makeBasis(x, y, z));
    mid.addVectors(a, b).multiplyScalar(0.5);
    const turn = [e.x, e.y, e.z];
    solids.add(block(wide, 0.006, long * 1.12), colour, mid.toArray(), turn);
    for (const s of [-1, 1]) solids.add(block(0.0022, 0.0075, long * 0.6), STITCH, mid.clone().addScaledVector(x, s * wide * 0.36).toArray(), turn);
  }
}

export function buildSu27Seat(solids, lean) {
  solids.add(rounded(0.36, 0.09, 0.4, 0.03), PAD, [0, -0.865, -0.02], [-0.12, 0, 0]);
  solids.add(rounded(0.34, 0.7, 0.08, 0.035), PAD, [0, -0.49, 0.32], [lean, 0, 0]);
  solids.add(rounded(0.42, 0.86, 0.09, 0.02), SHELL, [0, -0.47, 0.39], [lean, 0, 0]);
  // Quilted ribs across the two cushions.
  for (let i = 0; i < 4; i++) solids.add(bevel(0.3, 0.022, 0.066, 0.008), QUILT, [0, -0.83 + i * 0.011, -0.16 + i * 0.085], [-0.12, 0, 0]);
  for (let i = -3; i <= 3; i++) solids.add(bevel(0.27, 0.06, 0.02, 0.006), QUILT, [0, -0.49 + i * 0.082 * Math.cos(lean), 0.285 + i * 0.082 * Math.sin(lean)], [lean, 0, 0]);
  for (const side of [-1, 1]) {
    solids.add(rounded(0.045, 0.19, 0.46, 0.015), SHELL, [side * 0.203, -0.88, -0.01], [-0.12, 0, 0]);
    for (let i = 0; i < 4; i++) solids.add(cylinder(0.008, 0.008, 0.006, 8), METAL, [side * 0.228, -0.84 - (i % 2) * 0.08, -0.17 + i * 0.11], [0, 0, Math.PI / 2]);
    // The two telescopic booms beside the headrest, with their pale caps and bands.
    solids.add(cylinder(0.032, 0.032, 0.8, 12), SHELL, [side * 0.235, -0.23, 0.5], [lean, 0, 0]);
    solids.add(cylinder(0.042, 0.042, 0.06, 14), 0x9aa0a4, [side * 0.235, 0.14, 0.715], [lean, 0, 0]);
    for (const k of [-0.2, 0.05]) solids.add(cylinder(0.036, 0.036, 0.014, 14), METAL, [side * 0.235, -0.23 + k * Math.cos(lean), 0.5 + k * Math.sin(lean)], [lean, 0, 0]);
    // Headrest wings.
    solids.add(rounded(0.035, 0.2, 0.13, 0.012), SHELL, [side * 0.135, 0.02, 0.52], [lean * 0.5, 0, 0]);
    webbing(solids, [[side * 0.1, -0.19, 0.42], [side * 0.11, -0.27, 0.25], [side * 0.09, -0.48, 0.137], [side * 0.04, -0.69, 0.035]], 0.04);
    solids.add(rounded(0.048, 0.055, 0.016, 0.005), METAL, [side * 0.1, -0.37, 0.185], [lean, 0, 0]);
    solids.add(rounded(0.024, 0.026, 0.02, 0.004), SHELL, [side * 0.1, -0.37, 0.182], [lean, 0, 0]);
    webbing(solids, [[side * 0.2, -0.8, 0.1], [side * 0.12, -0.71, 0.02], [side * 0.02, -0.695, 0.0]], 0.042);
    solids.add(tube([[side * 0.19, -0.82, -0.14], [side * 0.1, -0.79, -0.19], [side * 0.05, -0.81, -0.12]], 0.008), YELLOW); // leg restraints
  }
  solids.add(cylinder(0.036, 0.036, 0.022, 16), METAL, [0, -0.695, -0.002], [Math.PI / 2 - 0.9, 0, 0]);
  solids.add(cylinder(0.016, 0.016, 0.03, 12), RED, [0, -0.69, -0.008], [Math.PI / 2 - 0.9, 0, 0]);
  // Headrest and the parachute container.
  solids.add(rounded(0.27, 0.25, 0.1, 0.035), SHELL, [0, 0.02, 0.585], [lean * 0.5, 0, 0]);
  solids.add(rounded(0.19, 0.15, 0.05, 0.02), CANVAS, [0, -0.01, 0.52], [lean * 0.5, 0, 0]);
  for (const dy of [-0.045, 0.045]) solids.add(block(0.2, 0.012, 0.004), STRAP, [0, -0.01 + dy, 0.492], [lean * 0.5, 0, 0]);
  // The two red loops, side by side on the front of the seat pan (EJECTION.handle: the grab point).
  const { y, z } = EJECTION.handle;
  for (const side of [-1, 1]) {
    const loop = new THREE.TorusGeometry(0.048, 0.011, 10, 28);
    loop.scale(0.9, 1.35, 1);
    solids.add(loop, RED, [side * 0.05, y, z], [-0.75, 0, side * 0.45]);
  }
  solids.add(block(0.04, y + 0.82, 0.03), SHELL, [0, (y - 0.82) / 2 - 0.02, z + 0.02]);
  solids.add(rounded(0.09, 0.06, 0.03, 0.008), CANVAS, [0, y - 0.07, z + 0.015], [-0.5, 0, 0]);
  solids.add(rounded(0.06, 0.036, 0.008, 0.002), PLACARD, [0, y - 0.066, z + 0.033], [-0.5, 0, 0]);
}
