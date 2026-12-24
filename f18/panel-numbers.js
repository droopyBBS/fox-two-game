// Numbers for the F/A-18C main instrument panel and the two angled lower panels. ALL OF THEM ARE
// ESTIMATES read from public descriptions (see f18/layout-notes.md); nothing was measured on a real
// jet. Positions of the touch points and live screens come from config/f18-layout.js, so the
// drawing always matches them. Metres, cockpit coordinates (eye = origin, forward -Z).
import { F18_LAYOUT } from '../config/f18-layout.js';
import { COCKPIT } from '../config/cockpit.js';
import { HORNET } from './cockpit-numbers.js';

export const FACE = -0.715;               // the flat main panel
export const SCREEN = F18_LAYOUT.screens; // display and engine-line placement
export const OSB = SCREEN.ddu.osbPitch;   // spacing of a display's push buttons

// Paint. Real Hornet panels are dark charcoal with black display bezels and light legends.
export const COLOR = {
  ...HORNET,
  panel: 0x1d1f22, bezel: 0x141517, button: 0xa9adb0, key: 0x2e3134, knob: 0x8b9094, mark: 0xf4f4ee,
  tub: 0x767d83, // the grey cockpit structure behind the black panels
  metalLight: 0xb4b9bf, redLens: 0x7a1a14, amberLens: 0x7a5a14, greenLens: 0x1a5a28, guard: 0xb8861c,
  hazard: 0xd8b21a,
};

// The face plate: full width, with a lower centre part that reaches down between the angled panels.
export const PLATE = { half: 0.322, top: -0.28, bottom: -0.602, midHalf: 0.092, midBottom: -0.79, depth: 0.03 };

// Boxes of the smaller groups: [x0, x1, y0, y1].
export const BOX = {
  leftColumn: [-0.318, -0.25, -0.476, -0.30],   // fire light, master caution, master arm
  rightColumn: [0.25, 0.318, -0.476, -0.30],    // fire lights, IR cool, spin switch
  jettison: [-0.316, -0.248, -0.6, -0.492],     // gear and flap lights, jettison stations
  hudPanel: [-0.087, 0.087, -0.516, -0.448],    // under the UFC
  standby: [0.091, 0.247, -0.601, -0.495],      // under the right DDI
  lower: [-0.083, 0.083, -0.785, -0.692],       // under the MPCD
};

// A DDU (and the MPCD, which has the same buttons): bezel is 0.0075 taller below the screen, so its
// centre sits a little lower. Buttons sit in the border: `edge` from the screen centre.
export const DDU = {
  active: SCREEN.ddu.active, bezel: SCREEN.ddu.bezel, drop: -0.0018, depth: 0.014,
  edge: 0.0685, button: 0.009, knobY: -0.0795, knobDX: 0.066, knobR: 0.0058,
};
export const MPCD_BEZEL = SCREEN.mpcd.bezel;

// IFEI: the engine window on the left, a column of buttons, fuel and time windows on the right.
export const IFEI = { ...SCREEN.ifei, depth: 0.012, engineX: -0.036, buttonX: 0.011, fuel: [0.048, 0.018, 0.052, 0.044], time: [0.048, -0.029, 0.052, 0.03] };

// Knobs that turn: lit when a hand is near, pointer angle (radians) for off and on.
export const KNOB = { off: -0.85, on: 0.85, reach: 0x2f8f3a, radius: 0.0075, height: 0.016 };

// The three gear lights (box jettison), live: offsets from the box centre.
export const GEAR_LIGHTS = { nose: [0, 0.042], left: [-0.0165, 0.025], right: [0.0165, 0.025], size: [0.0155, 0.012] };

// The angled lower panels, local (along x, up the slope) from each panel's centre. Real order is a
// low-confidence guess (notes). The gear handle itself is created by cockpit/gear-lever.js at
// the plate: keep the spot (0.055, 0.06) clear.
export const RAMP = {
  width: 0.24, ...COCKPIT.ramp,
  gearSpot: [0.055, 0.06],
  genGrid: { centre: [0.034, -0.05], cell: [0.026, 0.016] },
};
