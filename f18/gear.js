// The Hornet's landing gear: one long nose leg with twin wheels and a launch bar, and two main
// legs with big single wheels, behind doors (gear-doors.js) that open first. Same interface as createExteriorGear
// (cockpit/exterior-gear.js): { group, update(t) }, t from 0 (up) to 1 (down). The bottoms of the
// tyres with the gear down are exactly where the ground physics puts them (both read config/f18-body.js).
// Stowed, the nose leg lies forward, and each main leg lies aft with its wheel turned flat.
// Positions are estimates. None of it can be seen from the seat.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { createSolids, block, cylinder } from '../cockpit/parts.js';
import { F18_NOSE as NOSE, F18_MAIN as MAIN } from '../config/f18-body.js';
import { rod } from './shapes.js';
import { F18 } from './exterior-numbers.js';
import { createF18GearDoors } from './gear-doors.js';
import { SWING, LEG_LENGTH, mainPose, mainParts } from './gear-pose.js';

const TYRE = 0x141518, DOOR = F18.paint.side, HUB = 0xd3d6d2;
const WHITE = 0xd3d6d2, CHROME = 0xaab2ba, BRACE = 0xb9bdb8; // the Navy paints the Hornet's gear white
const NOSE_LIFT = 0.28; // how far the stowed nose leg is drawn up, so it clears the shut doors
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
    solids.add(cylinder(radius * 0.2, radius * 0.2, width + 0.05, 10), CHROME, [x, -length, 0], turn);
    solids.add(cylinder(radius * 0.8, radius * 0.8, width + 0.012, 24), 0x22242a, [x, -length, 0], turn); // the sidewall step
  }

  // Nose leg: strut, twin wheels with their axle, the angled launch bar and a panel on one side.
  const nose = createSolids();
  nose.add(cylinder(0.06, 0.06, NOSE.length * 0.55, 12), WHITE, [0, -NOSE.length * 0.275, 0]);
  nose.add(cylinder(0.04, 0.04, NOSE.length * 0.55, 12), CHROME, [0, -NOSE.length * 0.72, 0]);
  rod(nose, [0, -NOSE.length * 0.45, 0], [0, -0.02, 0.4], 0.028, BRACE);             // drag brace
  for (const s of [-1, 1]) rod(nose, [s * 0.05, -NOSE.length * 0.4, 0], [s * 0.13, -0.02, -0.05], 0.018, BRACE);
  rod(nose, [0, -NOSE.length * 0.53, -0.05], [0, -NOSE.length * 0.68, -0.14], 0.018, WHITE); // torque links
  rod(nose, [0, -NOSE.length * 0.68, -0.14], [0, -NOSE.length * 0.85, -0.04], 0.018, WHITE);
  nose.add(cylinder(0.05, 0.035, 0.05, 10), 0xfff4cc, [0, -NOSE.length * 0.33, -0.09], [Math.PI / 2, 0, 0]); // taxi light
  nose.add(cylinder(0.065, 0.065, 0.1, 10), WHITE, [0, -NOSE.length * 0.55, 0]);
  nose.add(cylinder(0.025, 0.025, 0.4, 8), CHROME, [0, -NOSE.length, 0], [0, 0, Math.PI / 2]);
  for (const side of [-1, 1]) wheel(nose, side * (NOSE.width / 2 + 0.03), NOSE.length, NOSE.wheel, NOSE.width, 0);
  nose.add(block(0.03, NOSE.length * 0.5, NOSE.wheel * 1.4), DOOR, [0.13, -NOSE.length * 0.3, 0.05]);
  const noseLeg = nose.mesh(material);
  noseLeg.position.set(...NOSE.hinge);
  const bar = createSolids(); // the launch bar, on its own pivot
  rod(bar, [0, 0, 0], [0, -NOSE.length * 0.37, -0.64], 0.025, BRACE);
  const launchBar = bar.mesh(material);
  launchBar.position.set(0, -NOSE.length * 0.6, 0.02);
  noseLeg.add(launchBar);
  group.add(noseLeg);

  const paints = { white: WHITE, chrome: CHROME, brace: BRACE };
  const bars = (solids, list) => { for (const p of list) rod(solids, p.a, p.b, p.r, paints[p.colour], p.sides); };
  const mains = [-1, 1].map((side) => {
    const hinge = new THREE.Group();
    const parts = mainParts(side); // gear-pose.js

    const upper = createSolids(); // the sleeve the lower leg slides in, with a panel on the outside
    bars(upper, parts.upper);
    upper.add(block(...parts.panel.size), DOOR, parts.panel.at);

    const lower = createSolids();
    bars(lower, parts.lower);
    const slide = lower.mesh(material);
    const tyre = createSolids(); // on its own pivot: it turns flat as the leg stows
    wheel(tyre, 0, 0, MAIN.wheel, MAIN.width, 0);
    const spin = tyre.mesh(material);
    spin.position.y = -LEG_LENGTH;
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
    noseLeg.rotation.x = NOSE.fold * (1 - legs); // the nose leg folds forwards, as the real one does
    noseLeg.position.y = NOSE.hinge[1] + NOSE_LIFT * (1 - legs);
    launchBar.rotation.x = BAR_FOLD * (1 - legs);
        for (const { side, hinge, slide, spin } of mains) {
      const pose = mainPose(side, legs);
      hinge.visible = legs > 0;
      hinge.position.set(...pose.at);
      hinge.rotation.set(...pose.turn);
      slide.position.y = pose.slide;
      spin.rotation.set(...pose.spin);
    }
  }
  update(0);
  return { group, update };
}
