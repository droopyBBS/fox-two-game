// The enemy base's three defences: a ZSU-23-4 Shilka (tracked hull, wide flat turret, four 23 mm
// barrels, the round Gun Dish radar at the back), an Igla missile team in a sandbag ring, and a 9K33 Osa
// (six big-wheeled hull, turret with the round tracking dish, the search aerial behind, three missile
// boxes each side). Front is -z, up is +y, origin on the ground in the middle unless said. Sizes from
// public descriptions; the details are from memory of photos. buildDefence is what never moves;
// buildMoving is the parts enemy-defence-motion.js turns, each drawn about its own pivot (PIVOTS).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DEFENCES } from '../config/defences.js';
import { paint, prism, box, drum } from './ground-target-models.js';
import { limb, trunk, standingLegs, spotter } from './enemy-soldier-model.js';

const GREEN = 0x55603a, TOP = 0x657047, DARK = 0x2b3022, RUBBER = 0x1b1b19, STEEL = 0x30322a, GLASS = 0x1c2a31;
const BAG = 0x9d8a62, BAG_DARK = 0x857450, DISH = 0x737a66;

// Where each part turns: up from the ground, forward of the vehicle's middle.
export const PIVOTS = {
  gun: DEFENCES.aaa.muzzle + 1.4,            // sim/defences.js: tracers start here
  samTurret: -0.7, launcher: 2.75,
  search: { up: 3.72, f: -0.55 },            // behind the turret's own pivot
  shooter: 0.95,                             // his waist
};
// How far in front of the gun pivot the muzzles are.
export const MUZZLE_REACH = 3.55;

// A round bar from a to b, each [right, up, forward].
const bar = (colour, radius, a, b, sides = 6) => limb(colour, radius, radius, a, b, sides);

// A radar dish facing forward, at [right, up, forward].
function dish(colour, radius, depth, [x, up, f]) {
  const g = new THREE.CylinderGeometry(radius, radius * 0.6, depth, 14);
  g.rotateX(-Math.PI / 2);
  g.translate(x, up, -f);
  return paint(g, colour);
}

function aaa() {
  const parts = [
    prism(GREEN, [[-3.25, 0.55], [2.7, 0.55], [3.3, 1.05], [2.4, 1.45], [-3.25, 1.45]], 2.5),
    box(DARK, 0.5, 2.55, 3.0, 1.3, 1.5, -0.7),                         // the driver's hatch
  ];
  for (const x of [-1, 1]) {
    parts.push(prism(STEEL, [[-3.1, 0.05], [2.9, 0.05], [3.3, 0.7], [3.05, 0.95], [-3.3, 0.95], [-3.3, 0.5]], 0.36, x * 1.37));
    parts.push(box(GREEN, 0.45, -3.3, 3.25, 0.98, 1.1, x * 1.33));
    for (let k = 0; k < 6; k++) parts.push(drum(DARK, 0.36, 0.05, x * 1.57, 0.4, -2.45 + k * 0.98));
  }
  return mergeGeometries(parts);
}

// The wide turret, its front and sides sloped, with the Gun Dish folded up at the back.
function aaaTurret() {
  return mergeGeometries([
    prism(TOP, [[-1.9, 1.45], [1.5, 1.45], [1.7, 1.8], [1.0, 2.35], [-1.8, 2.35]], 2.95, 0, (up) => (up > 2 ? 0.86 : 1)),
    box(DARK, 0.6, -0.4, 0.2, 2.35, 2.45, -0.7), box(DARK, 0.5, -0.9, -0.4, 2.35, 2.43, 0.7), // hatches
    bar(DARK, 0.12, [0, 2.3, -1.6], [0, 3.05, -1.75]),
    dish(DISH, 0.55, 0.3, [0, 3.2, -1.72]), dish(DARK, 0.09, 0.12, [0, 3.2, -1.32]),
    bar(DARK, 0.03, [0, 2.7, -1.55], [0, 3.2, -1.3]),
  ]);
}

// The gun mounting and four barrels, about the pivot, level and pointing forward.
function aaaGuns() {
  const parts = [box(DARK, 0.9, 0.75, 1.75, -0.24, 0.24)];
  for (const x of [-1, 1]) {
    for (const up of [-0.12, 0.12]) {
      parts.push(bar(STEEL, 0.055, [x * 0.22, up, 1.6], [x * 0.22, up, MUZZLE_REACH]));
      parts.push(bar(DARK, 0.085, [x * 0.22, up, MUZZLE_REACH - 0.45], [x * 0.22, up, MUZZLE_REACH]));
    }
    parts.push(box(STEEL, 0.14, 1.75, 2.2, -0.19, 0.19, x * 0.22)); // the water jackets' clamp
  }
  return mergeGeometries(parts);
}

