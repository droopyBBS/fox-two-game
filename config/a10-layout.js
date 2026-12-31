// Where the A-10C's controls, lights and instruments are, in cockpit coordinates (metres; x right,
// y up, z negative forward; the pilot's eye is at y = -0.12). `cockpit`, `switches`, `indicators`
// and `readoutStrip` are put in place by sim/airframe.js, like config/f18-layout.js. The rest is
// read only by game/a10/. All positions are read from photos and ESTIMATED: tune them here.
// The start list is still the F-16's (TODO item 52), so each switch keeps the F-16's word on it
// (MAIN PWR, JFS, SEC...) but sits where the A-10 has the thing that does that job.
import { COCKPIT } from './cockpit.js';

export const PANEL = -0.715;                 // the face of the instrument panel
export const TOP = -0.529 - COCKPIT.seatDrop; // the top of both side consoles
const LEVER = TOP + 0.022;                    // where a toggle's tip is
const OUT = PANEL + 0.022;                    // a knob or switch head on the panel

// Front panel: displays [x, y] and size; round instruments [x, y, radius].
export const MFCD = { left: [-0.25, -0.4], right: [0.25, -0.4], bezel: 0.158, screen: 0.122 };
export const GAUGES = {
  rwr: [-0.127, -0.352, 0.031],
  airspeed: [-0.127, -0.427, 0.036],
  standby: [-0.167, -0.508, 0.023],
  aoa: [-0.113, -0.566, 0.023],
  adi: [0, -0.409, 0.047],
  hsi: [0, -0.517, 0.047],
  climb: [0.126, -0.36, 0.037],
  altimeter: [0.126, -0.444, 0.037],
  hydLeft: [0.305, -0.497, 0.013],
  hydRight: [0.339, -0.497, 0.013],
  fuel: [0.322, -0.553, 0.031],
};
// The engine instrument block: four columns, three rows, left to right and top to bottom.
export const ENGINE = {
  columns: [0.095, 0.142, 0.194, 0.241], rows: [-0.516, -0.564, -0.612], radius: 0.021,
  names: [['ittL', 'ittR', 'fanL', 'fanR'], ['coreL', 'coreR', 'flowL', 'flowR'], ['oilL', 'oilR', 'apuRpm', 'apuEgt']],
};
// The clock [x, y, radius] and the UHF repeater's window [x, y, half size], beside the standby attitude.
export const CLOCK = [-0.167, -0.566, 0.023];
export const UHF = [-0.113, -0.508, 0.028];
// The pedestal between the knees: where its top edge is [y, z], its slope back toward the pilot
// (radians from upright), how long its face is and how wide.
export const PEDESTAL = { top: [-0.627, PANEL + 0.012], tilt: 0.6, length: 0.21, width: 0.13 };
// At the HUD's top corners: the G meter and standby compass boxes and the three angle-of-attack lamps.
export const ON_SPEED = [6.5, 10.5]; // degrees of angle of attack that light the middle lamp
export const BOW = {
  gMeter: [-0.17, -0.052, -0.705], compass: [0.17, -0.052, -0.705], indexer: [-0.17, -0.115, -0.705],
  box: [0.062, 0.062, 0.04], dial: 0.026, // the boxes' width, height, depth, and the face's radius
};
// The HUD's truss, one side (mirrored): the feet of its front and aft struts, where they meet at the
// top, and where the boxes' brackets reach the windscreen arch.
export const HUD_TRUSS = { front: [0.152, -0.3, -0.8], aft: [0.114, -0.29, -0.708], top: [0.14, -0.055, -0.712], arch: [0.252, 0.185, -0.71] };
// The three refuelling lights, in their hood under the standby compass.
export const REFUEL_LIGHTS = [0.172, -0.115, -0.7];
export const UFC = { x: 0, y: -0.2695, z: -0.7, width: 0.236, height: 0.047, knobX: 0.106 };

const gearPlate = { x: -0.31, y: -0.575, z: PANEL + 0.006 };
const gearKnob = { ...gearPlate, z: gearPlate.z + 0.055 };
const STICK = { x: 0, y: -0.7, z: -0.34 };                 // centre stick between the knees
const THROTTLE = { x: -0.318, y: -0.65, z: -0.32 };        // left console, forward, inboard column

// A push button round an MFCD: the display's centre, then i (-2..2) along its top, bottom or left side.
const EDGE = 0.07, PITCH = 0.022;
const osb = ([x, y], side, i) => [
  side === 'left' ? x - EDGE : x + i * PITCH,
  side === 'top' ? y + EDGE : side === 'bottom' ? y - EDGE : y + i * PITCH,
  PANEL + 0.019,
];
const button = (id, name, use, side, i) => ({ id, tap: id, touch: 0.011, at: osb(MFCD.right, side, i), name, use });

