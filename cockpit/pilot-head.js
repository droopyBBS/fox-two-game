// The pilot's head: helmet, dark visor and oxygen mask, no face. Your own eyes are inside it, so
// the one in the cockpit is only drawn when looked at from a distance (outside view, crash replay).
// The jets seen from outside (hangar, other jets) use addPilotBust().
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { createSolids, rounded, cylinder, tube, COLORS } from './parts.js';
import { limb, SUIT, SUIT_DARK, VEST, HOSE } from './limbs.js';

const SHELL = 0xb9bec2, VISOR = 0x10161f, MASK = 0x34383b;

// Further than this from the middle of the head, in metres, it is drawn. A seated player cannot
// move their eyes that far from it.
const SHOW_FROM = 1.0; // the F-18's mirrors look from just beyond this, so you see your helmet in them

// Where the middle of the head is in the pilot body's coordinates: just behind your eyes, and a
// little below them, because the body sits low and a head at full height has a very long neck.
const HEAD = [0, COCKPIT.pilotDrop - COCKPIT.eyeDrop - 0.06, 0.11];

// Part of a ball round the head's middle. from/to: angles down from the crown; wide: the angle
// it covers across the face, or all the way round when left out.
function shell(radius, from, to, wide = Math.PI * 2) {
  const front = Math.PI * 1.5; // the angle that faces the nose
  return new THREE.SphereGeometry(radius, 20, 10, front - wide / 2, wide, from, to - from);
}

// Helmet, visor and mask round the point `at`, looking towards -z. About 750 triangles.
function addHelmet(solids, at) {
  const [x, y, z] = at;
  const add = (g, color, [dx, dy, dz], rotation) => solids.add(g, color, [x + dx, y + dy, z + dz], rotation);

  add(shell(0.135, 0, Math.PI * 0.64), SHELL, [0, 0, 0]);
  add(new THREE.SphereGeometry(0.105, 16, 12), MASK, [0, -0.035, -0.005]);          // lining under the shell
  add(shell(0.142, Math.PI * 0.27, Math.PI * 0.56, 2.3), VISOR, [0, 0, -0.002]);
  add(shell(0.146, Math.PI * 0.17, Math.PI * 0.29, 2.4), SHELL, [0, 0, -0.002]);    // visor cover on the brow
  add(rounded(0.03, 0.022, 0.03, 0.008), COLORS.black, [0, 0.11, -0.1], [0.8, 0, 0]); // visor knob

  // Oxygen mask: nose piece, cup and valve.
  add(rounded(0.05, 0.05, 0.045, 0.018), MASK, [0, -0.045, -0.132], [-0.35, 0, 0]);
  add(rounded(0.092, 0.07, 0.062, 0.027), MASK, [0, -0.083, -0.118]);
  add(cylinder(0.022, 0.026, 0.03, 12), COLORS.black, [0, -0.095, -0.155], [Math.PI / 2, 0, 0]);

  for (const s of [-1, 1]) {
    const cup = new THREE.SphereGeometry(0.06, 12, 8).scale(0.45, 1, 0.9);
    add(cup, SHELL, [s * 0.118, -0.03, 0.01]);                                       // ear cup
    // Strap from the mask back to the side of the helmet.
    solids.add(tube([[x + s * 0.04, y - 0.07, z - 0.135], [x + s * 0.095, y - 0.055, z - 0.1],
      [x + s * 0.133, y - 0.035, z - 0.04]], 0.007, 8), COLORS.black);
    add(rounded(0.016, 0.03, 0.03, 0.006), COLORS.metal, [s * 0.133, -0.035, -0.04]); // its fitting
  }
}

// Upper chest, sloping shoulders and neck: fills from the seated body's chest up to the head.
function addNeck(solids) {
  solids.add(rounded(0.32, 0.31, 0.14, 0.06), SUIT, [0, -0.2, 0.245], [-0.56, 0, 0]);
  for (const s of [-1, 1]) {
    limb(solids, [s * 0.175, -0.3, 0.28], [s * 0.085, -0.085, 0.175], 0.068, 0.052, SUIT);
    solids.add(rounded(0.055, 0.25, 0.025, 0.01), VEST, [s * 0.085, -0.19, 0.165], [-0.56, 0, 0]); // vest strap
  }
  solids.add(cylinder(0.066, 0.086, 0.06, 16), SUIT_DARK, [0, -0.055, 0.15], [-0.4, 0, 0]); // collar
  limb(solids, [0, -0.05, 0.15], [0, HEAD[1] - 0.05, HEAD[2] + 0.01], 0.055, 0.052, MASK); // neck
  // The oxygen hose goes on from the end of the chest's piece up to the mask.
  solids.add(tube([[0.05, -0.224, 0.29], [0.09, -0.19, 0.12], [0.06, -0.09, 0.02],
    [0.01, HEAD[1] - 0.1, HEAD[2] - 0.165]], 0.013), HOSE);
}

// Shoulders, neck and helmet for a jet seen from outside, which has no pilot body. The shapes
// go in with the pilot's eye at the origin.
export function addPilotBust(solids) {
  const seated = new THREE.Matrix4().makeTranslation(0, -COCKPIT.pilotDrop, 0);
  const lowered = { add: (g, color, position, rotation) => solids.add(g, color, position, rotation, seated) };
  addNeck(lowered);
  addHelmet(lowered, HEAD);
}

// A group for the cockpit's pilot: empty close up, head and neck from further away.
export function createPilotHead() {
  const solids = createSolids();
  addNeck(solids);
  addHelmet(solids, HEAD);
  const mesh = solids.mesh(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x333333 }));
  // The switch is measured from the object's own position, so that sits at the head's middle.
  mesh.position.set(-HEAD[0], -HEAD[1], -HEAD[2]);
  const lod = new THREE.LOD();
  lod.position.set(...HEAD);
  lod.addLevel(new THREE.Object3D(), 0);
  lod.addLevel(mesh, SHOW_FROM);
  return lod;
}
