// Shared shapes and colours for the pilot: a rounded, tapered limb between two points.
import * as THREE from 'three';
import { cylinder, rounded } from './parts.js';

export const SUIT = 0x596046;   // flight suit
export const SUIT_DARK = 0x454b37;
export const GLOVE = 0x2b2f26;
export const BOOT = 0x17181a;

const UP = new THREE.Vector3(0, 1, 0);

export const VEST = 0x4a5038;   // survival vest
export const TAN = 0x8c8468;    // patches, lacing
export const WEBBING = 0x1d1f19;
export const HOSE = 0x15161a;

// Where t (0 at a, 1 at b) lies along a limb, and how a shape is turned to follow it.
function frame(a, b, t) {
  const from = new THREE.Vector3(...a);
  const along = new THREE.Vector3(...b).sub(from);
  const turn = new THREE.Euler().setFromQuaternion(
    new THREE.Quaternion().setFromUnitVectors(UP, along.clone().normalize()));
  return { at: from.addScaledVector(along, t), turn: [turn.x, turn.y, turn.z], length: along.length() };
}

// A ring round a limb at t. grow is how far it stands off the skin (radius r1 at a, r2 at b).
export function band(solids, a, b, t, [r1, r2], grow, height, color) {
  const f = frame(a, b, t);
  const r = r1 + (r2 - r1) * t + grow;
  solids.add(cylinder(r, r, height, 14), color, f.at.toArray(), f.turn);
}

// A box lying along a limb at t, moved off to one side by offset (in the cockpit's directions).
// size is [across, depth]; alongFraction is how much of the limb's length it covers.
export function patch(solids, a, b, t, offset, [across, depth], alongFraction, color) {
  const f = frame(a, b, t);
  const at = f.at.add(new THREE.Vector3(...offset));
  solids.add(rounded(across, f.length * alongFraction, depth, 0.008), color, at.toArray(), f.turn);
}

// radius r1 at point a, r2 at point b, with ball ends.
export function limb(solids, a, b, r1, r2, color) {
  const from = new THREE.Vector3(...a);
  const to = new THREE.Vector3(...b);
  const along = to.clone().sub(from);
  const length = along.length();
  const turn = new THREE.Euler().setFromQuaternion(
    new THREE.Quaternion().setFromUnitVectors(UP, along.normalize()));
  const middle = from.clone().add(to).multiplyScalar(0.5);
  solids.add(cylinder(r2, r1, length, 14), color, middle.toArray(), [turn.x, turn.y, turn.z]);
  solids.add(new THREE.SphereGeometry(r1, 14, 10), color, a);
  solids.add(new THREE.SphereGeometry(r2, 14, 10), color, b);
}
