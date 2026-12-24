// Every cockpit switch and light that can be used or named: where it is (cockpit
// coordinates) and what it is. The drawing, the hands, the mouse and the labels all use this.
import { COCKPIT } from './cockpit.js';
import { RADAR } from './radar.js';
import { CENTRE } from '../cockpit/centre-screen.js';
import { consoleSpot } from './f16-consoles.js';

const top = -0.529 - COCKPIT.seatDrop; // surface of the left console panels
// A button on the left edge of the centre screen.
const beside = (y) => [CENTRE.position[0] - 0.09, CENTRE.position[1] + y, CENTRE.position[2] + 0.036];

export const SWITCHES = [
  // Side console switches sit where their panel does (config/f16-consoles.js).
  { id: 'flcsTest', at: consoleSpot('flcsTest'), hold: true, name: 'FLCS PWR TEST switch', use: 'Hold: tests flight control power' },
  { id: 'jfs', at: consoleSpot('jfs'), name: 'JFS switch', use: 'START 2 spins the engine up' },
  { id: 'master', at: consoleSpot('master'), name: 'MAIN PWR switch', use: 'OFF / BATT / MAIN PWR' },
  // On the FUEL panel: opens the receptacle door behind the canopy (cockpit/refuel-door.js).
  { id: 'airRefuel', at: consoleSpot('airRefuel'), name: 'AIR REFUEL switch', use: 'OPEN / CLOSE the socket door' },
  // On the left wall behind the throttle. Drawn by cockpit/canopy-lever.js.
  { id: 'canopy', at: [-0.405, -0.425 - COCKPIT.seatDrop, -0.04], wall: true, name: 'CANOPY lever', use: 'Works once the start is done' },
  // Arming, on the panel left of the left screen (drawn by cockpit/arm-switches.js).
  { id: 'laserArm', panel: true, at: [-0.298, -0.422, -0.682], name: 'LASER ARM switch', use: 'Up ARM, down OFF' },
  { id: 'masterArm', panel: true, at: [-0.298, -0.482, -0.682], name: 'MASTER ARM switch', use: 'Up ARM, middle OFF, down SIM' },
  // Display power, after the start.
  { id: 'mfd', at: consoleSpot('mfd'), name: 'MFD power switch', use: 'The three lower screens' },
  { id: 'ufc', at: consoleSpot('ufc'), name: 'UFC power switch', use: 'Up-front control display' },
  // On the left angled panel, below the gear handle: `ramp` leans its lever with the panel,
  // `panel` keeps a hand going for it from taking the gear handle (input/switch-input.js).
  { id: 'hmcs', panel: true, ramp: true, at: consoleSpot('hmcs'), name: 'Helmet display switch', use: 'Symbols and target boxes' },
  { id: 'hud', at: [0.098, -0.347, -0.678], wheel: true, name: 'HUD SYM wheel', use: 'Head-up display symbols' },
];

// Named when looked at. tap: checked for the start list by touching it.
// touch: how near the fingertips must come, if not the usual distance.
export const INDICATORS = [
  { id: 'flcsLights', at: [-0.29, top, 0.007], name: 'FLCS PWR lights', use: 'Lit while testing' },
  { id: 'jfsRun', tap: 'jfs', at: [-0.296, top, -0.309], name: 'JFS RUN light', use: 'Out: starter is off' },
  { id: 'mainGen', at: [-0.2885, top, -0.255], name: 'MAIN GEN light', use: 'Main generator on line' },
  { id: 'epu', tap: 'epu', at: [-0.2885, top, -0.232], name: 'EPU GEN and PMG lights', use: 'Touch to check they are out' },
  { id: 'sec', tap: 'sec', touch: 0.025, at: consoleSpot('sec', 0.006), name: 'SEC caution (caution panel)', use: 'Out: engine control normal' },
  { id: 'engine', tap: 'engine', at: [-0.218, -0.335, -0.69], name: 'ENGINE warning', use: 'Out: engine and generator up' },
  { id: 'gauges', tap: 'gauges', touch: 0.085, at: [0.292, -0.459, -0.71], name: 'Engine instruments', use: 'Oil, fuel flow, RPM, temp, nozzle' },
  { id: 'gear', at: [COCKPIT.gear.knob.x, COCKPIT.gear.knob.y, COCKPIT.gear.knob.z], name: 'Landing gear handle', use: 'Down or up' },
  { id: 'throttle', at: [COCKPIT.throttle.x, COCKPIT.throttle.y + 0.04, COCKPIT.throttle.z], name: 'Throttle', use: 'Hold + trigger: OFF or IDLE' },
  { id: 'stick', at: [COCKPIT.stick.x, COCKPIT.stick.y + 0.07, COCKPIT.stick.z], name: 'Side stick', use: 'Pitch and roll' },
  { id: 'leftMfd', at: [-0.19, -0.445, -0.7], name: 'Left display', use: 'Stores (weapons) page' },
  { id: 'rightMfd', at: [0.19, -0.445, -0.7], name: 'Right display', use: 'Targeting pod' },
  // The two master mode keys on the keypad (cockpit/upfront.js), and the pod page's top middle button.
  { id: 'aaKey', tap: 'aaKey', touch: 0.014, at: [0.045, -0.315, -0.667], name: 'A-A button', use: 'Touch: back to air-to-air' },
  { id: 'agKey', tap: 'agKey', touch: 0.014, at: [0.072, -0.312, -0.667], name: 'A-G button', use: 'Touch: ground sight on or off' },
  { id: 'podView', tap: 'podView', touch: 0.016, at: [0.188, -0.384, -0.688], name: 'Pod view button', use: 'Touch: WIDE, NARO, zoom' },
  { id: 'keypad', at: [0, -0.37, -0.7], name: 'Up-front control', use: 'Radios and steerpoints' },
  { id: 'rangeUp', tap: 'rangeUp', touch: 0.025, at: beside(RADAR.rangeButtons.rangeUp), name: 'Radar range up', use: 'Touch: look farther' },
  { id: 'rangeDown', tap: 'rangeDown', touch: 0.025, at: beside(RADAR.rangeButtons.rangeDown), name: 'Radar range down', use: 'Touch: look closer' },
  { id: 'centre', at: [0, -0.55, -0.66], name: 'Centre display', use: 'Radar' },
];
