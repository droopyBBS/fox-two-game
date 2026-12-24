// Where the Su-27S's controls, lights and instruments are, in cockpit coordinates (metres; x right,
// y up, z negative forward; the pilot's eye is at y = -0.12). `cockpit`, `switches`, `indicators`
// and `readoutStrip` are put in place by sim/airframe.js. The rest is read only by game/su27/.
// Read from photos of the real cockpit; sizes are ESTIMATES (game/su27/layout-notes.md says which
// parts are sure). Tune them here.
import { COCKPIT } from './cockpit.js';

export const PANEL = -0.715;                 // the face of the instrument panel
export const TOP = -0.529 - COCKPIT.seatDrop; // the top of both side consoles
const LEVER = TOP + 0.024;                    // where a toggle's tip is

// Round instruments on the front panel: [x, y, radius].
export const GAUGES = {
  aoaG: [-0.263, -0.385, 0.037],
  airspeed: [-0.181, -0.385, 0.037],
  adi: [-0.081, -0.386, 0.047],
  vvi: [0.019, -0.386, 0.038],
  tach: [0.111, -0.385, 0.038],
  radalt: [-0.246, -0.463, 0.036],
  altimeter: [-0.170, -0.463, 0.036],
  hsi: [-0.081, -0.484, 0.049],
  egtL: [0.074, -0.463, 0.025],
  egtR: [0.133, -0.463, 0.025],
  clock: [-0.218, -0.534, 0.025],
  air: [0.215, -0.54, 0.022],
};
// Flat instruments: middle [x, y] and size [w, h].
export const FUEL_TAPE = { at: [0.216, -0.446], size: [0.048, 0.128] };
export const MECH = { at: [-0.284, -0.532], size: [0.052, 0.044] };   // gear, flaps and speed brake picture
export const HYDRAULIC = { at: [0.074, -0.53], size: [0.092, 0.038] }; // brake, air and hydraulic tapes
export const SLATS = { at: [-0.02 + 0.043, -0.463], size: [0.026, 0.05] };
export const LAMPS = { at: [0.285, -0.415], columns: 2, pitch: [0.03, 0.0145], size: [0.028, 0.0125] };
export const SPO = { at: [0.283, -0.51], size: [0.052, 0.066] };       // radar warning (no threats yet)
export const HDD = { at: [0.252, -0.3], bezel: [0.128, 0.118], screen: [0.1, 0.082] }; // the cathode-ray display
export const HDD_RANGE = { x: 0.178, up: -0.283, down: -0.317 }; // the two radar range buttons beside it
export const STRIP = { at: [0, -0.317], size: [0.19, 0.04] };          // the lamp strip with the aeroplane
export const HUD_BOX = { at: [0, -0.271], size: [0.134, 0.046], z: -0.69 };
export const WEAPONS = { at: [-0.212, -0.298], size: [0.19, 0.09] };

const gearPlate = { x: -0.352, y: -0.53, z: PANEL + 0.012 };
const gearKnob = { ...gearPlate, z: gearPlate.z + 0.055 };
const STICK = { x: 0, y: -0.7, z: -0.34 };                 // centre stick between the knees
const THROTTLE = { x: -0.352, y: -0.65, z: -0.30 };        // left console

