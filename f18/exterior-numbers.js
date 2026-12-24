// Every number for the outside of the F/A-18C Hornet. ALL OF THEM ARE ESTIMATES to tune, taken from
// a rough memory of the real jet (length 17.07 m, span 11.43 m, height 4.66 m), fitted around the
// shared ground physics (config/landing-gear.js). Metres. The pilot's eye is the origin: -Z is
// forward, +X is right, +Y is up. y here is before the outside is lowered by COCKPIT.railDrop.
export const F18 = {
  paint: {
    top: 0x8d959b, side: 0x949ca2, belly: 0xa9afb3, radome: 0x5f666c,
    line: 0x4c5359, inside: 0x0c0d0f, dark: 0x23282e, nozzle: 0x4a4540, nozzleDark: 0x2d2a27,
    blue: 0x1c2f55, white: 0xd8dcdf, red: 0xa8261c, green: 0x1f8a4c, yellow: 0xd2a922,
  },

  // The hole in the top line for the canopy (the cockpit draws the bubble): front, back, half width.
  opening: { front: -1.95, back: 1.95, half: 0.45 },

  // Fuselage cross-sections: [z, halfWidth, top, bottom, boxiness]. Boxiness 2 is an oval, 3 is squarer.
  // Two stations a centimetre apart at the ends of the opening make its crisp edges.
  body: [
    [-5.2, 0.02, -0.98, -1.02, 2], [-5.0, 0.12, -0.9, -1.08, 2], [-4.5, 0.27, -0.74, -1.2, 2], [-3.9, 0.4, -0.58, -1.3, 2.1],
    [-3.0, 0.52, -0.5, -1.38, 2.2], [-1.96, 0.57, -0.44, -1.43, 2.3], [-1.95, 0.57, -0.44, -1.43, 2.3],
    [-1.0, 0.62, -0.28, -1.46, 2.3], [0.5, 0.66, -0.26, -1.5, 2.3], [1.94, 0.7, -0.24, -1.52, 2.3],
    [1.95, 0.7, -0.24, -1.52, 2.3], [1.96, 0.7, -0.24, -1.52, 2.3],
    [3.0, 0.82, -0.2, -1.54, 2.3], [4.6, 1.0, -0.16, -1.56, 2.4], [6.0, 1.18, -0.16, -1.58, 2.4],
    [7.5, 1.25, -0.22, -1.58, 2.4], [8.8, 1.25, -0.3, -1.56, 2.4], [10.0, 1.12, -0.36, -1.52, 2.4],
    [10.9, 0.85, -0.46, -1.48, 2.4], [10.91, 0.02, -0.42, -1.48, 2],
  ],
  // The dorsal spine, the long hump along the back (from photos: as wide as the canopy, flat-topped, level behind
  // the cockpit, dropping away between the tail fins): [z, half width, top height]. corner under 1 squares the section.
  spine: { stations: [[1.85, 0.450, 0.1], [3, 0.393, 0.09], [5, 0.294, 0.06], [7, 0.195, 0], [8.6, 0.116, -0.14], [9.8, 0.057, -0.3], [10.5, 0.022, -0.42], [10.95, 0.010, -0.48]], steps: 70, sides: 20, corner: 0.6 },
  radomeEnd: -3.9,        // the nose forward of here is the darker radome

  // Leading-edge extension, each side: [x, y, lead z, trail z, thickness] inner then outer.
  lerx: [[0.7, -0.88, -1.3, 3.6, 0.1], [1.78, -0.9, 3.1, 3.6, 0.1]],

  // Air intake each side: [z, centre x, halfWidth, top, bottom] and how far the lip leans back at the top.
  intake: [[1.0, 0.8, 0.4, -0.95, -1.6], [1.9, 0.82, 0.41, -0.93, -1.58], [3.2, 0.88, 0.4, -0.92, -1.57],
    [4.4, 0.9, 0.36, -0.92, -1.55], [5.3, 0.88, 0.25, -0.95, -1.5],
    [6.2, 0.88, 0.15, -0.95, -1.3]], // the duct fades into the belly here
  lipLean: 0.32, lipLength: 1.4,

  // Engines and fixed pipes: centre x, centre height, and radius by z: [z, radius].
  engineX: 0.68, engineY: -0.98,
  can: [[8.4, 0.5], [9.5, 0.56], [10.5, 0.55], [11.0, 0.52]],

  // Wing, each side. Inner station is buried in the body. [x, y, lead z, trail z, thickness]
  wing: [[1.0, -0.95, 2.5, 7.7, 0.3], [5.55, -0.95, 4.9, 6.9, 0.06]],
  hinge: 0.74,                        // trailing-edge hinge, share of the chord from the front
  flap: [0.1, 0.52], aileron: [0.52, 0.94], // along the wing, root 0 to tip 1
  lef: [0.1, 0.97], lefHinge: 0.2,
  rail: { x: 5.66, length: 2.1, z: 5.5, y: -0.95 }, // the wingtip rail (no missile)

  // Stabilator, each side: [x, y, lead z, trail z, thickness]; it turns about pivot (share of the root chord).
  stab: [[1.05, -1.1, 8.0, 10.5, 0.14], [3.3, -1.26, 9.45, 10.95, 0.04]],
  pivot: 0.45,

  // Vertical fin, each side: root [x, y, z lead, z trail] and the slanted length, its tilt, and tip [lead, trail].
  fin: { root: [0.8, -0.8, 6.9, 10.6], length: 2.78, cant: 20, tip: [8.9, 10.3], thick: [0.16, 0.05] },
  rudder: [0.32, 0.97], rudderHinge: 0.68,

  // Rudder, brake, flaps: how the moving parts are drawn. Degrees.
  brake: { x: 0.34, z0: 8.2, z1: 9.8, angle: 50 },
  flapDroop: 1.6,       // flap angle per degree of the automatic droop (the real one droops a lot)
  aileronDroop: 0.7,    // aileron angle per degree of droop
  flapRoll: 0.3,        // the flaps also roll a little, in step with the ailerons

  // Landing gear doors (gear-doors.js). x is from the middle out (the other side is mirrored), z
  // front to back, hinge says which long edge the door swings on, angle is how far it opens.
  // drop is how far the shut door sits under the skin, bayDrop the painted bay above it.
  doors: {
    nose: { x: [0.012, 0.24], z: [0.8, 2.25], hinge: 'outer', angle: 90 },
    main: { x: [0.2, 0.92], z: [4.7, 6.1], hinge: 'inner', angle: 100 },
    seam: 0.012, edge: 0.025, thick: 0.008, drop: 0.03, bayDrop: 0.008,
    bayColour: 0x3a4044, inside: 0xd5d8d2,
    share: 0.25,                      // part of the gear travel spent on the doors, before the legs move
  },

  // Nozzle flaps: hinge z, back edge z, radius at the hinge, shut and wide radius at the back edge.
  nozzle: { front: 11.0, back: 11.85, hinge: 0.52, shut: 0.34, wide: 0.5, flaps: 12 },
  flame: { radius: 0.34, length: 4.5 },
  hook: { z0: 9.6, z1: 12.07, y0: -1.3, y1: -1.62 },
};
