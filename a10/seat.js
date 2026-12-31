// The A-10C's ACES II ejection seat: the grey bucket, green cushions, the parachute box with the
// headrest, the pitot tubes, the harness and the two yellow loop handles at the front. The handle
// that works is still the small ring between the knees (input/eject-handle.js grabs there).
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { EJECTION } from '../config/ejection.js';
import { block, cylinder, rounded, tube } from '../cockpit/parts.js';
import { strap } from './strap.js';

const FRAME = 0x2b2e31, BUCKET = 0x7b8186, CUSHION = 0x59604a, SEAM = 0x3e4435, PACK = 0x44472f,
  BLACK = 0x121315, YELLOW = 0xe2b71c, WEB = 0x6f7260, METAL = 0xaeb3b7, RED = 0xa8261c, HOSE = 0x3f4638;
const TILT = 0.3;
const back = (y) => 0.4 + (y + 0.62) * Math.tan(TILT); // the back cushion's z at a height

// A yellow loop seen from the side: a flat casting with a slot for the hand.
function loopShape() {
  const path = (p, points) => {
    p.moveTo(...points[0][0]);
    for (const [to, via] of [...points.slice(1), [points[0][0], points[0][1]]]) p.quadraticCurveTo(...via, ...to);
    return p;
  };
  // [z, y] corners, each with the bend leading to it.
  const outer = path(new THREE.Shape(), [[[-0.045, -0.1], [-0.07, -0.09]], [[0.05, -0.1], [0, -0.11]],
    [[0.062, 0.075], [0.066, -0.02]], [[0.025, 0.105], [0.062, 0.108]], [[-0.04, 0.09], [-0.01, 0.108]], [[-0.066, 0.03], [-0.066, 0.078]]]);
  outer.holes.push(path(new THREE.Path(), [[[-0.028, -0.062], [-0.04, -0.035]], [[0.028, -0.062], [0, -0.07]],
    [[0.036, 0.058], [0.04, 0]], [[0.012, 0.07], [0.033, 0.072]], [[-0.024, 0.062], [-0.006, 0.072]], [[-0.042, 0.022], [-0.04, 0.052]]]));
  const g = new THREE.ExtrudeGeometry(outer, { depth: 0.014, curveSegments: 5, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelOffset: -0.004, bevelSegments: 1 });
  g.translate(0, 0, -0.007);
  g.rotateY(-Math.PI / 2); // shape x becomes z
  return g;
}

function loops(solids) {
  const loop = loopShape();
  for (const s of [-1, 1]) {
    const x = s * 0.198;
    solids.add(loop, YELLOW, [x, -0.795, -0.05]);
    for (let i = 0; i < 3; i++) solids.add(block(0.0235, 0.026, 0.007), BLACK, [x, -0.705, -0.07 + i * 0.022], [0.6, 0, 0]); // hazard stripes
    solids.add(block(0.008, 0.13, 0.075), BLACK, [s * 0.183, -0.865, -0.035], [-0.12, 0, 0]); // the guard plate inside it
    solids.add(rounded(0.04, 0.05, 0.16, 0.008), BUCKET, [s * 0.198, -0.915, -0.035]);        // its housing
  }
}

function pan(solids) {
  // The bucket's grey sides and front, and the survival kit under the cushion.
  for (const s of [-1, 1]) {
    solids.add(block(0.014, 0.19, 0.4), BUCKET, [s * 0.197, -1.035, 0.1]);
    solids.add(block(0.016, 0.02, 0.4), FRAME, [s * 0.197, -0.938, 0.1]);
    for (let z = -0.05; z < 0.3; z += 0.08) solids.add(cylinder(0.006, 0.006, 0.02, 8), METAL, [s * 0.197, -1.09, z], [0, 0, Math.PI / 2]);
  }
  solids.add(block(0.39, 0.09, 0.02), BUCKET, [0, -1.095, -0.09]);
  solids.add(block(0.36, 0.06, 0.34), PACK, [0, -1.1, 0.09]);
  // The green cushion, with its two thigh rolls and stitched seams.
  solids.add(rounded(0.35, 0.05, 0.35, 0.022), CUSHION, [0, -1.052, 0.085]);
  for (const s of [-1, 1]) solids.add(rounded(0.11, 0.035, 0.2, 0.016), CUSHION, [s * 0.11, -1.028, -0.005]);
  for (const z of [0.02, 0.15]) solids.add(block(0.33, 0.003, 0.004), SEAM, [0, -1.026, z]);
  solids.add(block(0.004, 0.003, 0.25), SEAM, [0, -1.026, 0.11]);
  // Left side: the shoulder harness lock knob. Right side: the striped emergency manual chute handle.
  solids.add(cylinder(0.004, 0.004, 0.05, 8), METAL, [-0.19, -0.92, 0.16], [0.4, 0, 0]);
  solids.add(new THREE.SphereGeometry(0.014, 10, 8), BLACK, [-0.19, -0.895, 0.17]);
  for (let i = 0; i < 5; i++) solids.add(block(0.022, 0.022, 0.018), i % 2 ? BLACK : YELLOW, [0.19, -0.915, 0.11 + i * 0.018]);
}

