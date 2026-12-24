// Nose, strakes, spine, belly, air intake and engine exhaust.
import * as THREE from 'three';
import { COLORS as C, block, cylinder } from './parts.js';
import { PAINT, skin, smooth, painted, arc } from './exterior-shapes.js';
import { buildFront, NOSE_END } from './exterior-front.js';

export function buildBody(solids) {
  nose(solids);
  buildFront(solids);
  for (const side of [-1, 1]) blend(solids, side);
  spine(solids);
  belly(solids);
}

function nose(solids) {
  // Nearly round in cross-section, with one continuous curve from the tip back.
  painted(solids, [[-3.3, 0.22, -0.85, -1.2], [-2.95, 0.35, -0.745, -1.29], [-2.65, 0.47, -0.66, -1.355], NOSE_END]);
  painted(solids, [[-3.62, 0.005, -1.015, -1.025], [-3.56, 0.045, -0.98, -1.06], [-3.48, 0.105, -0.935, -1.11],
    [-3.39, 0.165, -0.89, -1.16], [-3.3, 0.22, -0.85, -1.2]]); // tip cone
  solids.add(cylinder(0.006, 0.02, 0.9, 8), C.metal, [0, -1.02, -4.05], [Math.PI / 2, 0, 0]); // air data probe
}

// Body and wing root flow into each other: from the canopy sill out to a sharp edge
// (the strake) that widens into the wing.
function blend(solids, side) {
  // [z, width of the edge from the centre, height of the sill end]
  const stations = smooth([
    [-1.3, 0.62, -0.5], [-0.9, 0.68, -0.4], [-0.2, 0.76, -0.385], [0.45, 0.93, -0.385],
    [1.1, 1.05, -0.385], [1.75, 1.23, -0.38], [2.8, 1.43, -0.5], [4.2, 1.35, -0.62], [6.2, 1.28, -0.72], [7.5, 1.1, -0.8],
  ]);
  const across = (z, points) => new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(side * x, y, z)))
    .getPoints(14).map((p) => p.toArray());
  solids.add(skin(stations.map(([z, w, top]) => across(z, [
    [0.5, top], [0.56, top - 0.14], [0.56 + (w - 0.56) * 0.3, top - 0.42], [0.56 + (w - 0.56) * 0.65, -0.99], [w, -1.07],
  ]))), PAINT.top);
  solids.add(skin(stations.map(([z, w]) => across(z, [[w, -1.07], [0.55 + (w - 0.55) * 0.5, -1.17], [0.5, -1.32]]))), PAINT.belly);
}

function spine(solids) {
  const line = [[0.86, 0.5, -0.17, -1.2], [1.7, 0.48, -0.1, -1.2], [3.2, 0.42, -0.19, -1.2], [5, 0.4, -0.3, -1.2],
    [7, 0.45, -0.28, -1.25], [9.2, 0.5, -0.36, -1.26]];
  painted(solids, line);
  // Fairing just behind the canopy arch, kept low so you can see back to the tail.
  const fairing = [[0.86, 0.46, -0.1, -0.9], [1.2, 0.38, -0.03, -0.9], [1.75, 0.22, -0.11, -0.9], [2.6, 0.02, -0.3, -0.5]];
  solids.add(arc([[0.83, 0.001, -0.4, -0.401], fairing[0]], 0, Math.PI * 2, 36), PAINT.side);
  solids.add(arc(smooth(fairing, 6), 0, Math.PI * 2, 36), PAINT.top);
  // Panel joins across the spine.
  for (const z of [3.2, 4.1, 5, 6.1, 7]) {
    const i = line.findIndex((s) => s[0] >= z);
    const a = line[i - 1], b = line[i], f = (z - a[0]) / (b[0] - a[0]);
    const at = (k) => a[k] + (b[k] - a[k]) * f + (k === 1 || k === 2 ? 0.004 : 0);
    solids.add(arc([[z, at(1), at(2), at(3)], [z + 0.018, at(1), at(2), at(3)]], -1.3, 1.3, 16), PAINT.line);
  }
  // Refuelling door and aerials.
  solids.add(block(0.14, 0.006, 0.5), PAINT.line, [0, -0.135, 2.35], [0.06, 0, 0]);
  for (const [z, y] of [[3.7, -0.16], [5.7, -0.22]]) solids.add(block(0.018, 0.2, 0.16), PAINT.dark, [0, y, z], [-0.35, 0, 0]);
}

// [z, halfWidth, top, bottom]. The belly is kept below the cockpit floor at the front.
// Exported so the landing gear doors can sit flush on them.
export const BELLY = [[-1.3, 0.55, -1.2, -1.4], [-0.5, 0.56, -1.18, -1.55], [0.9, 0.62, -1.17, -1.6], [3, 0.85, -1.05, -1.72],
  [6, 0.9, -0.8, -1.64], [8, 0.66, -0.55, -1.45], [9.2, 0.5, -0.36, -1.26]];
export const INTAKE = [[0.05, 0.67, -1.3, -1.79], [0.9, 0.7, -1.3, -1.8], [3, 0.72, -1.15, -1.8], [4.5, 0.7, -1.15, -1.7]];

function belly(solids) {
  painted(solids, BELLY);
  painted(solids, INTAKE); // air intake under the cockpit
  solids.add(new THREE.CircleGeometry(1, 28).scale(0.625, 0.213, 1), PAINT.inside, [0, -1.545, 0.09]);
  solids.add(new THREE.TorusGeometry(1, 0.04, 6, 28).scale(0.66, 0.245, 1), C.metal, [0, -1.545, 0.06]);
  // Inside the engine nozzle; the flaps round it are in engine-nozzle.js.
  solids.add(new THREE.CircleGeometry(0.44, 24), PAINT.inside, [0, -0.81, 9.3]);
}
