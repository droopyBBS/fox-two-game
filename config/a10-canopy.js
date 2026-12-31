// Every number for the A-10C's windscreen, canopy, mirrors and glass. Shapes are read from photos
// and ESTIMATED. Metres, in the outside's coordinates: -z forward, y up BEFORE the outside is
// lowered by COCKPIT.railDrop (the pilot's eye is at about y = 0.01 here).
export const A10_CANOPY = {
  sill: -0.34,
  paint: 0x888f97, rivet: 0x596068, black: 0x17191b, amber: 0xd39a1e, yellow: 0xe8c020,

  // The windscreen: front (nose end) of the flat centre pane, the top of its arch, and where the arch
  // meets the sill. The arch leans forward as it rises.
  screen: {
    front: { y: -0.36, z: -1.46 },
    arch: { half: 0.47, top: 0.42, apex: -0.74, base: -0.47 },
    centre: { front: 0.188, back: 0.166, shoulder: 0.74, end: 0.92 }, // half widths; where the round top starts and ends (0 front, 1 arch)
    strip: 0.056,                 // width of the two riveted strips beside the centre pane
    archWidth: 0.058, archThick: 0.026,
    sillWidth: 0.04, sillThick: 0.02,
    seal: 0.0045,                 // thickness of the amber seal line
    fullness: 0.5,                // how quickly the side sills widen behind the point (lower: fuller)
    sillRise: 0.025,              // how much the side sills hump up, to cover the glareshield's corners
  },

  // The bubble, front to back: [z of its top, z at the sill, half width, top]. The first is its front arch.
  bubble: [
    [-0.678, -0.408, 0.474, 0.424],
    [-0.2, -0.2, 0.478, 0.495],
    [0.35, 0.35, 0.474, 0.49],
    [0.85, 0.85, 0.458, 0.39],
    [1.27, 1.27, 0.432, 0.215],
  ],
  // The metal fairing behind the glass: [z, half width, top].
  fairing: [[1.25, 0.437, 0.222], [1.57, 0.41, 0.11], [1.96, 0.17, 0.015]],
  frontArch: { width: 0.05, thick: 0.022 },
  rail: { height: 0.052, thick: 0.02 }, // the canopy's lower frame down each side
  hinge: { y: 0, z: 1.85 },
  openAngle: 0.35, // radians (about 20 degrees)

  // The fixed skirt that closes the gap between the sill and the fuselage, each side: how far out
  // its ledge and its foot are, and the height of the ledge.
  skirt: { ledge: 0.546, foot: 0.578, top: -0.352, back: 1.55 },

  // Two rear-view mirrors inside the canopy's front arch: angle from its top (degrees), size.
  mirrors: { angle: 40, inset: 0.04, aft: 0.022, width: 0.088, height: 0.038, sky: 0xaec6dc, ground: 0x3d4238 },

  // Glass. `out` is seen from outside, `in` from the seat. alpha: how much it hides. rim: extra at a
  // slant. glint: the sun. Outside only (the inside is drawn cheaply): shine, sky reflected, and
  // rainbow, the iridescent sheen.
  windscreen: {
    out: { tint: 0xc48c0c, alpha: 0.56, rim: 0.25, shine: 0.55, glint: 0.9, rainbow: 0.05 },
    in: { tint: 0xffb54a, alpha: 0.055, rim: 0.05, glint: 0.06 },
  },
  bubbleGlass: {
    out: { tint: 0xc4d6e0, alpha: 0.11, rim: 0.3, shine: 0.75, glint: 1, rainbow: 0.22 },
    in: { tint: 0xc4d6e0, alpha: 0.012, rim: 0.05, glint: 0.08 },
  },
};