function backrest(solids) {
  const lean = [TILT, 0, 0];
  solids.add(block(0.37, 0.78, 0.05), FRAME, [0, -0.66, back(-0.66) + 0.05], lean);
  solids.add(rounded(0.28, 0.54, 0.045, 0.02), CUSHION, [0, -0.67, back(-0.67) - 0.004], lean);
  for (const y of [-0.82, -0.66, -0.5]) solids.add(block(0.27, 0.004, 0.004), SEAM, [0, y, back(y) - 0.028], lean);
  for (const s of [-1, 1]) {
    // The side beams, their bolts, and the catapult rails behind.
    solids.add(block(0.035, 0.98, 0.075), BUCKET, [s * 0.188, -0.58, back(-0.58) + 0.06], lean);
    for (let y = -0.95; y < -0.15; y += 0.13) solids.add(block(0.039, 0.012, 0.012), METAL, [s * 0.188, y, back(y) + 0.04], lean);
    solids.add(block(0.03, 1.1, 0.03), METAL, [s * 0.1, -0.6, back(-0.6) + 0.13], lean);
    // The pitot tubes either side of the headrest.
    solids.add(cylinder(0.011, 0.014, 0.17, 10), METAL, [s * 0.185, -0.045, back(-0.045) + 0.07], lean);
    solids.add(cylinder(0.005, 0.009, 0.045, 8), BLACK, [s * 0.185, 0.058, back(0.058) + 0.07], lean);
  }
  // The parachute box with its flaps, and the headrest pad on its face.
  solids.add(rounded(0.33, 0.25, 0.14, 0.035), PACK, [0, -0.2, back(-0.2) + 0.075], lean);
  for (const s of [-1, 1]) solids.add(block(0.004, 0.23, 0.004), SEAM, [s * 0.11, -0.2, back(-0.2)], lean);
  solids.add(rounded(0.18, 0.14, 0.05, 0.022), BLACK, [0, -0.18, back(-0.18) - 0.004], lean);
  solids.add(block(0.14, 0.05, 0.06), FRAME, [0, -0.045, back(-0.045) + 0.1], lean); // the drogue's cover
  solids.add(block(0.1, 0.012, 0.012), RED, [0, -0.02, back(-0.02) + 0.14], lean);
}

// Over the pilot's chest and lap (the pilot is drawn by cockpit/pilot-body.js).
function harness(solids) {
  for (const s of [-1, 1]) {
    strap(solids, [[s * 0.09, -0.34, 0.41], [s * 0.1, -0.47, 0.25], [s * 0.09, -0.62, 0.176], [s * 0.075, -0.77, 0.106], [s * 0.052, -0.89, 0.05], [s * 0.022, -0.955, 0.018]], 0.042, WEB);
    strap(solids, [[s * 0.19, -1.03, 0.13], [s * 0.14, -0.96, 0.06], [s * 0.024, -0.955, 0.012]], 0.045, WEB);
    solids.add(block(0.05, 0.035, 0.012), METAL, [s * 0.096, -0.56, 0.202], [0.45, 0, 0]); // adjusters
  }
  solids.add(cylinder(0.032, 0.032, 0.022, 14), METAL, [0, -0.955, 0.012], [Math.PI / 2 - 0.8, 0, 0]);
  solids.add(cylinder(0.012, 0.012, 0.028, 10), BLACK, [0, -0.954, 0.01], [Math.PI / 2 - 0.8, 0, 0]);
  // The survival kit's strap and the seat's green hose.
  solids.add(tube([[0.17, -1.0, 0.22], [0.215, -0.93, 0.27], [0.2, -0.8, 0.36]], 0.012, 12), HOSE);
}

function workingHandle(solids) {
  const y = EJECTION.handle.y - COCKPIT.chairDrop, z = EJECTION.handle.z;
  solids.add(new THREE.TorusGeometry(0.055, 0.009, 8, 24), YELLOW, [0, y, z], [-0.5, 0, 0]);
  solids.add(cylinder(0.008, 0.008, 0.19, 8), BLACK, [0, y - 0.13, z + 0.02], [-0.12, 0, 0]);
}

export function buildA10Seat(solids) {
  pan(solids);
  backrest(solids);
  loops(solids);
  harness(solids);
  workingHandle(solids);
}
