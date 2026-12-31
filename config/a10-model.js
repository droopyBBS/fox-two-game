// Every number for the outside of the A-10C. Measured off the three-view drawing "A-10A
// Thunderbolt II diagram.svg" (Wikimedia Commons), scaled to 17.5 m span and 16.3 m long, and
// checked against US Air Force photos; heights and thicknesses are estimates. Metres. The pilot's
// eye is the origin: -Z is forward, +X is right, +Y is up. y is before the outside is lowered by
// COCKPIT.railDrop.
export const A10 = {
  paint: {
    top: 0x6e767f, side: 0x888f97, belly: 0x9aa0a7, nose: 0x737b84, line: 0x4b525a, // two ghost greys
    dark: 0x22272c, inside: 0x0c0d0f, gun: 0x2b2e31, metal: 0x8d9298, hot: 0x54504a,
    white: 0xd8dbde, red: 0xa8261c, green: 0x1f8a4c, roundel: 0x565e67,
  },

  // The hole in the top of the fuselage for the canopy: front, back, half width. From `taper` aft it
  // narrows to backHalf, following the glass in.
  opening: { front: -1.3, back: 1.55, half: 0.47, taper: 0.85, backHalf: 0.42 },

  // The fuel receptacle's slipway on top of the nose: z of its middle, its length and width.
  slipway: { z: -1.95, length: 0.32, width: 0.14, swing: 0.3, seconds: 1.5 }, // swing: radians the door's front drops
  // The night refuelling lights (a10/slipway-lights.js), worked by the RCVR LT knob: a lamp each side of
  // the slipway and a floodlight on the spine for the nacelles. Which lights exist is from the DCS A-10C
  // manual; places, colour and strength are estimates.
  rcvrLight: {
    levels: [0, 0.45, 1], // the knob's positions in turn: OFF, DIM, BRT
    colour: 0xfff0c8, glassOff: 0x30343a, lensDay: 0.25, // lensDay: how bright the lamps look by day
    lampOut: 0.035, // metres from the slipway's edge
    pool: { width: 0.7, length: 0.8, reach: 0.17, power: 0.13 }, // the lit patch of nose
    flood: { z: 3.2, reach: 6, wrap: 0.35, power: 0.1 },        // z: where it sits on the spine
  },
  // Fuselage cross-sections: [z, halfWidth, top, bottom, boxiness, topBoxiness]. Boxiness 2 is an
  // oval, more is squarer. Beside the canopy the top is very square, so the shoulders come up to the
  // sill, and behind the pilot the top rises gently into the humped spine.
  body: [
    [-3.36, 0.2, -1.05, -1.5, 2, 2], [-3.15, 0.38, -0.92, -1.58, 2.2, 2.2], [-2.6, 0.55, -0.74, -1.66, 2.4, 2.4],
    [-1.9, 0.64, -0.52, -1.72, 2.6, 2.6], [-1.46, 0.665, -0.375, -1.745, 2.65, 4], [-1.3, 0.67, -0.335, -1.75, 2.7, 6],
    [0, 0.69, -0.33, -1.78, 2.8, 6], [0.4, 0.69, -0.325, -1.785, 2.8, 6], [0.95, 0.69, -0.25, -1.79, 2.8, 4.8],
    [1.55, 0.69, -0.11, -1.8, 2.75, 3.5], [1.97, 0.685, -0.02, -1.81, 2.6, 2.8], [2.4, 0.68, -0.05, -1.82, 2.5, 2.5],
    [3.4, 0.68, -0.22, -1.88, 2.6, 2.6], [5.0, 0.67, -0.3, -1.9, 2.6, 2.6], [6.4, 0.6, -0.31, -1.86, 2.5, 2.5],
    [7.8, 0.47, -0.55, -1.82, 2.3, 2.3], [9.4, 0.36, -0.95, -1.8, 2.2, 2.2], [11.0, 0.3, -1.12, -1.76, 2.2, 2.2],
    [12.2, 0.24, -1.2, -1.68, 2.2, 2.2], [12.85, 0.08, -1.36, -1.52, 2, 2],
  ],
  // The black "false canopy" painted under the nose: [z, half width].
  falseCanopy: [[-2.9, 0.02], [-2.35, 0.2], [-1.6, 0.33], [-0.6, 0.31], [0.2, 0.16], [0.75, 0.02]],

  // GAU-8: the barrel cluster under the nose. The firing barrel is on the centre line, so the
  // cluster sits a little to the left.
  gun: { x: -0.08, y: -1.43, muzzle: -3.62, back: -2.9, radius: 0.15, barrel: 0.032, barrels: 7 },

  // Wing, each side. Stations [x, y, lead z, trail z, thickness]: inner panel flat, outer with dihedral.
  wing: {
    inner: [[0.55, -1.7, 3.35, 6.35, 0.46], [3.05, -1.7, 3.45, 6.3, 0.42]],
    outer: [[3.05, -1.7, 3.45, 6.3, 0.42], [8.5, -1.18, 4.0, 5.92, 0.22]],
    tip: { drop: 0.3, out: 0.26 },  // the drooped tips
    hinge: 0.7,                     // flap and aileron hinge, share of the chord from the front
    flapIn: [0.08, 0.94],           // along the inner panel
    flapOut: [0.02, 0.4],           // along the outer panel
    aileron: [0.42, 0.97],          // along the outer panel: it also splits open as the speed brake
  },
  // Main wheel pods under the wing: centre x and y, z of nose and tail, radius.
  pod: { x: 2.65, y: -1.86, front: 2.45, back: 5.7, radius: 0.3 },
  // Pylons: x from the middle, the same places as the stations in config/loadout.js. Under each wing
  // stations 4, 3, 2 and 1 (mirrored on the right); under the fuselage 5, 6 and 7, hanging from y = belly.
  pylons: [2.05, 3.5, 5.6, 6.9],
  bellyPylons: { x: [-0.5, 0, 0.5], y: -1.7 },

  // Engines high on the rear fuselage: centre x and y, and radius by z.
  engine: {
    x: 1.5, y: -0.4,
    nacelle: [[6.3, 0.66], [6.48, 0.74], [7.0, 0.77], [8.1, 0.76], [8.9, 0.68], [9.35, 0.55]],
    intake: 0.592, fanDepth: 0.45, nozzle: [[9.3, 0.47], [9.95, 0.34]], // intake: lip inside radius; fanDepth: fan behind the lip
    pylon: { z0: 6.8, z1: 9.1, thick: 0.16 }, // the stub that holds it off the fuselage
  },

  // The turning fans (a10/fan.js). Speeds are what LOOKS right, in turns a second, not real RPM.
  fan: {
    blades: 28,          // counted on photos of the real one
    turn: -1,            // -1: anticlockwise seen from in front (read from the blade edges in photos)
    lean: -0.07,         // how far the tips curve round from the roots, radians (from photos)
    idle: 3,             // turns a second at idle
    full: 8,             // turns a second at full throttle
    fullPower: 50,       // engine power at full throttle (military: the A-10 has no afterburner)
    spoolCurve: 1.6,     // below idle: speed follows RPM to this power, so the starter turns it slowly
    ease: 0.3,           // seconds to follow a change
    solid: 0.45,         // turns a second: the blur starts to come in
    gone: 0.9,           // and here the single blades are gone
    discStep: 0.13,      // most the streaks move in one frame, in turns
    fineGone: 5.5,       // the fine idle streaks have faded out by this speed
    fullStreak: 1,       // strength of the broad streaks at full throttle (1 at idle)
  },

  // Tailplane: [x, y, lead z, trail z, thickness], centre to fin.
  tail: { stations: [[0.15, -1.45, 10.7, 12.65, 0.18], [2.85, -1.45, 10.85, 12.6, 0.11]], elevator: [0.06, 0.97], hinge: 0.66 },
  // Fins at the tailplane ends: [y, lead z, trail z, thickness] from bottom to top, at x.
  fin: {
    x: 2.92,
    stations: [[-1.95, 11.35, 12.55, 0.08], [-1.45, 10.75, 12.75, 0.16], [0.85, 11.1, 12.35, 0.09], [1.02, 11.3, 12.25, 0.04]],
    rudder: [-1.35, 0.8], hinge: 0.66,
  },

  // Landing gear (a10/gear.js). The wheels stand on the same ground as the F-16's physics wheels.
  gear: {
    nose: { x: 0.3, z: -0.7, pivotY: -1.5, wheel: 0.33, width: 0.18, fold: 1.62 }, // offset right of the gun
    main: { z: 4.45, pivotY: -1.82, wheel: 0.47, width: 0.3, fold: 1.5, drop: 0.15 }, // folds forward and down, half showing
    groundY: -2.68, groundSlope: -0.015, // height of the ground at z, gear down (matches config/landing-gear.js)
  },
  // Surface travel, degrees (the flaps follow sim/flaps.js).
  travel: { elevator: 20, aileron: 20, rudder: 25, split: 50 },
};
