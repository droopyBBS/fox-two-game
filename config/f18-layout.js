// Where the F/A-18C's real controls and displays sit, in cockpit coordinates (the pilot's eye is the
// origin, forward is -Z, right is +X, up is +Y, metres). The lead merges `cockpit` over COCKPIT
// (config/cockpit.js) at runtime; `switches` and `indicators` replace SWITCHES and INDICATORS
// (config/switches.js). Every number is read from a public description or ESTIMATED: see
// f18/layout-notes.md for which, and for what each panel looks like.
import { COCKPIT } from './cockpit.js';

const top = -0.529 - COCKPIT.seatDrop;   // surface of both side consoles (as in config/switches.js)
const lever = top + 0.022;                // where a toggle's tip is
const FACE = -0.715;                      // the flat main instrument panel
const SURFACE = FACE + 0.02;              // a knob or button head, a finger's height above the face

// A point on the angled panel beside a console (the F-16's ramp, reused as the Hornet's left and
// right "vertical panel"): x along the panel, y up the slope, out away from it.
const { ramp } = COCKPIT;
const LEAN = COCKPIT.gear.lean;
const onRamp = (side, x, y, out = 0) => ({
  x: side * ramp.x + x,
  y: (ramp.low.y + ramp.high.y) / 2 + y * Math.cos(LEAN) + out * Math.sin(LEAN),
  z: (ramp.low.z + ramp.high.z) / 2 - y * Math.sin(LEAN) + out * Math.cos(LEAN),
});
const r3 = (p) => [p.x, p.y, p.z].map((v) => Math.round(v * 1e4) / 1e4);

// Main panel, left to right (centres, metres). Face is at z = FACE. See notes for the full picture.
const DDU = { active: 0.127, bezel: [0.156, 0.174], leftX: -0.168, rightX: 0.168, y: -0.40 }; // high, either side of the UFC
const MPCD = { active: 0.127, bezel: [0.17, 0.17], x: 0, y: -0.603 };
const UFC = { size: [0.174, 0.135], x: 0, y: -0.3775 };
const IFEI = { size: [0.155, 0.1], x: -0.168, y: -0.548 }; // under the left DDI
const OSB = 0.0245;                       // spacing of a DDU's push buttons
const sideX = DDU.rightX + 0.0685;          // the button column on a DDU's right edge
const gearPlate = onRamp(-1, 0.055, 0.06, 0);
const gearKnob = onRamp(-1, 0.055, 0.06, 0.05);

// A push button of the left DDI: x and y in button pitches from the screen's middle (+-EDGE: the border).
const EDGE = 0.0685;
const pb = (id, name, use, x, y) => ({ id, tap: id, touch: 0.011, at: [DDU.leftX + x, DDU.y + y, FACE + 0.022], name, use });
// The master mode buttons drawn on the left column (f18/side-columns.js).
const mode = (id, name, use, y) => ({ id, tap: id, touch: 0.011, at: [-0.294, y, FACE + 0.014], name, use });

