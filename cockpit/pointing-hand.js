// The glove with its index finger out, shown while grip is squeezed on nothing, and where
// the tip of that finger is. The drawing and the switches both use this, so they agree.
import * as THREE from 'three';
import { createSolids, rounded } from './parts.js';
import { limb, GLOVE } from './limbs.js';

export const WRIST_BACK = 0.055; // metres from the controller's grip back to the wrist
const INDEX = 0.027;             // index finger: sideways from the middle of the hand
const TIP = -0.158;              // and forward of the wrist

// Starts at the wrist and points forward (-Z). thumb is +1 or -1 (which side).
export function pointingHand(thumb) {
  const s = createSolids();
  s.add(rounded(0.08, 0.03, 0.08, 0.012), GLOVE, [0, -0.002, -0.042]);
  limb(s, [thumb * INDEX, -0.002, -0.08], [thumb * INDEX, -0.002, -0.118], 0.0108, 0.01, GLOVE);
  limb(s, [thumb * INDEX, -0.002, -0.118], [thumb * INDEX, -0.002, TIP + 0.008], 0.01, 0.008, GLOVE);
  for (const x of [0.008, -0.011, -0.03]) { // the other three, curled under
    limb(s, [thumb * x, -0.002, -0.08], [thumb * x, -0.022, -0.096], 0.0105, 0.01, GLOVE);
    limb(s, [thumb * x, -0.022, -0.096], [thumb * x, -0.034, -0.07], 0.01, 0.009, GLOVE);
  }
  limb(s, [thumb * 0.038, -0.008, -0.025], [thumb * 0.018, -0.034, -0.07], 0.013, 0.01, GLOVE);
  limb(s, [0, 0, 0.012], [0, 0, -0.015], 0.032, 0.03, GLOVE); // cuff
  return s.mesh();
}

// A controller pointing forward is held with the palm facing inwards, hence the roll.
// side is -1 (left) or 1 (right).
const forward = new THREE.Vector3(0, 0, 1), roll = new THREE.Quaternion();
export const handTurn = (hand, side, out) =>
  out.copy(hand.aim.quaternion).multiply(roll.setFromAxisAngle(forward, -side * Math.PI / 2));

// The index fingertip in cockpit coordinates.
const turn = new THREE.Quaternion();
export const fingertip = (hand, side, out) =>
  out.set(-side * INDEX, -0.002, TIP + WRIST_BACK).applyQuaternion(handTurn(hand, side, turn)).add(hand.position);
