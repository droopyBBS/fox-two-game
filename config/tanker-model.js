// The KC-135R tanker's outside model. Metres. The origin is the boom pivot under the rear fuselage,
// forward is -Z (aft +Z), right +X, up +Y. Sizes are read off public photos and published figures
// (41.5 m long, 39.9 m span, four CFM56); the places of small details are estimates.
export const TANKER_MODEL = {
  // Fuselage stations from the nose to the tail cone: [z, half width, top, bottom].
  fuselage: [
    [-33.0, 0.03, 1.72, 1.66], [-32.6, 0.5, 2.25, 1.05], [-31.7, 0.98, 2.72, 0.42], [-30.3, 1.4, 3.2, -0.12],
    [-28.6, 1.7, 3.6, -0.5], [-26.5, 1.83, 3.76, -0.7], [-23.0, 1.83, 3.76, -0.76], [-10.0, 1.83, 3.76, -0.76],
    [-4.5, 1.83, 3.76, -0.73], [-2.0, 1.74, 3.76, -0.45], [0.0, 1.55, 3.75, 0.06], [2.0, 1.25, 3.7, 0.65],
    [4.0, 0.92, 3.55, 1.25], [6.0, 0.58, 3.3, 1.8], [7.6, 0.3, 3.02, 2.28], [8.5, 0.08, 2.75, 2.58],
  ],
  // Main wing, one side: the leading edge and chord where it leaves the fuselage and at the tip.
  wing: { root: { x: 1.3, y: 0.0, z: -22.0, chord: 9.6, thick: 1.0 }, kink: { x: 8.2, y: 0.82, z: -16.6, chord: 5.4, thick: 0.55 },
    tip: { x: 19.94, y: 2.26, z: -7.6, chord: 2.7, thick: 0.24 } },
  tailplane: { root: { x: 0.45, y: 2.3, z: 1.4, chord: 4.6, thick: 0.4 }, tip: { x: 6.2, y: 3.0, z: 6.0, chord: 1.9, thick: 0.14 } },
  fin: { root: { y: 3.3, z: -2.2, chord: 8.6, thick: 0.5 }, tip: { y: 12.0, z: 4.6, chord: 2.8, thick: 0.18 } },
  finProbe: { y: 12.12, from: 1.8, to: 9.2 },          // the long aerial on the fin tip
  engines: [{ x: 8.1, y: -1.45, z: -20.4 }, { x: 13.9, y: -0.55, z: -15.6 }], // inlet lip, each side
  engine: { radius: 1.1, length: 4.7 },

  boom: {
    retracted: 8.5,      // pivot to nozzle tip, pushed in
    maxExtend: 6.1,
    start: { elevation: 30, azimuth: 0, extend: 3.7 }, // how it sits until the game moves it
    // The fixed tube: [distance from the pivot, radius].
    tube: [[0.05, 0.2], [0.3, 0.38], [0.8, 0.33], [1.7, 0.23], [3.0, 0.2], [6.3, 0.2], [7.0, 0.23], [7.55, 0.33], [7.95, 0.36], [8.1, 0.31]],
    innerRadius: 0.12,
    vane: { at: 7.45, length: 3.1, chord: 0.72, angle: 42 }, // the two V "ruddevators"
    // Colour bands on the sliding tube, by distance from the nozzle tip: green at the tube mouth is
    // the good distance (12 ft is 3.7 m out, so the mouth is 4.1 m from the tip).
    bands: [[0.55, 0x8a8f96], [2.2, 0xc8372c], [3.2, 0xe3c23a], [4.9, 0x35a24a], [5.9, 0xe3c23a], [7.2, 0xc8372c]],
  },

  // Director lights: two rows under the belly, ahead of the wing. Left row is up/down, right is
  // forward/aft. Front letters D and F, back letters U and A.
  director: {
    // Two flat strips, x out each side, y: their face. Set wide apart so the boom, which runs up the
    // middle of your view, does not cover them (the A-10 looks straight along it); any higher and the
    // F-16's HUD frame covers them. side: [x, y] where the outer side of each strip's fairing meets
    // the fuselage.
    front: -28.4, back: -19.0, x: 1.5, y: -1.2, side: [1.66, 0.7],
    bars: 0.14,          // |correction| under this: only the two green bars
    near: 0.4,           // under this: bars and the arrow
    far: 0.72,           // under this: the arrow alone; over it: arrow, red and letter
    halo: 1.5,           // metres across the glow round a lit lamp
    green: 0x35ff70, red: 0xff2a1c, letter: 0xffd9a0,
    off: { green: 0x123520, red: 0x3a1210, letter: 0x46403a },
  },

  paint: { body: '#878e95', belly: '#8d949b', wing: '#848b92', dark: 0x2b2e33, grey: 0x858c93, metal: 0xc4c9ce, hot: 0x8a7448, black: 0x131416 },
  glow: 0.27,            // how much light from below the paint gets (1 day; less at night), so the belly is not black
};
