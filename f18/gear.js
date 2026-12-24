// The Hornet's landing gear: one long nose leg with twin wheels and a launch bar, and two main
// legs with big single wheels, behind doors (gear-doors.js) that open first. Same interface as createExteriorGear
// (cockpit/exterior-gear.js): { group, update(t) }, t from 0 (up) to 1 (down). The bottoms of the
// tyres with the gear down are exactly where the ground physics (config/landing-gear.js) puts them.
// Stowed, the nose leg lies aft, and each main leg lies aft with its wheel turned flat.
// Positions are estimates. None of it can be seen from the seat.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { COLORS as C, createSolids, block, cylinder } from '../cockpit/parts.js';
import { NOSE, MAIN } from '../config/landing-gear.js';
import { rod } from './shapes.js';
import { F18 } from './exterior-numbers.js';
import { createF18GearDoors } from './gear-doors.js';

const TYRE = 0x141518, DOOR = 0x949ca2, HUB = 0xb8bec4;
const SHORTEN = 0.42;  // how much shorter a main leg is while folding
const SWING = 0.55;    // share of the legs' travel spent swinging out; the rest extends them
const NOSE_LIFT = 0.28; // how far the stowed legs are drawn up, so they clear the shut doors
const MAIN_LIFT = 0.18;
const BAR_FOLD = -1.07; // the launch bar folds along the nose leg, radians

export function createF18Gear() {
  const group = new THREE.Group();
  group.position.y = -COCKPIT.railDrop; // stays level with the lowered fuselage
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });

  // A wheel on an axle at the bottom of a leg that hangs tilted by lean, centred at x.
  function wheel(solids, x, length, radius, width, lean) {
    const turn = [0, 0, Math.PI / 2 - lean]; // keeps the axle level
    solids.add(cylinder(radius, radius, width, 24), TYRE, [x, -length, 0], turn);
    solids.add(cylinder(radius * 0.55, radius * 0.55, width + 0.02, 16), HUB, [x, -length, 0], turn);
  }

  // Nose leg: strut, twin wheels with their axle, the angled launch bar and a panel on one side.
  const nose = createSolids();
  nose.add(cylinder(0.06, 0.06, NOSE.length * 0.55, 12), C.metal, [0, -NOSE.length * 0.275, 0]);
  nose.add(cylinder(0.04, 0.04, NOSE.length * 0.55, 12), 0xd8dde2, [0, -NOSE.length * 0.72, 0]);
  nose.add(cylinder(0.025, 0.025, 0.4, 8), C.metal, [0, -NOSE.length, 0], [0, 0, Math.PI / 2]);
  for (const side of [-1, 1]) wheel(nose, side * (NOSE.width / 2 + 0.03), NOSE.length, NOSE.wheel, NOSE.width, 0);
  nose.add(block(0.03, NOSE.length * 0.5, NOSE.wheel * 1.4), DOOR, [0.13, -NOSE.length * 0.3, 0.05]);
  const noseLeg = nose.mesh(material);
  noseLeg.position.set(...NOSE.hinge);
  const bar = createSolids(); // the launch bar, on its own pivot
  rod(bar, [0, 0, 0], [0, -NOSE.length * 0.37, -0.64], 0.025, 0x6c7279);
  const launchBar = bar.mesh(material);
  launchBar.position.set(0, -NOSE.length * 0.6, 0.02);
  noseLeg.add(launchBar);
  group.add(noseLeg);

  const length = Math.hypot(MAIN.out, MAIN.drop);
  const splay = Math.atan2(MAIN.out, MAIN.drop);
  const mains = [-1, 1].map((side) => {
    const hinge = new THREE.Group();
    hinge.position.set(side * MAIN.x, MAIN.y, MAIN.z);

    const upper = createSolids(); // the sleeve the lower leg slides in, with a panel on the outside
    upper.add(cylinder(0.085, 0.085, length * 0.55, 14), C.metal, [0, -length * 0.275, 0]);
    upper.add(block(0.03, length * 0.5, MAIN.wheel * 1.5), DOOR, [side * 0.12, -length * 0.27, 0]);

    const lower = createSolids();
    lower.add(cylinder(0.055, 0.055, length * 0.62, 12), 0xd8dde2, [0, -length * 0.69, 0]);
    lower.add(cylinder(0.02, 0.02, 0.2, 8), C.metal, [0, -length * 0.82, 0.08], [0.4, 0, 0]); // torque link
    const slide = lower.mesh(material);
    const tyre = createSolids(); // on its own pivot: it turns flat as the leg stows
    wheel(tyre, 0, 0, MAIN.wheel, MAIN.width, 0);
    const spin = tyre.mesh(material);
    spin.position.y = -length;
    slide.add(spin);

    hinge.add(upper.mesh(material), slide);
    group.add(hinge);
    return { side, hinge, slide, spin };
  });

  const doors = createF18GearDoors(material);
  group.add(...doors.parts);

  // gear: 0 stowed, 1 down and locked. Raising runs the same steps backwards.
  function update(gear) {
    const share = F18.doors.share;
    doors.set(THREE.MathUtils.smoothstep(gear / share, 0, 1));
    const legs = THREE.MathUtils.clamp((gear - share) / (1 - share), 0, 1);
    noseLeg.visible = legs > 0; // stowed: nothing may poke through the shut doors
    noseLeg.rotation.x = -NOSE.fold * (1 - legs); // the nose leg folds backwards
    noseLeg.position.y = NOSE.hinge[1] + NOSE_LIFT * (1 - legs);
    launchBar.rotation.x = BAR_FOLD * (1 - legs);
    const swung = THREE.MathUtils.smoothstep(legs / SWING, 0, 1);
    const extended = THREE.MathUtils.smoothstep((legs - SWING) / (1 - SWING), 0, 1);
    for (const { side, hinge, slide, spin } of mains) {
      hinge.visible = legs > 0;
      hinge.rotation.set(-Math.PI / 2 * (1 - swung), 0, side * splay * swung); // swings down from aft
      hinge.position.y = MAIN.y + MAIN_LIFT * (1 - swung);
      slide.position.y = SHORTEN * (1 - extended);
      spin.rotation.set(0, Math.PI / 2 * (1 - swung), -side * splay * swung); // level when down
    }
  }
  update(0);
  return { group, update };
}