export const A10_LAYOUT = {
  cockpit: {
    stick: STICK,
    throttle: THROTTLE,
    // reach: smaller than the F-16's, so a squeeze at the HUD knob beside it does not move the gear.
    gear: { plate: gearPlate, knob: gearKnob, lean: 0, reach: 0.12 },
  },

  // The live text strip (frame rate, throttle) at the bottom of the right display.
  readoutStrip: {
    position: [MFCD.right[0] - 0.037, MFCD.right[1] - 0.03, PANEL + 0.014], // lower left: clear of the ring and the button labels
    rotation: [0, 0, 0],
    scale: [0.38, 0.38],
  },

  // knob: drawn as a turning knob. dial: one standing on a console. wheel: the HUD brightness. wall: the canopy switch.
  switches: [
    // Left console: the emergency flight control panel (outboard), and the throttle panel's APU switch.
    { id: 'flcsTest', at: [-0.415, LEVER, -0.215], hold: true, name: 'FLCS PWR TEST switch', use: 'Hold: tests flight control power' },
    { id: 'jfs', at: [-0.232, LEVER, -0.31], name: 'APU START switch (JFS)', use: 'START 2 spins the engines up' },
    // Right console: the electrical power panel, and the helmet display panel.
    { id: 'master', at: [0.4, LEVER, -0.33], name: 'BATTERY switch (MAIN PWR)', use: 'OFF / BATT / MAIN PWR' },
    { id: 'hmcs', at: [0.4, LEVER, -0.212], name: 'Helmet display (HMCS) switch', use: 'Symbols and target boxes' },
    // Right side, forward, up on the sill.
    { id: 'canopy', at: [0.43, -0.655, -0.49], wall: true, name: 'CANOPY switch', use: 'Works once the start is done' },
    // Left console, fuel system panel: the receiver (slipway door) lever. Back is OPEN, forward CLOSE.
    { id: 'airRefuel', at: [-0.225, LEVER, -0.542], lever: true, name: 'RCVR door lever (fuel panel)', use: 'OPEN (back) / CLOSE the slipway' },
    // The same panel: RCVR LT, a touch steps it OFF, DIM, BRT (a10/slipway-lights.js). dial: a knob on a console.
    { id: 'rcvrLt', at: [-0.235, TOP + 0.014, -0.618], dial: true, name: 'RCVR LT knob (fuel panel)', use: 'OFF / DIM / BRT: slipway and spine lights' },
    // Front panel and up-front controller.
    { id: 'mfd', at: [0.172, -0.486, OUT + 0.006], knob: true, name: 'MFCD power knob (DAY / NT / OFF)', use: 'Both colour displays' },
    { id: 'ufc', at: [UFC.knobX, UFC.y, UFC.z + 0.022], knob: true, name: 'UFC brightness knob', use: 'Up-front controller' },
    { id: 'hud', at: [-0.2, -0.603, OUT], wheel: true, name: 'HUD power (IFFCC) knob', use: 'Head-up display symbols' },
  ],

  // tap: checked for the start list by touching it. touch: how near the fingertips must come.
  indicators: [
    { id: 'flcsLights', at: [-0.434, TOP, -0.28], name: 'FLCS PWR lights', use: 'Lit while testing' },
    { id: 'jfsRun', tap: 'jfs', touch: 0.03, at: [-0.232, TOP, -0.252], name: 'JFS RUN light (APU)', use: 'Out: starter is off' },
    { id: 'mainGen', at: [0.4, TOP, -0.385], name: 'MAIN GEN light', use: 'Main generator on line' },
    { id: 'epu', tap: 'epu', touch: 0.035, at: [0.463, TOP, -0.33], name: 'EPU GEN and PMG lights (APU GEN)', use: 'Touch to check they are out' },
    { id: 'sec', tap: 'sec', touch: 0.028, at: [0.328, TOP, -0.3949], name: 'SEC caution (caution panel)', use: 'Out: engine control normal' },
    { id: 'engine', tap: 'engine', touch: 0.028, at: [0.328, TOP, -0.4584], name: 'ENGINE warning (caution panel)', use: 'Out: engine and generator up' },
    { id: 'gauges', tap: 'gauges', touch: 0.075, at: [0.168, -0.558, PANEL + 0.012], name: 'Engine instruments', use: 'ITT, fan, core, fuel flow, oil' },
    { id: 'gear', at: [gearKnob.x, gearKnob.y, gearKnob.z], name: 'Landing gear handle', use: 'Down or up' },
    { id: 'throttle', at: [THROTTLE.x, THROTTLE.y + 0.04, THROTTLE.z], name: 'Throttles', use: 'Hold + trigger: OFF or IDLE' },
    { id: 'stick', at: [STICK.x, STICK.y + 0.07, STICK.z], name: 'Control stick', use: 'Pitch and roll' },
    { id: 'rwr', at: [GAUGES.rwr[0], GAUGES.rwr[1], PANEL + 0.01], name: 'Radar warning receiver (RWR)', use: 'Radars seeing you. Circled: locked. Flashing: missile' },
    { id: 'leftMfd', at: [...MFCD.left, PANEL + 0.014], name: 'Left display (MFCD)', use: 'Stores page' },
    { id: 'rightMfd', at: [...MFCD.right, PANEL + 0.014], name: 'Right display (MFCD)', use: 'Map or targeting pod' },
    button('a10Tad', 'TAD button (OSB 15)', 'Touch: the map page', 'bottom', -2),
    button('a10Tgp', 'TGP button (OSB 14)', 'Touch: the targeting pod page', 'bottom', -1),
    button('a10Ag', 'A-G button (OSB 2)', 'Pod page: pod on, looking at the ground', 'top', -1),
    button('a10Stby', 'STBY button (OSB 3)', 'Pod page: pod to standby', 'top', 0),
    button('a10Aa', 'A-A button (OSB 4)', 'Pod page: back to air-to-air', 'top', 1),
    button('a10Fov', 'WIDE / NARO button (OSB 20)', 'Pod page: change the zoom', 'left', 2),
    { id: 'keypad', at: [UFC.x, UFC.y, UFC.z + 0.012], name: 'Up-front controller (UFC)', use: 'Keypad under the HUD' },
  ],
};
