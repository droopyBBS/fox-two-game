// Numbers for the F/A-18C cockpit. ALL OF THEM ARE ESTIMATES (not taken from drawings).
// Places the game logic relies on (stick, throttle, switches, screens) are NOT here: they come
// from config/cockpit.js, config/switches.js, config/ui.js and config/radar.js and are shared with the F-16.

// Hornet cockpit paint: darker than the F-16's grey.
export const HORNET = {
  panel: 0x2a2e32, face: 0x3a3f44, bezel: 0x5c636a, hood: 0x1f2326, grey: 0x6d747a, black: 0x0f1012,
  metal: 0x8a9096, yellow: 0xd8b21a, red: 0xa8261c, olive: 0x4a4d36,
};

// The canopy and windscreen. Sections run front to back: [z, half width, sill height, top height],
// heights before the canopy rails are lowered by COCKPIT.railDrop. z is metres behind the eye.
export const CANOPY = {
  // The fixed windscreen, up to the bow frame.
  windscreen: [
    [-1.95, 0.01, -0.44, -0.43], [-1.85, 0.2, -0.41, -0.35], [-1.6, 0.36, -0.37, -0.2],
    [-1.3, 0.44, -0.35, 0.06], [-1.0, 0.46, -0.345, 0.3],
  ],
  // The one-piece bubble that lifts. It ends in a small cap behind the seat.
  bubble: [
    [-1.0, 0.46, -0.345, 0.3], [-0.6, 0.47, -0.345, 0.4], [-0.1, 0.47, -0.345, 0.45], [0.5, 0.47, -0.35, 0.44],
    [1.1, 0.45, -0.35, 0.38], [1.55, 0.4, -0.3, 0.26], [1.85, 0.3, -0.24, 0.12], [1.95, 0.04, -0.22, -0.1],
  ],
  bowRadius: 0.022,       // the single bow frame at the front of the bubble
  railRadius: 0.011,      // the thin rail along each side
  rearRadius: 0.022,      // arch behind the seat
  hingeZ: 1.9,            // the canopy hinges up and back on a rear hinge
  hingeY: -0.2,           // height of the hinge, before the rails are lowered
  openAngle: 0.75,        // radians, fully open
  clarity: { base: 0.05, along: 0.3, glint: 0.09 }, // how see-through the glass is
};

// Glareshield (the anti-glare coaming in front of the HUD): a flat top then a slope down to the windscreen.
export const COAMING = {
  half: 0.4,              // half width
  flatFrom: -0.652, flatTo: -0.95, height: -0.28,
  // The slope stays under the windscreen glass and runs down into the deck at its foot
  // (windscreen-deck.js). Longer or higher and the glass cuts through it.
  slopeTo: -1.6, slopeDrop: 0.22,
};

// Side walls and console: kept inside the opening, which is about 0.9 m wide.
export const WALL = { x: 0.44, thick: 0.02 };

// Displays, in the section frame of the panel (metres). DDIs are smaller than the real 5 inch
// ones, because the UFC and the live centre screen leave only this much room.
export const DDU = { x: 0.19, y: -0.44, outer: 0.15, inner: 0.116 };
export const IFEI = { x: 0.292, y: -0.459, w: 0.068, h: 0.2 };

// The three rear-view mirrors on the bow frame (mirrors.js): long narrow strips bent to the bow,
// the side two low down. Shape estimated from renders of a replica Hornet bow.
export const MIRRORS = {
  on: true,               // false: cases and silver faces only, and no extra drawing each frame
  size: [0.21, 0.048],    // the glass: length along the bow, and width
  corner: 0.016,          // how rounded its ends are
  rim: 0.005,             // the black edge round it
  inset: 0.043,           // how far in from the bow's middle line each one sits
  back: 0.027,            // and how far towards you
  curve: [2.2, 5],        // how rounded the glass is, along and across: more shows wider and smaller
  picture: [768, 384],    // pixels of the rear view: smaller is faster and blurrier
  fieldOfView: 120,       // degrees across of the rear view
  // step: where round the arch (0 left sill, 24 top, 48 right sill). aim: the way it shows from
  // your seat (x right, y up, z back).
  places: [
    { step: 24, aim: [0, -0.02, 1] },
    { step: 6, aim: [-0.45, -0.22, 1] },
    { step: 42, aim: [0.45, -0.22, 1] },
  ],
};
