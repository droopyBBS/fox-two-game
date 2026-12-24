// The Su-27S flight numbers, put over the F-16's when it is picked (config/airframes.js,
// sim/airframe.js). Metres, kilograms, seconds.
// PUBLISHED: wing area 62 m2, span 14.7 m, two AL-31F of 76 kN dry and 123 kN reheat (static, each),
// 1,400 km/h at sea level, Mach 2.35 high up, about 300 m/s climb, 9 G, 26 degrees angle-of-attack
// limit, approach about 280 km/h. ESTIMATED: mass in this state, inertia, the lift and drag curves,
// how thrust changes with height and speed, roll rate, gear speed, flap angles.
// The turning moments still come from the F-16 tables (we have no Su-27 ones), with its own inertia.
import { COCKPIT } from './cockpit.js';
import { SU27 } from './su27-model.js';
import { SU27_LAYOUT } from './su27-layout.js';

const lowered = (points) => points.map(([x, y, z]) => [x, y - COCKPIT.railDrop, z]);
const tyre = (leg, x) => [x, SU27.gear.groundY - COCKPIT.railDrop, leg.z];
const mirror = (list) => list.flatMap(([f, r, d, size]) => (r ? [[f, r, d, size], [f, -r, d, size]] : [[f, r, d, size]]));

