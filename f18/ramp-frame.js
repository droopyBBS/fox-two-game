// The frame shared by the two angled lower panels (the Hornet's left and right "vertical panels"),
// which climb from the front of each console to the main panel. Same place and slope as the F-16's
// ramps: the gear handle (cockpit/gear-lever.js) and the console fronts depend on it.
import * as THREE from 'three';
import { rounded } from '../cockpit/parts.js';
import { section } from '../cockpit/panel-section.js';
import { RAMP, COLOR } from './panel-numbers.js';

const { x, low, high, width } = RAMP;
export const LENGTH = Math.hypot(high.y - low.y, high.z - low.z);
export const LEAN = Math.atan2(low.z - high.z, high.y - low.y); // from upright
const middle = [(low.y + high.y) / 2, (low.z + high.z) / 2];

// A panel section on one ramp: local x along the panel, y up the slope, z out from it.
export function rampSection(solids, decals, side) {
  const s = section(solids, decals, [side * x, middle[0], middle[1]], [-LEAN, 0, 0]);
  s.add(rounded(width, LENGTH, 0.02, 0.006), COLOR.panel, [0, 0, -0.01]);
  for (const edge of [-1, 1]) s.add(rounded(0.01, LENGTH, 0.018, 0.004), COLOR.bezel, [edge * (width / 2 - 0.005), 0, 0.004]);
  return s;
}

// An empty group that sits on a ramp, so live parts can be placed in the same local coordinates.
export function rampGroup(side) {
  const group = new THREE.Group();
  group.position.set(side * x, middle[0], middle[1]);
  group.rotation.x = -LEAN;
  return group;
}
