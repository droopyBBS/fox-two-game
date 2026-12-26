// The Igla teams' soldiers: rounded limbs, a padded vest, a steel helmet and boots, in olive field
// uniform. About 1.8 m tall standing. Points are [right, up, forward] in metres. Returns geometry parts.
import * as THREE from 'three';
import { paint, box } from './ground-target-models.js';

const UNIFORM = 0x4f5236, TROUSERS = 0x474a31, VEST = 0x5c5a3a, HELMET = 0x3f4a2c, SKIN = 0xa57c5e, BOOT = 0x1e1b16, KIT = 0x2b3022;

// A limb or bar from a to b, radius r0 at a and r1 at b.
export function limb(colour, r0, r1, a, b, sides = 7) {
  const from = new THREE.Vector3(a[0], a[1], -a[2]), to = new THREE.Vector3(b[0], b[1], -b[2]);
  const along = to.clone().sub(from);
  const g = new THREE.CylinderGeometry(r1, r0, along.length(), sides);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.normalize()));
  g.translate(...from.add(to).multiplyScalar(0.5));
  return paint(g, colour);
}

// A ball, or the top of one (cap < 1: only that much of it from the crown down).
function ball(colour, radius, [x, up, f], cap = 1) {
  const g = new THREE.SphereGeometry(radius, 9, cap < 1 ? 4 : 6, 0, Math.PI * 2, 0, Math.PI * cap);
  g.translate(x, up, -f);
  return paint(g, colour);
}

// The trunk, head and arms of one soldier whose waist is at [x, up, f]. hands: where each hand is,
// from the waist, [right hand, left hand].
export function trunk([x, up, f], hands) {
  const at = (dx, du, df) => [x + dx, up + du, f + df];
  const parts = [
    limb(UNIFORM, 0.16, 0.2, at(0, -0.02, 0), at(0, 0.52, 0.02), 9),
    limb(VEST, 0.185, 0.215, at(0, 0.1, 0.01), at(0, 0.45, 0.02), 9),
    ball(UNIFORM, 0.2, at(0, 0.5, 0.02), 0.5),
    limb(KIT, 0.175, 0.175, at(0, -0.02, 0), at(0, 0.06, 0), 9), // the belt
    ball(SKIN, 0.105, at(0, 0.76, 0.04)),
    ball(HELMET, 0.135, at(0, 0.79, 0.03), 0.52),
    limb(HELMET, 0.145, 0.135, at(0, 0.775, 0.03), at(0, 0.8, 0.03), 9), // its rim
  ];
  hands.forEach(([hx, hu, hf], k) => {
    const side = k ? -1 : 1;
    const shoulder = at(side * 0.23, 0.47, 0.02), hand = at(hx, hu, hf);
    const elbow = [(shoulder[0] + hand[0]) / 2 + side * 0.08, Math.min(shoulder[1], hand[1]) - 0.12, (shoulder[2] + hand[2]) / 2];
    parts.push(limb(UNIFORM, 0.075, 0.06, shoulder, elbow), limb(UNIFORM, 0.058, 0.045, elbow, hand), ball(SKIN, 0.048, hand));
  });
  return parts;
}

// One leg from hip through knee to ankle, with its boot.
function leg(hip, knee, ankle) {
  return [
    limb(TROUSERS, 0.1, 0.075, hip, knee), limb(TROUSERS, 0.075, 0.06, knee, ankle),
    box(BOOT, 0.12, ankle[2] - 0.07, ankle[2] + 0.18, ankle[1] - 0.09, ankle[1] + 0.06, ankle[0]),
  ];
}

// The shooter's legs, standing braced, left foot forward. His waist is over [0, 0.95, 0].
export const standingLegs = () => [
  ...leg([0.11, 0.95, 0], [0.19, 0.52, -0.08], [0.23, 0.09, -0.28]),
  ...leg([-0.11, 0.95, 0], [-0.16, 0.53, 0.2], [-0.19, 0.09, 0.27]),
];

// His mate, down on one knee with binoculars to his eyes, at [x, f].
export function spotter(x, f) {
  return [
    ...leg([x + 0.11, 0.5, f], [x + 0.14, 0.09, f + 0.04], [x + 0.14, 0.1, f - 0.42]),
    ...leg([x - 0.11, 0.5, f], [x - 0.14, 0.52, f + 0.4], [x - 0.14, 0.09, f + 0.38]),
    ...trunk([x, 0.52, f], [[0.08, 0.72, 0.27], [-0.08, 0.72, 0.27]]),
    box(KIT, 0.2, f + 0.19, f + 0.33, 1.25, 1.33, x),
  ];
}
