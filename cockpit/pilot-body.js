// The parts of the pilot that never move: chest, hips, legs, boots and the head (pilot-head.js,
// only drawn from a distance, because the player's own eyes are in it). The seat draws the straps.
import * as THREE from 'three';
import { createSolids, rounded, cylinder, tube, matrix, COLORS } from './parts.js';
import { limb, SUIT, SUIT_DARK, VEST, TAN, HOSE } from './limbs.js';
import { createLegs } from './pilot-legs.js';
import { createPilotHead } from './pilot-head.js';
export { HIP, KNEE, ANKLE } from './pilot-legs.js';

// The chest leans back with the seat. Details are placed in the chest's own directions
// (x across, y up the chest, z toward the back; the front face is at z = -0.075).
const CHEST_AT = [0, -0.52, 0.215], CHEST_TURN = [0.45, 0, 0];
const CHEST = matrix(CHEST_AT, CHEST_TURN);

function addChest(body) {
  const on = (geometry, color, position, rotation) => body.add(geometry, color, position, rotation, CHEST);
  body.add(rounded(0.33, 0.5, 0.15, 0.07), SUIT, CHEST_AT, CHEST_TURN);
  body.add(rounded(0.29, 0.14, 0.19, 0.06), SUIT_DARK, [0, -0.77, 0.08]);
  body.add(rounded(0.31, 0.04, 0.2, 0.015), SUIT_DARK, [0, -0.715, 0.08]); // waistband
  for (const s of [-1, 1]) {
    on(rounded(0.075, 0.09, 0.03, 0.012), VEST, [s * 0.12, -0.13, -0.085]);         // chest pocket
    on(rounded(0.075, 0.018, 0.034, 0.008), SUIT_DARK, [s * 0.12, -0.092, -0.087]); // its flap
    on(rounded(0.1, 0.045, 0.04, 0.015), VEST, [s * 0.12, 0.22, -0.045]);           // shoulder pad
  }
  on(rounded(0.005, 0.3, 0.008, 0.002), COLORS.black, [0, 0.03, -0.077]);           // zip
  on(rounded(0.07, 0.025, 0.006, 0.004), TAN, [-0.1, 0.12, -0.079]);                // name tape
  // Oxygen hose from a connector on the chest up toward the mask.
  on(cylinder(0.018, 0.018, 0.03, 12), COLORS.metal, [0.07, -0.02, -0.088], [Math.PI / 2, 0, 0]);
  on(tube([[0.07, -0.02, -0.1], [0.12, 0.08, -0.105], [0.1, 0.2, -0.09], [0.05, 0.3, -0.06]], 0.011), HOSE);
}

// A group: the chest, legs and head. userData.legs.pose(push, hang, time) moves the legs.
export function createPilotBody() {
  const body = createSolids();
  addChest(body);
  for (const s of [-1, 1]) limb(body, [s * 0.165, -0.335, 0.285], [s * 0.2, -0.33, 0.27], 0.07, 0.058, SUIT); // shoulder
  const legs = createLegs();
  const group = new THREE.Group();
  group.add(body.mesh(), legs.group, createPilotHead());
  group.userData.legs = legs;
  return group;
}