export const SU27_LAYOUT = {
  cockpit: {
    stick: STICK,
    throttle: THROTTLE,
    gear: { plate: gearPlate, knob: gearKnob, lean: 0, reach: 0.12 },
  },

  // The radar picture, over the display's own picture while the weapons are armed (ui/radar.js).
  radarScreen: { position: [HDD.at[0], HDD.at[1], PANEL + 0.0075], rotation: [0, 0, 0], scale: [HDD.screen[0] / 0.15, HDD.screen[1] / 0.147] },

  // The game's own text strip (frame rate, throttle), low on the right flank of the panel.
  readoutStrip: { position: [0.402, -0.57, PANEL + 0.05], rotation: [0, -0.74, 0], scale: [0.55, 0.55] },

  // knob: a turning knob. button: a push button. toggle otherwise. front: on the instrument panel.
  switches: [
    // Right console, the energy panel: batteries, generators, and the systems power row.
    { id: 'batt1', at: [0.315, LEVER, -0.19], name: 'АККУМУЛЯТОР 1 (battery 1)', use: 'Ground power from the battery' },
    { id: 'batt2', at: [0.355, LEVER, -0.19], name: 'АККУМУЛЯТОР 2 (battery 2)', use: 'Ground power from the battery' },
    { id: 'genSwL', at: [0.395, LEVER, -0.19], name: 'ГЕНЕРАТОР ЛЕВ (left generator)', use: 'On before starting' },
    { id: 'genSwR', at: [0.425, LEVER, -0.19], name: 'ГЕНЕРАТОР ПРАВ (right generator)', use: 'On before starting' },
    { id: 'sysPower', at: [0.325, LEVER, -0.085], name: 'ПИТАНИЕ (systems power) switches', use: 'Radio, displays, navigation' },
    { id: 'ops', at: [0.385, LEVER, -0.085], name: 'ОПС (defences) power switch', use: 'On after the engines' },
    { id: 'iff', at: [0.425, LEVER, -0.085], name: 'ОПОЗНАВАН (IFF) power switch', use: 'On after the engines' },
    // Right console, forward: the engine start panel.
    { id: 'startMode', at: [0.318, LEVER, -0.37], name: 'Start panel switch ПРОКРУТКА / ЗАПУСК', use: 'Set to ЗАПУСК (start)' },
    { id: 'startL', button: true, at: [0.362, TOP + 0.012, -0.385], name: 'ЗАПУСК ЛЕВ button', use: 'Starts the left engine' },
    { id: 'startR', button: true, at: [0.406, TOP + 0.012, -0.385], name: 'ЗАПУСК ПРАВ button', use: 'Starts the right engine' },
    { id: 'lampTest', button: true, at: [0.406, TOP + 0.012, -0.29], name: 'ПРОВЕРКА ЛАМП button', use: 'Lights every warning lamp' },
    { id: 'pumps', button: true, at: [0.33, TOP + 0.012, -0.29], name: 'НАСОСЫ button (fuel pumps test)', use: 'Green lamp: pumps good' },
    // Left console: the flight control system panel, and the canopy handle on the right sill.
    { id: 'demp', at: [-0.3, LEVER, -0.075], name: 'ДЕМПФ КУРС (yaw damper)', use: 'On after the engines' },
    { id: 'dempRoll', at: [-0.34, LEVER, -0.075], name: 'ДЕМПФ КРЕН (roll damper)', use: 'On after the engines' },
    { id: 'canopy', at: [0.425, -0.615, -0.44], wall: true, name: 'ФОНАРЬ (canopy) handle', use: 'Works once the start is done' },
    // Front panel: the HUD's knob and the display's knob.
    { id: 'hud', knob: true, front: true, at: [-0.038, HUD_BOX.at[1], HUD_BOX.z + 0.018], name: 'HUD ЯРК (brightness) knob', use: 'Head-up display symbols' },
    // The weapons master switch, under its striped plate on the weapons panel.
    { id: 'masterArm', front: true, at: [WEAPONS.at[0] - 0.07, WEAPONS.at[1] - 0.022, PANEL + 0.028], name: 'ГЛАВ ВКЛ (weapons master) switch', use: 'Up: weapons and radar page' },
    { id: 'mfd', knob: true, front: true, at: [HDD.at[0] + 0.012, HDD.at[1] - 0.051, PANEL + 0.03], name: 'Display ЯРК (brightness) knob', use: 'The cathode-ray display' },
  ],

  // tap: checked for the start list by touching it. touch: how near the fingertips must come.
  indicators: [
    { id: 'gauges', tap: 'gauges', touch: 0.06, at: [0.11, -0.43, PANEL + 0.012], name: 'Engine instruments', use: 'RPM and turbine gas temperature' },
    { id: 'gear', at: [gearKnob.x, gearKnob.y, gearKnob.z], name: 'ШАССИ (landing gear) handle', use: 'Down or up' },
    { id: 'throttle', at: [THROTTLE.x, THROTTLE.y + 0.04, THROTTLE.z], name: 'РУД (throttles)', use: 'Hold + trigger: OFF or IDLE' },
    { id: 'stick', at: [STICK.x, STICK.y + 0.07, STICK.z], name: 'Control stick', use: 'Pitch and roll' },
    { id: 'hdd', at: [HDD.at[0], HDD.at[1], PANEL + 0.03], name: 'ИПВ display (head-down)', use: 'Route; radar when armed' },
    // Radar range scale, on the left of the display's case (on the real jet it is not here).
    { id: 'rangeUp', tap: 'rangeUp', touch: 0.02, at: [HDD_RANGE.x, HDD_RANGE.up, PANEL + 0.034], name: 'Radar range up', use: 'Touch: look farther' },
    { id: 'rangeDown', tap: 'rangeDown', touch: 0.02, at: [HDD_RANGE.x, HDD_RANGE.down, PANEL + 0.034], name: 'Radar range down', use: 'Touch: look closer' },
    { id: 'spo', at: [...SPO.at, PANEL + 0.01], name: 'СПО-15 radar warning', use: 'No threats' },
    { id: 'weapons', at: [...WEAPONS.at, PANEL + 0.02], name: 'Weapons panel', use: 'ГЛАВ ВКЛ arms; right A picks' },
    { id: 'strip', at: [...STRIP.at, PANEL + 0.014], name: 'Warning lamp strip', use: 'Canopy, start, generators, fuel' },
  ],
};
