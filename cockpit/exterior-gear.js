// Landing gear under the fuselage: a nose leg behind the intake and two main legs that
// swing out of the belly and then telescope longer. Doors open first, onto shallow wheel
// bays. Positions are estimates. None of it can be seen from the seat.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { COLORS as C, createSolids, block, cylinder } from './parts.js';
import { createBays } from './gear-bays.js';
import { NOSE, MAIN } from '../config/landing-gear.js';

const TYRE = 0x141518, DOOR = 0x7d848c;
const SHORTEN = 0.42;  // how much shorter a main leg is while folding
const DOORS = 0.2;     // share of the travel spent opening the doors, before the legs move
const SWING = 0.55;    // share of the legs' travel spent swinging out; the rest extends them

export function createExteriorGear() {
  const group = new THREE.Group();
  group.position.y = -COCKPIT.railDrop; // stays level with the lowered fuselage
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });

  // An axle with its wheel, at the bottom of a leg that hangs tilted by lean.
  function wheel(solids, length, radius, width, lean) {
    const turn = [0, 0, Math.PI / 2 - lean]; // keeps the axle level
    solids.add(cylinder(radius, radius, width, 24), TYRE, [0, -length, 0], turn);
    solids.add(cylinder(radius * 0.5, radius * 0.5, width + 0.02, 16), C.metal, [0, -length, 0], turn);
  }

  const nose = createSolids();
  nose.add(cylinder(0.055, 0.055, NOSE.length, 12), C.metal, [0, -NOSE.length / 2, 0]);
  nose.add(block(0.03, NOSE.length * 0.6, NOSE.wheel * 1.3), DOOR, [-0.11, -NOSE.length * 0.35, 0]);
  wheel(nose, NOSE.length, NOSE.wheel, NOSE.width, 0);
  const noseLeg = nose.mesh(material);
  noseLeg.position.set(...NOSE.hinge);
  group.add(noseLeg);

  const length = Math.hypot(MAIN.out, MAIN.drop);
  const splay = Math.atan2(MAIN.out, MAIN.drop);
  const mains = [-1, 1].map((side) => {
    const hinge = new THREE.Group();
    hinge.position.set(side * MAIN.x, MAIN.y, MAIN.z);

    const upper = createSolids(); // the sleeve the lower leg slides in, and its door
    upper.add(cylinder(0.075, 0.075, length * 0.55, 14), C.metal, [0, -length * 0.275, 0]);
    upper.add(block(0.03, length * 0.45, MAIN.wheel * 1.3), DOOR, [side * 0.1, -length * 0.25, 0]);

    const lower = createSolids();
    lower.add(cylinder(0.048, 0.048, length * 0.62, 12), 0xd8dde2, [0, -length * 0.69, 0]);
    wheel(lower, length, MAIN.wheel, MAIN.width, side * splay);
    const slide = lower.mesh(material);

    hinge.add(upper.mesh(material), slide);
    group.add(hinge);
    return { side, hinge, slide };
  });

  const bays = createBays(material);
  group.add(bays.group);

  // gear: 0 stowed, 1 down and locked. Raising runs the same steps backwards.
  function update(gear) {
    group.visible = gear > 0;
    bays.update(THREE.MathUtils.smoothstep(gear / DOORS, 0, 1));
    const legs = THREE.MathUtils.clamp((gear - DOORS) / (1 - DOORS), 0, 1);
    noseLeg.rotation.x = NOSE.fold * (1 - legs);
    const swung = THREE.MathUtils.smoothstep(legs / SWING, 0, 1);
    const extended = THREE.MathUtils.smoothstep((legs - SWING) / (1 - SWING), 0, 1);
    for (const { side, hinge, slide } of mains) {
      // Stowed, the leg lies flat in the belly pointing at the centreline.
      hinge.rotation.z = side * THREE.MathUtils.lerp(-Math.PI / 2, splay, swung);
      slide.position.y = SHORTEN * (1 - extended);
    }
  }
  update(0);

  return { group, update };
}
