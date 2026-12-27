// Every number for the outside of the F/A-18C Hornet. Taken from the public three-view drawings on
// Wikimedia Commons (NASA F-18A and HARV) and photos of F/A-18Cs, scaled to the real 17.07 m length
// and fitted round the wheel places (config/f18-body.js) and the cockpit: still estimates.
// Metres. The pilot's eye is the origin: -Z is forward, +X is right, +Y is up. y here is before the
// outside is lowered by COCKPIT.railDrop.
import { F18_NOSE, F18_MAIN } from '../config/f18-body.js';

const noseZ = F18_NOSE.hinge[2], mainZ = F18_MAIN.z; // the doors follow the legs

export const F18 = {
  paint: {
    top: 0x8b949d, side: 0x9ea6ad, belly: 0xb7bdc2, radome: 0x848c93, walk: 0x3d434a,
    line: 0x596068, mark: 0x434b55, inside: 0x0b0c0e, duct: 0x3a3f44, dark: 0x23282e,
    nozzle: 0x55504a, nozzleDark: 0x2e2b28, metal: 0x767a7d, light: 0xaab389,
    red: 0xa8261c, green: 0x1f8a4c,
  },

  // The hole in the top line for the canopy (the cockpit draws the bubble): front, back, half width.
  opening: { front: -1.95, back: 1.95, half: 0.45 },

  // Fuselage cross-sections: [z, halfWidth, top, bottom, boxiness]. Boxiness 2 is an oval, 3 is squarer.
  // Two stations a centimetre apart at the ends of the opening make its crisp edges. Between z -2 and
  // 2 the tops and widths are what the canopy, sill walls and glareshield were fitted to.
  body: [
    [-5.4, 0.012, -1.17, -1.195, 2], [-5.25, 0.085, -1.085, -1.265, 2], [-5.0, 0.165, -0.985, -1.325, 2],
    [-4.6, 0.275, -0.85, -1.39, 2], [-4.0, 0.39, -0.705, -1.445, 2.05], [-3.7, 0.44, -0.645, -1.46, 2.1],
    [-3.0, 0.52, -0.53, -1.465, 2.2], [-1.96, 0.57, -0.44, -1.43, 2.3], [-1.95, 0.57, -0.44, -1.43, 2.3],
    [-1.0, 0.62, -0.28, -1.46, 2.3], [0.5, 0.66, -0.26, -1.5, 2.3], [1.94, 0.7, -0.24, -1.52, 2.3],
    [1.95, 0.7, -0.24, -1.52, 2.3], [1.96, 0.7, -0.24, -1.52, 2.3],
    [3.0, 0.73, -0.2, -1.5, 2.5], [4.6, 0.8, -0.19, -1.45, 2.6], [6.0, 0.9, -0.2, -1.42, 2.5],
    [7.5, 0.93, -0.27, -1.39, 2.5], [8.8, 0.86, -0.37, -1.36, 2.4], [9.5, 0.4, -0.45, -1.33, 2.3],
    [10.0, 0.11, -0.6, -1.25, 2], [10.35, 0.045, -0.75, -1.15, 2], [10.45, 0.008, -0.95, -0.97, 2],
  ],
  radomeEnd: -3.7,        // the nose forward of here is the radome

  // The dorsal spine, the long hump along the back: [z, half width, top height]. corner under 1
  // squares the section. It is nearly flush under the speed brake.
  spine: { stations: [[1.85, 0.45, 0.1], [3, 0.42, 0.1], [5, 0.36, 0.02], [6.5, 0.36, -0.14], [7.6, 0.38, -0.23], [8.8, 0.34, -0.33], [9.8, 0.16, -0.43], [10.45, 0.02, -0.6]], steps: 56, sides: 20, corner: 0.6 },

  // Each side's intake duct and engine bay: [z, centre x, halfWidth, top, bottom, boxiness].
  trunk: [
    [3.05, 1.06, 0.315, -0.84, -1.62, 4], [3.7, 1.05, 0.335, -0.81, -1.65, 3.6], [4.7, 1.0, 0.37, -0.78, -1.665, 3.3],
    [6.0, 0.88, 0.42, -0.69, -1.635, 2.9], [7.5, 0.7, 0.46, -0.56, -1.56, 2.6], [8.8, 0.57, 0.485, -0.49, -1.47, 2.3],
    [9.8, 0.515, 0.475, -0.485, -1.435, 2], [10.35, 0.51, 0.47, -0.49, -1.43, 2],
  ],
  intake: { lean: 0.22, leanLength: 1.0, rim: 0.82, depth: 1.7, splitter: 0.735,
    // The duct's ceiling and floor: under the wing root and extension, over the targeting pod.
    ceiling: -1.065, floor: -1.53 },

  // Leading-edge extension (and, behind z 3.4, the shelf beside the wing root):
  // [z, inner x, outer x, height of the outer edge, height at the inner side].
  lex: [
    [-1.93, 0.5, 0.57, -0.56, -0.55], [-1.2, 0.5, 0.74, -0.6, -0.5], [0, 0.5, 0.95, -0.66, -0.47],
    [1.0, 0.5, 1.07, -0.71, -0.47], [1.8, 0.5, 1.2, -0.76, -0.48], [2.7, 0.48, 1.36, -0.84, -0.5],
    [3.4, 0.45, 1.43, -0.91, -0.52], [3.7, 0.45, 1.16, -0.93, -0.52], [4.8, 0.5, 1.14, -0.93, -0.52],
    [6.0, 0.55, 1.14, -0.94, -0.63], [7.3, 0.55, 1.12, -0.95, -0.78], [8.0, 0.55, 0.92, -0.92, -0.85],
  ],
  fence: { x: 0.93, z0: 1.15, z1: 2.55, height: 0.27, cant: 8 }, // the vertical plate on each extension

  // Engines: centre x and height (the nozzles sit side by side).
  engineX: 0.51, engineY: -0.96,

  // Wing, each side. [x, y, lead z, trail z, thickness]. The root is buried in the shelf.
  wing: [[1.05, -0.93, 3.21, 7.3, 0.23], [5.55, -0.96, 5.45, 7.25, 0.05]],
  hinge: 0.7,                         // trailing-edge hinge, share of the chord from the front
  flap: [0.03, 0.62], aileron: [0.62, 0.92], // along the wing, root 0 to tip 1
  lef: [0.09, 0.995], lefHinge: 0.23,
  rail: { x: 5.66, length: 2.7, z: 5.85, y: -0.96 }, // the wingtip rail (no missile)

  // Stabilator, each side, root to tip: [x, y, lead z, trail z, thickness]; it turns about pivot
  // (share of the root chord).
  stab: [[0.95, -1.06, 8.4, 10.55, 0.12], [3.02, -1.12, 10.48, 11.62, 0.045], [3.29, -1.13, 10.9, 11.4, 0.025]],
  pivot: 0.55,

  // Vertical fin, each side: root [x, y, z lead, z trail], the slanted length, its tilt, tip [lead, trail].
  fin: { root: [0.9, -0.74, 5.85, 8.98], length: 2.75, cant: 19, tip: [8.45, 9.58], thick: [0.17, 0.05] },
  rudder: [0.16, 0.66], rudderHinge: 0.7,

  // Rudder, brake, flaps: how the moving parts are drawn. Degrees.
  brake: { x: 0.33, z0: 7.55, z1: 9.15, angle: 50 },
  flapDroop: 1.6,       // flap angle per degree of the automatic droop (the real one droops a lot)
  aileronDroop: 0.7,    // aileron angle per degree of droop
  flapRoll: 0.3,        // the flaps also roll a little, in step with the ailerons

  // Landing gear doors (gear-doors.js). x is from the middle out (the other side is mirrored), z
  // front to back, hinge says which long edge the door swings on, angle is how far it opens.
  // drop is how far the shut door sits under the skin, bayDrop the painted bay above it.
  doors: {
    nose: { x: [0.012, 0.24], z: [noseZ - 1.5, noseZ + 0.3], hinge: 'outer', angle: 90 },
    main: { x: [0.45, 0.93], z: [mainZ - 0.3, mainZ + 1.2], hinge: 'inner', angle: 95 },
    outer: { x: [0.98, 1.2], z: [mainZ + 0.4, mainZ + 0.95], hinge: 'outer', angle: 92 },
    seam: 0.012, edge: 0.025, thick: 0.008, drop: 0.022, bayDrop: 0.007,
    bayColour: 0xaeb2ab, inside: 0xd5d8d2,
    share: 0.25,                      // part of the gear travel spent on the doors, before the legs move
  },

  // Nozzle flaps: hinge z, back edge z, radius at the hinge, shut and wide radius at the back edge.
  nozzle: { front: 10.35, back: 11.12, hinge: 0.46, shut: 0.33, wide: 0.455, flaps: 14 },
  flame: { radius: 0.34, length: 4.5 },
  hook: { z0: 8.7, z1: 11.25, y0: -1.39, y1: -1.56 },
};
