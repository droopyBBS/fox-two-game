// The Hornet's centre stick, between the pilot's knees. Same convention as the F-16's side-stick
// (cockpit/stick.js): the group's origin is the pivot, 0.065 below COCKPIT.stick.y, and the game tilts
// it for pitch and roll; the gloved hand wraps the part between heights 0.10 and 0.17 (cockpit/pilot-arms.js
// puts the wrist beside it), so that stays no wider than about 0.022. The fixed post down to the floor
// is built with the consoles (consoles.js); here is the boot, the shaft and the grip.
import * as THREE from 'three';
import { COLORS as C, createSolids, rounded, cylinder } from '../cockpit/parts.js';
import { moulded } from '../cockpit/grip-shapes.js';
import { HOME, POST } from './console-numbers.js';
import { addGripControls } from './stick-grip.js';

const BODY = 0x30343a, EDGE = 0x3d4249, RUBBER = 0x141518;

export function createF18Stick() {
  const { stick } = HOME;
  const stickPivot = new THREE.Group();
  stickPivot.position.set(stick.x, stick.y - POST.pivotDrop, stick.z);

  const base = createSolids();
  // Ribbed rubber boot over the joint, then the shaft up to the grip.
  const ribs = [[0.046, 0], [0.047, 0.006], [0.036, 0.01], [0.04, 0.016], [0.029, 0.021], [0.032, 0.027],
    [0.022, 0.033], [0.024, 0.039], [0.015, 0.048], [0.012, 0.056]];
  base.add(new THREE.LatheGeometry(ribs.map(([x, y]) => new THREE.Vector2(x, y)), 24), RUBBER);
  base.add(cylinder(0.034, 0.034, 0.004, 16), RUBBER, [0, 0.002, 0]);
  base.add(cylinder(0.011, 0.012, 0.03, 12), C.metal, [0, 0.066, 0]);
  base.add(cylinder(0.017, 0.015, 0.012, 16), EDGE, [0, 0.082, 0]);
  base.add(new THREE.TorusGeometry(0.0145, 0.0022, 8, 24), C.metal, [0, 0.0755, 0], [Math.PI / 2, 0, 0]);
  addGripControls(base);
  stickPivot.add(base.mesh());

  const grip = createSolids();
  // The handle: a straight column, slimmer than the F-16's at the waist, swelling into a squarer head
  // that leans back to the thumb. [height, halfWidth, reachForward, reachBack, shiftZ]
  grip.add(moulded([
    [0.088, 0.017, 0.02, 0.018, 0], [0.098, 0.0185, 0.021, 0.02, 0], [0.106, 0.0175, 0.016, 0.02, 0],
    [0.114, 0.0185, 0.021, 0.021, 0], [0.122, 0.0175, 0.0165, 0.021, 0], [0.13, 0.0185, 0.021, 0.021, 0],
    [0.138, 0.0175, 0.0165, 0.021, 0], [0.146, 0.0185, 0.021, 0.021, 0], [0.156, 0.0185, 0.019, 0.022, 0.001],
    [0.164, 0.022, 0.021, 0.025, 0.002], [0.174, 0.0245, 0.021, 0.028, 0.003], [0.184, 0.0245, 0.019, 0.027, 0.005],
    [0.19, 0.0225, 0.016, 0.024, 0.006],
  ]), BODY);
  // Shelf the side of the hand rests on, and the bulge of the head.
  grip.add(moulded([[0.084, 0.024, 0.022, 0.028, 0.004], [0.089, 0.028, 0.025, 0.033, 0.005], [0.094, 0.022, 0.022, 0.026, 0.003]]), EDGE);
  grip.add(rounded(0.05, 0.008, 0.044, 0.004), EDGE, [0, 0.191, 0.004]);
  const stickGrip = new THREE.MeshLambertMaterial({ vertexColors: true });
  stickPivot.add(grip.mesh(stickGrip));
  return { stickPivot, stickGrip };
}
