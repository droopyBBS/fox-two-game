// Arms and gloved hands. Each follows the player's real hand. When a control is held the
// hand goes to it; with no controller tracked it rests (armrest or thigh).
import * as THREE from 'three';
import { createSolids, rounded } from './parts.js';
import { limb, band, SUIT, SUIT_DARK, VEST, TAN, WEBBING, GLOVE } from './limbs.js';
import { pointingHand, handTurn, WRIST_BACK } from './pointing-hand.js';
import { COCKPIT } from '../config/cockpit.js';

const UPPER = 0.31, FORE = 0.3; // shoulder to elbow, elbow to wrist
const UP = new THREE.Vector3(0, 1, 0);

// Bands go all the way round, because how an arm twists is not fixed.
function segment(length, r1, r2, bands) {
  const s = createSolids();
  const a = [0, 0, 0], b = [0, length, 0];
  limb(s, a, b, r1, r2, SUIT);
  for (const [t, grow, height, color] of bands) band(s, a, b, t, [r1, r2], grow, height, color);
  return s.mesh();
}
// Upper arm: shoulder patch and a ribbed elbow. Forearm: G-suit style bands and a glove cuff.
const UPPER_BANDS = [[0.1, 0.008, 0.05, VEST], [0.32, 0.004, 0.012, TAN], [0.9, 0.006, 0.05, SUIT_DARK]];
const FORE_BANDS = [[0.12, 0.006, 0.04, SUIT_DARK], [0.4, 0.004, 0.025, VEST],
  [0.62, 0.004, 0.025, VEST], [0.95, 0.007, 0.045, WEBBING]];

// Hand shapes start at the wrist and point forward (-Z).
// Lying over something: the throttle, the armrest or a thigh. thumb is +1 or -1 (which side).
function flatHand(thumb) {
  const s = createSolids();
  s.add(rounded(0.08, 0.028, 0.08, 0.012), GLOVE, [0, -0.002, -0.042]);
  for (const x of [-0.029, -0.01, 0.01, 0.029]) {
    limb(s, [x, -0.002, -0.08], [x, -0.012, -0.108], 0.0105, 0.01, GLOVE);
    limb(s, [x, -0.012, -0.108], [x, -0.04, -0.12], 0.01, 0.009, GLOVE);
  }
  limb(s, [thumb * 0.035, -0.008, -0.025], [thumb * 0.048, -0.042, -0.07], 0.013, 0.01, GLOVE);
  limb(s, [0, 0, 0.012], [0, 0, -0.015], 0.032, 0.03, GLOVE); // cuff
  return s.mesh();
}

// Right hand wrapped round the upright stick grip, which sits at GRIP from the wrist.
const GRIP = [-0.035, 0.005, -0.07];
function fistHand() {
  const s = createSolids();
  s.add(rounded(0.026, 0.085, 0.07, 0.012), GLOVE, [0.001, 0, -0.045]);
  for (const dy of [-0.034, -0.012, 0.01, 0.032]) {
    s.add(new THREE.TorusGeometry(0.031, 0.01, 8, 16, 3.5), GLOVE,
      [GRIP[0], GRIP[1] + dy, GRIP[2]], [-Math.PI / 2, 0, 0]);
  }
  limb(s, [-0.004, 0.035, -0.035], [-0.04, 0.045, -0.045], 0.013, 0.01, GLOVE);
  limb(s, [0, 0, 0.012], [0, 0, -0.018], 0.032, 0.03, GLOVE);
  return s.mesh();
}

