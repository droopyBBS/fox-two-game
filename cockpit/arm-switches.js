// The F-16's LASER ARM and MASTER ARM levers, on the panel left of the left screen. Their plate and
// labels are painted (faces-front.js `armPanel`); they are touched at config/switches.js.
import * as THREE from 'three';
import { SWITCHES } from '../config/switches.js';
import { COLORS as C, createSolids, cylinder, rounded } from './parts.js';
import { armament } from '../sim/arming.js';

const UP = -0.55, DOWN = 0.55; // lever tilt, radians
const POSE = { arm: UP, off: 0, sim: DOWN };
const FACE = -0.7015; // the painted plate (front-panel.js)

export function createArmSwitches() {
  const group = new THREE.Group();
  const levers = ['laserArm', 'masterArm'].map((id) => {
    const [x, y] = SWITCHES.find((s) => s.id === id).at;
    const base = createSolids();
    base.add(cylinder(0.006, 0.007, 0.004, 12), C.black, [x, y, FACE + 0.002], [Math.PI / 2, 0, 0]);
    group.add(base.mesh());
    const arm = createSolids();
    arm.add(cylinder(0.0028, 0.0036, 0.022, 10), C.metal, [0, 0, 0.011], [Math.PI / 2, 0, 0]);
    arm.add(rounded(0.008, 0.009, 0.007, 0.003), 0xc9ccd0, [0, 0, 0.022]);
    const material = new THREE.MeshLambertMaterial({ vertexColors: true });
    const pivot = new THREE.Group();
    pivot.position.set(x, y, FACE + 0.002);
    pivot.add(arm.mesh(material));
    group.add(pivot);
    return { id, pivot, material };
  });

  // inReach: the switch a hand is at.
  function update(inReach) {
    for (const { id, pivot, material } of levers) {
      pivot.rotation.x = id === 'laserArm' ? (armament.laser() ? UP : DOWN) : POSE[armament.master()];
      material.emissive.set(inReach === id ? 0x2f8f3a : 0x000000);
    }
  }

  return { group, update };
}