export const SU27_FLIGHT = {
  name: 'Su-27',
  layout: SU27_LAYOUT, // where its controls are (the real cockpit's)
  f16: {
    length: 21.9,
    span: 14.7,
    mass: 21500,           // empty 16.4 t, about half fuel and the pilot
    wingArea: 62,
    span_aero: 14.7,
    chord: 4.6,
    inertia: { ix: 90000, iy: 370000, iz: 430000, ixz: 3000 },
    engineMomentum: 300,
    engines: 2,
    fuelPerEngine: 0.65,   // each of its two engines, against the F-16's one (1.3 for the pair)
    thrustLapse: 0,
    waveDrag: { size: 0 }, // the drag rise is in cd0 below
    extraDrag: 0,
    // Lift by angle of attack (-10 to 45 degrees in steps of 5); drag = cd0 + k * lift * lift, by Mach.
    polar: {
      cl: [-0.58, -0.28, 0.03, 0.4, 0.8, 1.17, 1.48, 1.72, 1.82, 1.85, 1.76, 1.62],
      mach: [0, 0.8, 0.9, 1.0, 1.15, 1.4, 1.8, 2.35, 2.6],
      cd0: [0.022, 0.022, 0.025, 0.04, 0.05, 0.047, 0.04, 0.0345, 0.034],
      k: [0.105, 0.105, 0.12, 0.16, 0.2, 0.24, 0.3, 0.38, 0.4],
    },
    // Both engines together, kN. Rows: Mach 0 to 2.4 by 0.4. Columns: height 0 to 18 km by 3 km.
    engineTable: {
      idle: [[9, 8, 7, 6, 5, 4, 3], [2, 3, 4, 4, 4, 3, 2], [-6, -2, 1, 2, 3, 3, 2], [-14, -8, -3, 0, 2, 2, 2],
        [-18, -12, -6, -2, 1, 2, 2], [-20, -14, -8, -3, 0, 2, 2], [-22, -15, -9, -4, 0, 2, 2]],
      mil: [[140, 106, 79, 57, 39, 25, 15], [140, 108, 82, 60, 42, 27, 16], [150, 118, 92, 69, 49, 31, 19],
        [160, 135, 108, 83, 60, 38, 23], [150, 140, 118, 94, 70, 45, 28], [120, 125, 112, 95, 72, 47, 29], [90, 100, 95, 85, 65, 43, 27]],
      max: [[232, 178, 134, 98, 66, 41, 25], [248, 190, 143, 105, 71, 44, 27], [282, 220, 168, 124, 85, 53, 33],
        [300, 255, 200, 152, 106, 66, 41], [290, 280, 235, 185, 132, 82, 51], [270, 280, 260, 215, 160, 100, 62], [240, 260, 265, 230, 175, 110, 68]],
    },
    startList: 'su27',     // its own cold start (sim/start-su27.js)
    armSwitches: true,     // ГЛАВ ВКЛ on the weapons panel (no LASER ARM switch: nothing here uses one)
    masterSteps: ['off', 'arm'],
    wcs: 'su27',           // radar page, helmet sight and launch cues (sim/su27-wcs.js)
    weapons: ['gun', 'r73', 'r27r', 'r27et'],
    hud: true,             // its own symbols (ui/hud-su27.js)
    radar: true,           // the N001, shown on the display top right
    bombs: false,          // the "Bombing run" switches to the F-16
    carrier: false,        // the plain Su-27 is a land jet
    hook: false,           // and has no tail hook
    lessons: false,
    challenge: { speed: 78, height: 170, distance: 3000 }, // approach at about 150 knots (280 km/h)
    legStiffness: 2.3,     // the legs carry more than twice an F-16
    speedBrake: { drag: 0.055, seconds: 2.5 },
    gear: { drag: 0.032, seconds: 5 },
    fcs: {
      maxG: 8.7,           // the real limit is 9
      maxAlpha: 26,
      maxRollRate: 210,
      gearDownAlpha: 14,
      gearDownGroundAlpha: 11.5, // the nozzles and tail boom
    },
  },
  gearLimit: { knots: 378, mach: 0.7 }, // 700 km/h
  stall: { alpha: 23, alphaKnots: 220, slowKnots: 115, steepKnots: 185 },
  // Its automatic leading-edge flaps and flaperons (put over config/flaps.js).
  flaps: { lef: { max: 30, gear: 20 }, tef: { gearDown: 18 }, fullBelow: 280, stowedAbove: 340 },
  // The radar's range scales, put over config/radar.js: 25, 50, 100 and 150 km.
  scope: { range: 50000, ranges: [25000, 50000, 100000, 150000] },
  // The GSh-30-1 in the right wing root, put over config/gun.js: 30 mm, one barrel, 150 rounds. ESTIMATES
  // except the load and the rate.
  gun: {
    rounds: 150,
    rate: 27,              // 1,500 to 1,800 a minute
    muzzleSpeed: 860,
    muzzle: [7.6, 0.8, -0.57], // forward, right, down from the centre of gravity: beside the cockpit, on the right
    spread: 0.003,
    drag: 0.00018,
    damage: 6,             // 5 hits bring a jet down
    burst: { size: 2.6, life: 0.25 },
    tracer: { width: 0.34 },
    // at: right, up, back from the pilot's eye; lean below 0: the flame tips away from the right side.
    flash: { at: [0.81, -0.77, -0.8], length: 1.5, width: 0.18, lean: -0.15, glow: 0.45, glowStrength: 0.7, spill: 0.75, spillStrength: 0.22, flicker: 27, dim: 0.5, short: 0.55 },
    shake: { strength: 1.4 },
    // A slow heavy gun: you hear the single thumps in it.
    sound: { idle: 9, bodyLow: 420, body: 1, growl: 0.6, crackBand: 520, crackQ: 0.8, crack: 1.1, top: 2200, loud: 3.3 },
  },
  // Wheels, centre of gravity and the points that must not touch the ground (put over config/landing-gear.js).
  ground: {
    cg: SU27.cg,
    tyres: { nose: tyre(SU27.gear.nose, 0), left: tyre(SU27.gear.main, -SU27.gear.main.x), right: tyre(SU27.gear.main, SU27.gear.main.x) },
    hull: { body: lowered(SU27.hull.body), leftWing: lowered(SU27.hull.leftWing), rightWing: lowered(SU27.hull.rightWing) },
  },
  // Little balls along the Su-27 for hitting other jets: [forward, right, down, radius] from the
  // centre of gravity (a right-hand ball is mirrored to the left).
  hitbox: {
    balls: mirror([
      [12, 0, -0.35, 0.35], [10.5, 0, -0.3, 0.6], [9, 0, -0.25, 0.8], [7, 0, -0.2, 0.9], [5, 0, -0.2, 0.9], [3, 0, -0.3, 0.8], [1, 0, -0.3, 0.7],
      [3, 1.1, 0.2, 0.9], [1, 1.25, 0.2, 0.9], [-1, 1.27, 0.15, 0.85], [-3, 1.27, 0.1, 0.75], [-5.5, 1.27, 0.1, 0.65],
      [-7.5, 0, -0.2, 0.35], [-9, 0, -0.2, 0.3],
      [0.5, 2.7, -0.15, 0.6], [-0.3, 3.9, -0.1, 0.6], [-1.1, 5.1, -0.05, 0.55], [-1.9, 6.3, 0, 0.5], [-2.3, 7.2, 0, 0.4],
      [-6, 3, -0.05, 0.5], [-6.8, 4.4, -0.05, 0.45],
      [-4, 2.04, -1.2, 0.5], [-5, 2.04, -2.4, 0.5], [-5.6, 2.04, -3.5, 0.4],
    ]),
  },
};
