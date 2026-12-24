// The pilot's legs: a flight suit with a G-suit over it (leg bands, a cargo pocket, lacing),
// knee pads and laced boots. Each leg is two parts that turn: the thigh at the hip and the shin
// at the knee. The left leg is the mirror image of the right.
// pose() works them: the foot that pushes the rudder pedal reaches forward, and after an
// ejection the legs hang down and sway.
import * as THREE from 'three';
import { createSolids, rounded } from './parts.js';
import { limb, band, patch, SUIT, SUIT_DARK, BOOT, VEST, TAN, WEBBING } from './limbs.js';

// Hip, knee and ankle of the right leg.
export const HIP = [0.11, -0.79, 0.06];
export const KNEE = [0.16, -0.66, -0.38];
export const ANKLE = [0.2, -0.93, -0.66];

const THIGH = [0.082, 0.056], SHIN = [0.056, 0.042];
const PUSH = 0.06;   // how far a pushing leg stretches (a fraction of its length)
const HANG = { thigh: -0.85, shin: -Math.PI / 2 }; // angles up from straight ahead, legs hanging
// Angles of the parts in the sitting pose, seen from the side (up from straight ahead).
const SIT = {
  thigh: Math.atan2(KNEE[1] - HIP[1], HIP[2] - KNEE[2]),
  shin: Math.atan2(ANKLE[1] - KNEE[1], KNEE[2] - ANKLE[2]),
};

// Lets shapes be drawn in the cockpit's own positions but stored around a joint.
function around(solids, origin) {
  const move = new THREE.Matrix4().makeTranslation(-origin[0], -origin[1], -origin[2]);
  return { add: (g, c, p, r) => solids.add(g, c, p, r, move) };
}

function createLeg(s) {
  const at = ([x, y, z]) => [s * x, y, z];
  const hip = at(HIP), knee = at(KNEE), ankle = at(ANKLE);

  const upper = createSolids(), u = around(upper, hip);
  limb(u, hip, knee, THIGH[0], THIGH[1], SUIT);
  patch(u, hip, knee, 1, [0, 0.03, -0.02], [0.1, 0.05], 0.4, VEST); // knee pad
  for (const t of [0.25, 0.45, 0.65, 0.85]) band(u, hip, knee, t, THIGH, 0.007, 0.035, VEST); // G-suit
  patch(u, hip, knee, 0.5, [s * 0.085, 0.015, 0], [0.04, 0.1], 0.38, SUIT_DARK); // cargo pocket
  patch(u, hip, knee, 0.5, [s * 0.098, 0.015, 0], [0.006, 0.07], 0.2, TAN);      // its flap

  const lower = createSolids(), l = around(lower, knee);
  limb(l, knee, ankle, SHIN[0], SHIN[1], SUIT);
  for (const t of [0.2, 0.4, 0.6, 0.8]) band(l, knee, ankle, t, SHIN, 0.006, 0.03, VEST);
  patch(l, knee, ankle, 0.5, [s * 0.044, 0.005, 0], [0.012, 0.03], 0.5, TAN); // lacing
  // Boot: shaft up the shin, laced instep, rubber sole and heel.
  const calf = new THREE.Vector3(...knee).sub(new THREE.Vector3(...ankle)).normalize();
  const top = new THREE.Vector3(...ankle).addScaledVector(calf, 0.14).toArray();
  limb(l, top, ankle, 0.056, 0.05, BOOT);
  l.add(rounded(0.1, 0.07, 0.23, 0.03), BOOT, [ankle[0], ankle[1] - 0.055, ankle[2] - 0.055], [-0.12, 0, 0]);
  l.add(rounded(0.105, 0.025, 0.25, 0.01), WEBBING, [ankle[0], ankle[1] - 0.1, ankle[2] - 0.05], [-0.12, 0, 0]);
  l.add(rounded(0.1, 0.04, 0.05, 0.01), WEBBING, [ankle[0], ankle[1] - 0.085, ankle[2] + 0.06]); // heel
  for (const dz of [0.0, -0.04, -0.08]) { // laces, following the slope of the foot
    const forward = -dz - 0.035;
    l.add(rounded(0.07, 0.008, 0.012, 0.004), TAN,
      [ankle[0], ankle[1] - 0.016 - 0.12 * forward, ankle[2] + dz - 0.02], [-0.12, 0, 0]);
  }

  const thigh = new THREE.Group(), shin = new THREE.Group();
  thigh.position.set(...hip);
  shin.position.set(knee[0] - hip[0], knee[1] - hip[1], knee[2] - hip[2]);
  thigh.add(upper.mesh(), shin);
  shin.add(lower.mesh());
  return { thigh, shin, s };
}

const mix = THREE.MathUtils.lerp;

// push: -1 to 1, the rudder (right pedal forward is positive). hang: 0 sitting, 1 dangling.
// time: seconds, drives the sway.
function pose({ thigh, shin, s }, push, hang, time) {
  const phase = s > 0 ? 0 : 1.9;
  const swing = Math.sin(time * 1.5 + phase) * 0.7 + Math.sin(time * 2.3 + phase * 2) * 0.3;
  const thighAngle = mix(SIT.thigh, HANG.thigh + 0.12 * swing, hang);
  const shinAngle = mix(SIT.shin, HANG.shin + 0.32 * swing, hang);
  thigh.rotation.set(thighAngle - SIT.thigh, 0, s * hang * (0.1 + 0.05 * swing));
  shin.rotation.x = shinAngle - SIT.shin - (thighAngle - SIT.thigh);
  thigh.scale.z = 1 + PUSH * s * push * (1 - hang);
}

export function createLegs() {
  const group = new THREE.Group();
  const legs = [createLeg(-1), createLeg(1)];
  for (const leg of legs) group.add(leg.thigh);
  return { group, pose: (push, hang = 0, time = 0) => legs.forEach((leg) => pose(leg, push, hang, time)) };
}