// The pit's sandbags, the case of spare missiles, the spotter and the shooter's legs.
function manpad() {
  const parts = [...standingLegs(), ...spotter(1.05, -0.35), box(DARK, 0.3, -1.6, -1.0, 0, 0.25, -0.9), box(GREEN, 0.2, -1.55, -0.05, 0, 0.18, -1.35)];
  // Two staggered courses of sandbags, open at the back.
  for (let course = 0; course < 2; course++) {
    for (let k = 0; k < 18; k++) {
      const a = ((k + course / 2) / 18) * Math.PI * 2;
      if (Math.cos(a) < -0.88) continue;
      const bag = new THREE.BoxGeometry(0.82, 0.3, 0.45);
      bag.rotateY(a);
      bag.translate(-Math.sin(a) * 2.3, 0.15 + course * 0.29, -Math.cos(a) * 2.3);
      parts.push(paint(bag, (k + course) % 3 ? BAG : BAG_DARK));
    }
  }
  return mergeGeometries(parts);
}

// The shooter from the waist up, about his waist, the launch tube on his right shoulder tipped up 15 deg.
function shooter() {
  const tube = (f) => [0.19, 0.6 + f * 0.27, f];
  return mergeGeometries([
    ...trunk([0, 0, 0], [[0.19, 0.55, 0.36], [0.12, 0.66, 0.6]]),
    limb(GREEN, 0.065, 0.065, tube(-0.6), tube(0.95), 9),
    limb(DARK, 0.085, 0.085, tube(0.83), tube(1.02), 9),       // the muzzle
    limb(DARK, 0.08, 0.08, tube(-0.62), tube(-0.52), 9),
    limb(DARK, 0.05, 0.05, [0.19, 0.6, 0.3], [0.19, 0.45, 0.32]), // the grip stock and battery
    limb(DARK, 0.055, 0.055, tube(0.6), [0.19, 0.62, 0.72]),
  ]);
}

function sam() {
  const parts = [
    // The boat-shaped hull: a long sloped bow, flat deck, cab windows at the front.
    prism(GREEN, [[-4.55, 0.9], [-3.9, 0.55], [3.6, 0.55], [4.6, 1.35], [3.5, 2.0], [-4.55, 2.0]], 2.7),
    prism(GLASS, [[3.6, 1.95], [4.2, 1.6], [4.15, 1.75], [3.62, 2.04]], 2.2),
    box(TOP, 2.3, 2.3, 3.4, 2.0, 2.2),
    box(DARK, 1.6, -4.2, -2.9, 2.0, 2.08),                             // engine deck louvres
  ];
  for (const x of [-1, 1]) {
    for (const f of [3.0, -0.1, -3.2]) parts.push(drum(RUBBER, 0.66, 0.42, x * 1.3, 0.66, f, 12), drum(DARK, 0.3, 0.05, x * 1.53, 0.66, f, 8));
  }
  return mergeGeometries(parts);
}

// The turret with its tracking and command dishes, about the turret's pivot.
function samTurret() {
  const c = -PIVOTS.samTurret; // shapes given in vehicle terms
  return mergeGeometries([
    prism(TOP, [[-2.2 + c, 2.0], [0.7 + c, 2.0], [0.5 + c, 3.0], [-2.0 + c, 3.0]], 1.5),
    dish(DISH, 0.72, 0.3, [0, 2.75, 0.85 + c]), dish(DARK, 0.16, 0.2, [0, 2.75, 1.05 + c]),
    dish(DISH, 0.26, 0.25, [-0.72, 3.15, 0.55 + c]), dish(DISH, 0.26, 0.25, [0.72, 3.15, 0.55 + c]),
    bar(DARK, 0.1, [0, 3.0, PIVOTS.search.f], [0, 3.55, PIVOTS.search.f]),
    box(DARK, 2.0, -0.2, 0.2, 2.62, 2.88),                             // the launchers' trunnion
  ]);
}

// Three ribbed missile boxes each side, about their trunnion, lying level.
function samLaunchers() {
  const parts = [];
  for (const x of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const at = x * (0.96 + k * 0.31);
      parts.push(bar(k % 2 ? TOP : GREEN, 0.145, [at, 0, -1.55], [at, 0, 1.75], 4));
      parts.push(bar(DARK, 0.155, [at, 0, 1.68], [at, 0, 1.78], 4));
    }
    for (const f of [-1.2, 0, 1.2]) parts.push(box(DARK, 0.92, f, f + 0.1, -0.14, 0.14, x * 1.27));
  }
  return mergeGeometries(parts);
}

// The wide elliptical search aerial and its feed, about its own upright axis.
function samSearch() {
  const aerial = new THREE.CylinderGeometry(1, 1, 0.12, 18);
  aerial.rotateX(Math.PI / 2);
  aerial.scale(1.05, 0.45, 1);
  aerial.rotateX(-0.2);
  return mergeGeometries([paint(aerial, DISH), bar(DARK, 0.04, [0, -0.45, 0], [0, -0.05, 0.5]), box(DARK, 0.16, 0.45, 0.6, -0.1, 0.05)]);
}

export const buildDefence = { aaa, manpad, sam };
export const buildMoving = { aaaTurret, aaaGuns, shooter, samTurret, samLaunchers, samSearch };
