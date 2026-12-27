// The jets you can pick on the Loadout page. `f16` is the base set: it is whatever config/f16.js
// and config/hitbox.js say. Every other jet lists only the values that differ; they are put over
// the F-16's when it is picked (sim/airframe.js). Metres, kilograms, seconds.
// The F-16 aerodynamic tables (sim/f16data.js) are the only ones we have, so the F-18 uses them
// too, with its own mass, wing size, inertia, engines and flight computer limits. ALL F-18 NUMBERS
// ARE ESTIMATES (from public figures for an F/A-18C with missiles and about half fuel): tune here.
// Wheels, centre of gravity and ground hit points: config/landing-gear.js, unless a jet has `ground`.
import { F18_LAYOUT } from './f18-layout.js';
import { F18_GROUND, F18_MUZZLE, F18_POD } from './f18-body.js';
import { A10_LAYOUT } from './a10-layout.js';
import { SU27_FLIGHT } from './su27-flight.js';

export const AIRFRAMES = {
  f16: { name: 'F-16' },
  f18: {
    name: 'F-18',
    layout: F18_LAYOUT, // where its controls and screens are (the real Hornet's)
    // The targeting pod on the left cheek (put over config/tgp.js): its eye, and what the jet hides from
    // it, worst to the right across the belly. ESTIMATES.
    tgp: {
      eye: [F18_POD.x, -1.8, F18_POD.nose],
      mask: [[-180, -25], [-135, -15], [-90, 4], [-45, 8], [0, 6], [45, -2], [90, -10], [135, -20], [180, -25]],
    },
    f16: {
      length: 17.07,
      span: 11.43,
      mass: 15500,
      wingArea: 37.16,
      span_aero: 11.43,
      chord: 3.52,
      inertia: { ix: 31000, iy: 190000, iz: 215000, ixz: 2000 },
      engineMomentum: 330,       // two engines
      engines: 2,
      fuelPerEngine: 0.7,        // so two engines burn 1.4 times the F-16's flow
      startList: 'f18',
      armSwitches: false,        // no MASTER ARM or LASER ARM switches here yet: always live
      thrustScale: 1.5,          // two F404s against the F-16's one F100, on the same table
      speedBrake: { drag: 0.06, seconds: 2 },
      gear: { drag: 0.04, seconds: 4 },
      fcs: { maxG: 7.2, maxAlpha: 30, maxRollRate: 230 },
      legStiffness: 2.3,         // carrier legs: on the F-16's springs they broke in a normal deck landing
    },
    ground: F18_GROUND, // wheels, centre of gravity, hit points (config/f18-body.js)
    // The same M61A2 cannon as the F-16's (config/gun.js), on top of the nose.
    gun: {
      muzzle: F18_MUZZLE,
      // at: right, up, back from the pilot's eye (y includes COCKPIT.railDrop). The port is
      // hidden under the glareshield from the seat, so the wide faint glow (lift) is what you see over it.
      flash: { at: [0.02, -0.86, -4.3], length: 0.8, width: 0.09, lean: 0, glow: 0.24, glowStrength: 0.7, spill: 0.42, spillStrength: 0.22, lift: 0.14, front: true },
    },
    // Little balls along the F-18 for hitting other jets: [forward, right, down, radius] from the
    // centre of gravity. 17 m long, 11.4 m across the wings, two fins canted out.
    hitbox: {
      balls: [
        [10.1, 0, 0.3, 0.25], [9.0, 0, 0.2, 0.45], [7.6, 0, 0.1, 0.65], [6.0, 0, 0, 0.85], [4.4, 0, -0.1, 1.0],
        [2.7, 0, 0, 1.0], [1.0, 0, 0, 0.95], [-0.8, 0, 0, 0.95], [-2.6, 0, 0, 0.9], [-4.3, 0, 0.1, 0.8],
        [1.6, 0.95, 0.35, 0.55], [-0.4, 0.9, 0.3, 0.6], [-2.6, 0.65, 0.3, 0.65], [-5.6, 0.51, 0.1, 0.5],
        [1.6, -0.95, 0.35, 0.55], [-0.4, -0.9, 0.3, 0.6], [-2.6, -0.65, 0.3, 0.65], [-5.6, -0.51, 0.1, 0.5],
        [-0.4, 2.0, 0.1, 0.7], [-0.7, 3.2, 0.1, 0.65], [-1.0, 4.4, 0.1, 0.6], [-1.3, 5.45, 0.1, 0.5],
        [-0.4, -2.0, 0.1, 0.7], [-0.7, -3.2, 0.1, 0.65], [-1.0, -4.4, 0.1, 0.6], [-1.3, -5.45, 0.1, 0.5],
        [-4.8, 1.6, 0.2, 0.55], [-5.7, 2.7, 0.25, 0.45], [-4.8, -1.6, 0.2, 0.55], [-5.7, -2.7, 0.25, 0.45],
        [-2.6, 1.1, -0.65, 0.5], [-3.2, 1.4, -1.55, 0.5], [-3.8, 1.7, -2.45, 0.45],
        [-2.6, -1.1, -0.65, 0.5], [-3.2, -1.4, -1.55, 0.5], [-3.8, -1.7, -2.45, 0.45],
      ],
    },
  },
  // The A-10C. ALL NUMBERS ARE ESTIMATES (public figures: 16.3 m long, 17.5 m span, 47 m2 wing, two
  // TF34 turbofans of about 40 kN each, about 380 knots level at sea level). It flies on the F-16's
  // tables, so how it feels is guesswork.
  a10: {
    name: 'A-10',
    layout: A10_LAYOUT,
    // The targeting pod on station 10, under the right wing, which hides what is above it. ESTIMATES.
    tgp: {
      eye: [5.6, -2.13, 3.0],
      mask: [[-180, -25], [-135, -22], [-90, -14], [-45, -5], [0, 4], [45, 6], [90, 2], [135, -18], [180, -25]],
    },
    f16: {
      length: 16.26,
      span: 17.53,
      mass: 15000,
      wingArea: 47,
      span_aero: 17.53,
      chord: 2.9,
      inertia: { ix: 70000, iy: 190000, iz: 250000, ixz: 2000 },
      engineMomentum: 150,
      engines: 2,
      fuelPerEngine: 0.7,      // one start list engine stands for both: fuel burn of the pair
      liftScale: 1.3,
      thrustScale: 1.42,       // 80 kN at rest against the F-16 table's 56
      thrustLapse: 0.5,
      afterburner: false,
      extraDrag: 0.03,
      waveDrag: { from: 0.6, over: 0.25, size: 0.2 }, // thick wing: a wall well below the speed of sound
      radar: false,
      armSwitches: false,
      hud: true,               // its own symbols (ui/hud-a10.js)
      carrier: false,
      lessons: false,
      startSpeed: 130,         // air starts: about 250 knots
      challenge: { speed: 72, height: 170, distance: 3000 }, // approach at about 140 knots
      legStiffness: 2, // heavier than the F-16: on its legs the nose wheel broke under braking
      speedBrake: { drag: 0.08, seconds: 3 },
      gear: { drag: 0.03, seconds: 4 },
      fcs: { maxG: 7.2, maxAlpha: 22, maxRollRate: 150, gearDownAlpha: 17 },
      controls: { afterburnerAt: 1, notch: 0 }, // no notch: the lever stops at military power
    },
    gearLimit: { knots: 200, mach: 0.5 },
    // The GAU-8 Avenger, put over config/gun.js. 30 mm, seven barrels, under the nose. ESTIMATES.
    gun: {
      rounds: 1174,
      rate: 65,              // 3,900 a minute
      muzzleSpeed: 1010,
      muzzle: [8.07, 0, 0.56], // the firing barrel: on the centre line at the nose, low (config/a10-model.js `gun`)
      spread: 0.004,
      drag: 0.00016,         // the heavy round keeps its speed better
      damage: 5,             // 6 hits bring a jet down
      burst: { size: 2.4, life: 0.25 }, // 30 mm high explosive
      tracer: { width: 0.32 },
      // at: right, up, back from the pilot's eye, just ahead of the barrels (y includes COCKPIT.railDrop).
      flash: { at: [0, -1.56, -3.68], length: 2.6, width: 0.36, lean: 0, glow: 1.0, glowStrength: 0.75, spill: 2.4, spillStrength: 0.35, lift: 0.8, dim: 0.82, short: 0.7, front: true },
      shake: { strength: 1.5 }, // 6 mm at most
      sound: { idle: 16, bodyLow: 520, body: 0.85, growl: 0.45, crackBand: 800, crackQ: 0.7, crack: 1, top: 2600, loud: 2.9 },
    },
    stall: { alpha: 20, alphaKnots: 180, slowKnots: 105, steepKnots: 160 },
    // Little balls along the A-10 for hitting other jets: [forward, right, down, radius] from the
    // centre of gravity. 16 m long, 17.5 m span, engines high at the back, twin fins.
    hitbox: {
      balls: [
        [7.4, 0, 0.5, 0.5], [6.0, 0, 0.3, 0.8], [4.2, 0, 0.1, 1.0], [2.2, 0, 0.1, 1.0], [0.2, 0, 0.3, 1.0],
        [-1.8, 0, 0.3, 0.9], [-3.8, 0, 0.3, 0.8], [-5.8, 0, 0.5, 0.6], [-7.6, 0, 0.5, 0.5],
        [0, 1.8, 0.7, 0.6], [0, 3.0, 0.6, 0.6], [-0.1, 4.2, 0.5, 0.6], [-0.2, 5.4, 0.4, 0.6], [-0.3, 6.6, 0.3, 0.6], [-0.4, 7.8, 0.2, 0.5],
        [0, -1.8, 0.7, 0.6], [0, -3.0, 0.6, 0.6], [-0.1, -4.2, 0.5, 0.6], [-0.2, -5.4, 0.4, 0.6], [-0.3, -6.6, 0.3, 0.6], [-0.4, -7.8, 0.2, 0.5],
        [-3.0, 1.5, -0.6, 0.75], [-4.4, 1.5, -0.6, 0.75], [-3.0, -1.5, -0.6, 0.75], [-4.4, -1.5, -0.6, 0.75],
        [-7.1, 1.2, 0.6, 0.5], [-7.1, 2.1, 0.6, 0.5], [-7.1, -1.2, 0.6, 0.5], [-7.1, -2.1, 0.6, 0.5],
        [-7.3, 2.9, -1.0, 0.5], [-7.3, 2.9, 0, 0.5], [-7.3, -2.9, -1.0, 0.5], [-7.3, -2.9, 0, 0.5],
      ],
    },
  },
  su27: SU27_FLIGHT, // config/su27-flight.js
};
