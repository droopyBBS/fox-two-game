// The A-10's cockpit walls above the side consoles: grey quilted padding under the sill, the black
// air duct under the sill rail (sills.js), and the oxygen hose behind the right console.
import * as THREE from 'three';
import { TOP } from '../config/a10-layout.js';
import { block, cylinder, tube } from '../cockpit/parts.js';

const BLACK = 0x17181a, DARK = 0x2a2e32, METAL = 0x8a9096, HOSE = 0x4d5348;
const FRONT = -0.69, BACK = 0.5, HIGH = -0.492, FACE = 0.518;
const DIAMOND = 0.075; // across one quilted diamond

function quilt(g, pw, ph) {
  const k = pw / (BACK - FRONT), step = DIAMOND * k;
  g.fillStyle = '#6a7077';
  g.fillRect(0, 0, pw, ph);
  for (const [colour, shift] of [['#81878e', 2], ['#474c52', 0]]) { // a lit edge beside each seam
    g.strokeStyle = colour;
    g.lineWidth = 2;
    for (let x = -ph; x < pw + ph; x += step) {
      for (const s of [-1, 1]) {
        g.beginPath(); g.moveTo(x + shift, 0); g.lineTo(x + s * ph + shift, ph); g.stroke();
      }
    }
  }
}

export function buildA10SideWalls(solids, decals) {
  for (const s of [-1, 1]) {
    decals.add(BACK - FRONT, HIGH - TOP, quilt, [s * FACE, (HIGH + TOP) / 2, (FRONT + BACK) / 2], [0, -s * Math.PI / 2, 0], { density: 560 });
    solids.add(block(0.006, 0.01, BACK - FRONT), METAL, [s * 0.516, TOP + 0.006, (FRONT + BACK) / 2]); // the strip holding it
    // The air duct along under the sill, with its outlet and clamps.
    solids.add(tube([[s * 0.495, -0.55, -0.6], [s * 0.492, -0.555, -0.2], [s * 0.495, -0.55, 0.25], [s * 0.497, -0.56, 0.45]], 0.017, 24), BLACK);
    for (const z of [-0.4, -0.12, 0.16]) solids.add(cylinder(0.02, 0.02, 0.012, 12), METAL, [s * 0.493, -0.553, z], [Math.PI / 2, 0, 0]);
  }
  solids.add(cylinder(0.02, 0.022, 0.03, 14), METAL, [-0.485, -0.572, -0.28], [0, 0, Math.PI / 2]); // left: a round knob
  // The ribbed oxygen hose, from the regulator panel back past the seat.
  const path = new THREE.CatmullRomCurve3([[0.508, -0.7, 0.12], [0.508, -0.64, 0.2], [0.49, -0.65, 0.31], [0.43, -0.68, 0.38], [0.31, -0.66, 0.42]].map((p) => new THREE.Vector3(...p)));
  solids.add(new THREE.TubeGeometry(path, 32, 0.012, 8, false), HOSE);
  const ring = new THREE.TorusGeometry(0.0128, 0.003, 4, 8), ahead = new THREE.Vector3(0, 0, 1), euler = new THREE.Euler();
  const turn = new THREE.Quaternion();
  for (let i = 1; i < 24; i++) {
    euler.setFromQuaternion(turn.setFromUnitVectors(ahead, path.getTangentAt(i / 24)));
    solids.add(ring, HOSE, path.getPointAt(i / 24).toArray(), [euler.x, euler.y, euler.z]);
  }
}
