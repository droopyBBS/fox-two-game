// The canopy control switch on the RIGHT wall (the F-16's lever is on the left: this is its mirror).
// Up is open, down is closed. Same interface as cockpit/canopy-lever.js: update(selectedOpen, inReach).
// The plate behind it, and its label, are on the wall (console-walls.js).
import * as THREE from 'three';
import { COLORS as C, createSolids, cylinder, rounded } from '../cockpit/parts.js';
import { SWITCH_AT, LEVER } from './console-numbers.js';

export function createF18CanopyLever() {
  const [x, y, z] = SWITCH_AT.canopy;
  const group = new THREE.Group();
  group.position.set(x, y, z); // where the hand takes it: the middle of the knob's swing

  const pivot = new THREE.Group(); // in the wall, outboard of the knob
  pivot.position.x = LEVER.wall - x;
  const length = LEVER.wall - x;
  const stem = createSolids();
  stem.add(cylinder(0.0045, 0.0055, length, 10), C.metal, [-length / 2, 0, 0], [0, 0, Math.PI / 2]);
  pivot.add(stem.mesh());
  const knobSolids = createSolids();
  knobSolids.add(rounded(0.018, 0.012, 0.034, 0.005), C.yellow, [-length, 0, 0]);
  const knob = new THREE.MeshLambertMaterial({ vertexColors: true });
  pivot.add(knobSolids.mesh(knob));
  group.add(pivot);

  // selectedOpen: where the lever has been put. inReach: a hand is at it.
  function update(selectedOpen, inReach) {
    pivot.rotation.z = selectedOpen ? -LEVER.swing : LEVER.swing; // the arm points inboard, so this lifts it
    knob.emissive.set(inReach ? 0x2f8f3a : 0x000000);
  }

  return { group, update };
}
