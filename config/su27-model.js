// The Su-27S (Flanker-B) as drawn: sizes and places in metres, from published figures (21.9 m long
// without the pitot boom, 14.7 m span, 5.93 m high, tailplanes 9.9 m across, wheel track 4.34 m,
// wing leading edge swept 42 degrees). The shapes themselves are estimates from pictures.
// x right, y up, z behind the pilot's eye, before the outside is lowered by COCKPIT.railDrop.
export const SU27 = {
  paint: {
    top: 0x8fa9bd, camo: [0x5b7890, 0x46637c], // light blue-grey with two darker blues
    belly: 0x9db9cc, radome: 0xd4d8d6, dielectric: 0x54685c, line: 0x4a5a66,
    inside: 0x0c0d0f, metal: 0x8a8d8f, nozzle: 0x4c443c, scorched: 0x2b2825,
    frame: 0x24282c, star: 0xb3231a, starEdge: 0xe8e8e4, red: 0xa8261c, green: 0x1f8a4c, sensor: 0x1a2433,
  },
  // [z, half width, top, bottom, squareness]: the forward fuselage, open at the top over the cockpit.
  nose: [[-5.6, 0.04, -1.0, -1.08, 2], [-5.1, 0.22, -0.84, -1.24, 2], [-4.2, 0.43, -0.64, -1.42, 2],
    [-3.2, 0.58, -0.48, -1.56, 2.2], [-2.2, 0.68, -0.38, -1.66, 2.3], [-1.3, 0.74, -0.34, -1.72, 2.4],
    [0, 0.8, -0.32, -1.76, 2.6], [1.4, 0.86, -0.3, -1.76, 2.8], [2.4, 0.9, -0.32, -1.68, 3], [4.4, 0.8, -0.6, -1.5, 3]],
  opening: { from: -1.3, to: 1.4, half: 0.47 },
  radomeBack: -3.2,
  // The flat centre section between the engines, which carries the wings.
  centre: [[1.8, 0.7, -0.6, -1.35, 3], [3.4, 1.7, -0.74, -1.3, 3.5], [6, 2.05, -0.8, -1.3, 4],
    [9, 1.95, -0.86, -1.25, 4], [10.8, 1.3, -0.92, -1.18, 3]],
  // The hump behind the canopy and the spine running back from it: [z, half, top, bottom].
  spine: [[1.35, 0.43, 0.02, -0.5], [2.3, 0.46, 0.06, -0.6], [3.6, 0.52, -0.14, -0.9], [5.5, 0.56, -0.48, -1.0],
    [7.8, 0.45, -0.68, -1.1], [10, 0.34, -0.82, -1.2], [11.2, 0.3, -0.86, -1.22]],
  stinger: [[10.6, 0.4], [12.5, 0.37], [14.5, 0.31], [15.8, 0.23], [16.3, 0.12]], // [z, radius]
  stingerY: -1.04,
  // The leading-edge root extensions: [z, outer x, y].
  lerx: [[-2.1, 0.68, -0.72], [-1.0, 0.86, -0.74], [0.2, 1.02, -0.78], [1.4, 1.22, -0.83], [2.6, 1.52, -0.9],
    [3.6, 1.85, -0.96], [4.3, 2.3, -0.99]],
  wing: {
    stations: [[1.4, -0.98, 3.0, 10.0, 0.24], [2.3, -1.0, 4.3, 10.02, 0.2], [7.25, -1.22, 8.75, 10.3, 0.05]], // [x, y, lead, trail, thick]
    slat: 0.14,          // how much of the chord the leading-edge flap takes
    hinge: 0.72,         // where the flaperon begins along the chord
    flaperon: [0.02, 0.62], // along the outer panel, root to tip
    rail: { x: 7.36, z: 9.2, length: 2.6 }, // the empty wingtip launcher
  },
  engine: {
    x: 1.27,
    // [z, y, half width, half height, squareness]: the duct and engine bay, intake to nozzle.
    sections: [[2.9, -1.68, 0.54, 0.56, 6], [4.2, -1.68, 0.6, 0.6, 5], [6.6, -1.58, 0.66, 0.64, 3.5],
      [9.4, -1.44, 0.67, 0.67, 2], [11.4, -1.38, 0.64, 0.64, 2], [12.8, -1.36, 0.6, 0.6, 2]],
    lipSlant: 0.62,      // the intake mouth leans: its bottom sits this far behind its top
    nozzle: { z: 12.8, length: 0.8, y: -1.36, front: 0.6, open: 0.56, closed: 0.38 },
  },
  boom: { x: 2.02, y: -1.1, rows: [[7.6, 0.05], [8.6, 0.28], [11.5, 0.3], [13.4, 0.2], [13.9, 0.05]] },
  fin: {
    x: 2.04,
    stations: [[-0.95, 9.0, 12.9, 0.17], [0.85, 10.55, 13.1, 0.11], [2.62, 12.05, 13.3, 0.06]], // [y, lead, trail, thick]
    rudder: [0.06, 0.74], hinge: 0.68,
    ventral: { z: [10.4, 12.4], y: -1.3, drop: 0.62 },
  },
  tail: { stations: [[2.28, -1.12, 11.1, 14.15, 0.13], [4.94, -1.12, 13.55, 14.6, 0.035]], pivot: 12.9 },
  brake: { from: 2.45, to: 4.9, half: 0.42 }, // the big panel on top of the spine
  irst: { z: -1.52, y: -0.31, radius: 0.13 },
  pitot: 0.9,            // length of the boom on the nose
  // Gear: [x, z] of each leg, the pivot height, wheel radius and width. groundY: the tyres' bottom.
  gear: {
    groundY: -3.27,
    nose: { x: 0, z: 1.7, pivotY: -1.6, wheel: 0.34, width: 0.26, fold: 1.55 },
    main: { x: 2.17, z: 7.8, pivotY: -1.32, wheel: 0.515, width: 0.34, fold: 1.5 },
  },
  // Degrees at full stick or pedal; brake: how far the speed brake lifts.
  travel: { tail: 18, tailRoll: 0.35, flaperon: 20, rudder: 25, lefStick: 12, brake: 54 },
  // Parts that must never touch the ground: [x, y, z].
  hull: {
    body: [[0, -1.42, -4.4], [0, -1.76, 0], [1.27, -2.25, 3.6], [-1.27, -2.25, 3.6], [1.27, -1.93, 13.6], [-1.27, -1.93, 13.6],
      [0, -1.15, 16.2], [0, 0.45, 0.2], [2.04, 2.62, 12.8], [-2.04, 2.62, 12.8], [2.3, -1.92, 12], [-2.3, -1.92, 12]],
    leftWing: [[-7.36, -1.35, 9.4], [-4.9, -1.2, 14.4]],
    rightWing: [[7.36, -1.35, 9.4], [4.9, -1.2, 14.4]],
  },
  cg: [0, -1.35, 7.0],   // centre of gravity (this one is given already lowered)
};