export const F18_LAYOUT = {
  cockpit: {
    // Centre stick between the knees: x 0. y is the grip's reference as for the F-16 stick (the grip
    // centre is 0.07 above it, the pivot 0.065 below it). z is ahead of the eye.
    stick: { x: 0, y: -0.70, z: -0.34 },
    // The throttle quadrant on the left console, outboard. ONE lever drives both Hornet throttles.
    throttle: { x: -0.345, y: -0.43 - COCKPIT.seatDrop, z: -0.29 },
    // The gear handle on the lower left of the main panel, on the left angled ("vertical") panel.
    gear: {
      plate: gearPlate,
      knob: gearKnob,
      pivot: COCKPIT.gear.pivot,
      lean: COCKPIT.gear.lean,
      reach: COCKPIT.gear.reach,
    },
  },

  // The right DDU shows the radar in air-to-air. The live map picture (0.15 x 0.147 plane in ui/radar.js)
  // is squeezed to the display's 0.127 m active area, a little above its face.
  radarScreen: {
    position: [DDU.rightX, DDU.y, FACE + 0.006],
    rotation: [0, 0, 0],
    scale: [DDU.active / 0.15, DDU.active / 0.147],
  },
  // The live text strip (0.105 x 0.07 plane) is shrunk to the bottom of the MPCD, under the compass.
  readoutStrip: {
    position: [MPCD.x, MPCD.y - MPCD.active / 2 + 0.018, FACE + 0.007],
    rotation: [0, 0, 0],
    scale: [0.5, 0.5],
  },

  // Same HUD window as the F-16 (the symbols are projected through it). Do not change.
  hudGlass: { width: 0.2, height: 0.184, x: 0, y: -0.031 - COCKPIT.eyeDrop, z: -0.7 },

  switches: [
    // Left console, forward: the APU and ENGINE CRANK panel. Real order on the panel is estimated.
    { id: 'apu', at: [-0.318, lever, -0.5], name: 'APU switch', use: 'ON starts the APU; wait for its green READY light' },
    { id: 'engCrank', at: [-0.283, lever, -0.5], name: 'ENG CRANK switch', use: 'R then L cranks each engine for the start' },
    // Left console, inboard strip beside the throttle: FCS panel (rudder trim knob, FCS RESET).
    { id: 'fcsReset', at: [-0.232, lever, -0.36], name: 'FCS RESET button', use: 'Tap after the engines run' },
    // Right console, front outboard: the ELEC panel (L GEN, BATT, R GEN).
    { id: 'battery', at: [0.352, lever, -0.49], name: 'BATT switch', use: 'OFF / ON (ORIDE not used)' },
    // Right wall, forward of the seat.
    { id: 'canopy', at: [0.405, -0.6, -0.14], wall: true, name: 'CANOPY switch', use: 'Open or close the canopy' },
    // Main panel: display brightness knobs (OFF / NIGHT / DAY on the real ones; a touch toggles power here).
    { id: 'lddu', at: [DDU.leftX, DDU.y + 0.0805, SURFACE], name: 'Left DDI brightness knob', use: 'Left screen on or off' },
    { id: 'rddu', at: [DDU.rightX, DDU.y + 0.0805, SURFACE], name: 'Right DDI brightness knob', use: 'Right screen on or off' },
    { id: 'mpcd', at: [MPCD.x - 0.072, MPCD.y - 0.074, SURFACE], name: 'MPCD OFF/BRT knob', use: 'Centre screen on or off' },
    { id: 'ufc', at: [UFC.x + 0.074, UFC.y + 0.052, SURFACE], name: 'UFC brightness knob', use: 'Up-front control on or off' },
    // HUD control panel under the UFC: the SYM BRT (symbology brightness) knob.
    { id: 'hud', at: [-0.04, -0.465, FACE + 0.015], wheel: true, name: 'HUD SYM BRT knob', use: 'Head-up display symbols' },
  ],

  indicators: [
    { id: 'apuReady', tap: 'apuReady', at: [-0.318, top, -0.46], name: 'APU READY light', use: 'Green when the APU can start an engine' },
    { id: 'genLights', tap: 'gens', at: r3(onRamp(1, 0.034, -0.05, 0.004)), name: 'L GEN and R GEN lights', use: 'Touch to check they are out' },
    { id: 'engLights', tap: 'engine', touch: 0.03, at: [-0.285, -0.325, FACE + 0.02], name: 'L FIRE light', use: 'Out: engine and generator up' },
    { id: 'gauges', tap: 'gauges', touch: 0.065, at: [IFEI.x - 0.036, IFEI.y, FACE + 0.015], name: 'Engine instruments (IFEI)', use: 'RPM, temp, fuel flow, nozzle, oil' },
    { id: 'gear', at: [gearKnob.x, gearKnob.y, gearKnob.z], name: 'Landing gear handle', use: 'Down or up' },
    { id: 'throttle', at: [-0.345, -0.43 - COCKPIT.seatDrop + 0.04, -0.29], name: 'Throttles', use: 'Hold + trigger: OFF or IDLE' },
    { id: 'stick', at: [0, -0.7 + 0.07, -0.34], name: 'Control stick', use: 'Pitch and roll' },
    { id: 'leftMfd', at: [DDU.leftX, DDU.y, SURFACE], name: 'Left DDI', use: 'Stores and FLIR' },
    mode('f18Aa', 'A/A master mode button', 'Touch: air-to-air', -0.387),
    mode('f18Ag', 'A/G master mode button', 'Touch: air-to-ground, or back', -0.41),
    pb('f18Menu', 'MENU button (PB 18)', 'Touch: the page menu', 0, -EDGE),
    pb('f18Stores', 'PB 5 (STORES on the menu)', 'Touch: the stores page', -EDGE, 2 * OSB),
    pb('f18Pb6', 'PB 6 (FLIR on the menu)', 'FLIR page: change the zoom', -2 * OSB, EDGE),
    { id: 'rightMfd', at: [DDU.rightX, DDU.y, SURFACE], name: 'Right DDI', use: 'Radar' },
    { id: 'keypad', at: [UFC.x, UFC.y, SURFACE], name: 'Up-front control (UFC)', use: 'Radios and steerpoints' },
    { id: 'centre', at: [MPCD.x, MPCD.y, SURFACE], name: 'Centre display (MPCD)', use: 'Map and messages' },
    // The radar page's range arrows: the top two push buttons on the right DDU's right edge (OSB 11 and 12).
    { id: 'rangeUp', tap: 'rangeUp', touch: 0.025, at: [sideX, DDU.y + 2 * OSB, FACE + 0.03], name: 'Radar range up (OSB 11)', use: 'Touch: look farther' },
    { id: 'rangeDown', tap: 'rangeDown', touch: 0.025, at: [sideX, DDU.y + OSB, FACE + 0.03], name: 'Radar range down (OSB 12)', use: 'Touch: look closer' },
  ],

  // The real display sizes and the lines the builder lights. Plane sizes are width x height in metres.
  screens: {
    ddu: { active: DDU.active, bezel: DDU.bezel, left: { x: DDU.leftX, y: DDU.y, z: FACE }, right: { x: DDU.rightX, y: DDU.y, z: FACE }, osbPitch: OSB },
    mpcd: { active: MPCD.active, bezel: MPCD.bezel, x: MPCD.x, y: MPCD.y, z: FACE },
    ifei: { size: IFEI.size, x: IFEI.x, y: IFEI.y, z: FACE },
    ufc: { size: UFC.size, x: UFC.x, y: UFC.y, z: FACE },
    // The five engine lines on the IFEI, top to bottom (real order RPM, TEMP, FF, NOZ, OIL), in its
    // left window. Each is a wide strip, 0.072 x 0.0148.
    gauges: [
      ['RPM-%', 'RPM'], ['TEMP-C', 'TEMP'], ['FLOW-PPH', 'FF'], ['NOZ-%', 'NOZ'], ['OIL-PSI', 'OIL'],
    ].map(([key, label], i) => ({
      key, label, position: [IFEI.x - 0.036, IFEI.y + 0.031 - i * 0.0155, FACE + 0.0045], size: [0.072, 0.0148],
    })),
  },
};