// One arm. side is -1 (left) or 1 (right).
function createArm(parent, side) {
  const shoulder = new THREE.Vector3(side * 0.2, -0.33, 0.27);
  const bend = new THREE.Vector3(side * 0.7, -0.7, 0.35).normalize(); // where the elbow goes
  const upper = segment(UPPER, 0.056, 0.042, UPPER_BANDS);
  const fore = segment(FORE, 0.042, 0.029, FORE_BANDS);
  const flat = flatHand(-side);
  const point = pointingHand(-side);
  parent.add(upper, fore, flat, point);
  const to = new THREE.Vector3(), out = new THREE.Vector3(), elbow = new THREE.Vector3();

  // Two-bone reach: put the elbow so both parts keep their length.
  function reach(wrist) {
    to.subVectors(wrist, shoulder);
    // Reaching further than the arm is long stretches it, so the glove never comes off.
    const stretch = Math.max(1, to.length() / (UPPER + FORE - 0.001));
    const distance = THREE.MathUtils.clamp(to.length() / stretch, 0.1, UPPER + FORE - 0.001);
    to.normalize();
    upper.scale.y = fore.scale.y = stretch;
    const along = (UPPER * UPPER - FORE * FORE + distance * distance) / (2 * distance);
    out.copy(bend).addScaledVector(to, -bend.dot(to)).normalize();
    elbow.copy(to).multiplyScalar(along)
      .addScaledVector(out, Math.sqrt(Math.max(0, UPPER * UPPER - along * along)))
      .multiplyScalar(stretch).add(shoulder);
    upper.position.copy(shoulder);
    upper.quaternion.setFromUnitVectors(UP, out.subVectors(elbow, shoulder).normalize());
    fore.position.copy(elbow);
    fore.quaternion.setFromUnitVectors(UP, out.subVectors(wrist, elbow).normalize());
  }
  return { reach, flat, point };
}

// parent: group in cockpit coordinates. stickPivot and lever: the moving controls.
export function createPilotArms(parent, stickPivot, lever) {
  const left = createArm(parent, -1);
  const right = createArm(parent, 1);
  const fist = fistHand();
  parent.add(fist);

  const restLeft = new THREE.Vector3(-0.17, -0.645, -0.06);
  // The armrest is part of the console, which is lowered less than the pilot.
  const restRight = new THREE.Vector3(0.39, -0.485 + COCKPIT.pilotDrop - COCKPIT.seatDrop, 0.01);
  const wrist = new THREE.Vector3(), grip = new THREE.Vector3(), offset = new THREE.Vector3();
  const level = new THREE.Quaternion();
  const turnLeft = new THREE.Quaternion(), turnRight = new THREE.Quaternion();
  const back = new THREE.Vector3();
  const blend = { left: 0, right: 0 }; // 0 free, 1 on the control
  const move = (value, on) => THREE.MathUtils.clamp(value + (on ? 0.15 : -0.15), 0, 1);

  // Where a free glove goes: on the real hand, or at rest when it is not tracked.
  function free(hand, side, rest, turn) {
    if (!hand) {
      wrist.copy(rest);
      turn.copy(level);
      return;
    }
    handTurn(hand, side, turn);
    wrist.copy(hand.position).add(back.set(0, 0, WRIST_BACK).applyQuaternion(turn));
    wrist.y += COCKPIT.pilotDrop;
  }

  // Swaps the open glove for the pointing one while grip is squeezed on nothing.
  function show(arm, open, pointing) {
    arm.flat.visible = open && !pointing;
    arm.point.visible = open && pointing;
    arm.point.position.copy(arm.flat.position);
    arm.point.quaternion.copy(arm.flat.quaternion);
  }

  // held: { stick, throttle }. hands: { left, right } from input/hands.js.
  function update(held, hands = {}) {
    blend.left = move(blend.left, held.throttle);
    blend.right = move(blend.right, held.stick);

    // Left wrist on the control: just behind and above the throttle grip.
    free(hands.left, -1, restLeft, turnLeft);
    grip.copy(lever.position);
    grip.y += 0.068 + COCKPIT.pilotDrop;
    grip.z += 0.075;
    wrist.lerp(grip, blend.left);
    left.reach(wrist);
    left.flat.position.copy(wrist);
    left.flat.quaternion.slerpQuaternions(turnLeft, level, blend.left);
    show(left, true, !!hands.left?.pointing && !held.throttle);

    // Right wrist on the control: beside the stick grip, turning with the stick.
    free(hands.right, 1, restRight, turnRight);
    grip.set(0, 0.135, 0).applyQuaternion(stickPivot.quaternion).add(stickPivot.position);
    offset.set(-GRIP[0], -GRIP[1], -GRIP[2]).applyQuaternion(stickPivot.quaternion);
    grip.add(offset);
    grip.y += COCKPIT.pilotDrop;
    wrist.lerp(grip, blend.right);
    right.reach(wrist);
    const onStick = blend.right > 0.6;
    fist.visible = onStick;
    fist.position.copy(wrist);
    fist.quaternion.slerpQuaternions(turnRight, stickPivot.quaternion, blend.right);
    right.flat.position.copy(wrist);
    right.flat.quaternion.copy(fist.quaternion);
    show(right, !onStick, !!hands.right?.pointing && !held.stick);
  }
  update({ stick: false, throttle: false });
  return { update };
}
