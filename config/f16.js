// F-16 numbers and tuning values. Metres and seconds.
// Cockpit layout is in cockpit.js beside this file.
export const F16 = {
  length: 15.0,
  span: 9.96,
  startAltitude: 3048,   // 10,000 ft
  lowAltitude: 152,      // 500 ft, temporary test height for step 2
  quickStartAltitude: 500, // the menu's Quick start, about 1,640 ft
  // The menu's Landing challenge: metres short of the runway, height, calibrated speed (about
  // 165 knots), and the speed to slow to on the ground for the landing to count. Metres, m/s.
  challenge: { distance: 3000, height: 170, speed: 85, slowedTo: 25 },
  startSpeed: 180,       // calibrated airspeed, about 350 knots
  groundClearance: 2,    // the jet crashes this close to the ground

  // Flight model (Stevens & Lewis F-16, converted to SI)
  mass: 9295,
  engines: 1,            // how many engines the start list and thrust share treat
  fuelPerEngine: 1,      // fuel burn of each lit engine, against the F-16 figures
  startList: 'f16',      // which cold start list (sim/engine-start.js)
  thrustScale: 1,        // engine thrust against the F-16 table; other jets (config/airframes.js) change it
  liftScale: 1,          // lift against the F-16 table (the A-10's thick straight wing has more)
  extraDrag: 0,          // drag coefficient added at any speed
  polar: null,           // a jet's own lift and drag curves instead of the F-16 tables (config/su27-flight.js)
  engineTable: null,     // a jet's own thrust table in kN instead of the F-16's
  hook: true,            // false: no tail hook, so the carrier's wires never catch it
  bombs: true,           // false: the "Bombing run" switches to the F-16
  waveDrag: { from: 0.9, over: 0.2, size: 0.025 }, // drag rise: starts at Mach `from`, full `over` later
  thrustLapse: 0,        // share of thrust lost per Mach number (high-bypass engines lose a lot)
  afterburner: true,     // false: the whole throttle travel is idle to military
  radar: true,           // false: no radar picture, no lock, no AIM-120
  armSwitches: true,     // MASTER ARM and LASER ARM must be on to shoot and to guide (sim/arming.js)
  hud: true,             // false: the shared (F-16) HUD symbols stay dark
  carrier: true,         // false: the carrier starts switch back to the F-16
  legStiffness: 1, // the wheel springs and dampers of config/landing-gear.js, times this
  lessons: true,         // false: the beginner lessons switch to the F-16
  weapons: null,         // the weapon selector's order, if not the usual one (weapon-flight.js)
  wcs: null,             // 'su27': its own weapon sights and seekers (sim/su27-wcs.js)
  masterSteps: null,     // what a touch steps MASTER ARM through, if not as in config/arming.js
  wingArea: 27.87,
  span_aero: 9.144,
  chord: 3.45,
  cg: 0.35,
  inertia: { ix: 12875, iy: 75674, iz: 85552, ixz: 1331 },
  engineMomentum: 216.9,

  // Flight computer tuning
  fcs: {
    maxG: 8.6,             // set a little under 9 to allow for overshoot
    minG: -3,
    maxAlpha: 25,
    minAlpha: -8,
    alphaGain: 0.7,           // G given up per degree near the limit
    alphaDamping: 0.8,
    alphaLead: 0.6,           // seconds of look-ahead
    stickLag: 0.2,            // smooths sudden stick movements
    gGain: 2,  
    integralGain: 2,
    pitchDamping: 1.3,
    maxRollRate: 270,         // degrees per second
    rollGain: 0.15,
    rollLead: 3,              // aileron applied straight from the stick
    yawDamping: 0.5,
    slipGain: 0.8,
    referencePressure: 15000, // air pressure at which the gains are tuned, Pa
    // Gear down: take-off and landing
    gearDownRate: 8,          // degrees per second of pitch at full stick
    gearDownTrim: 1.5,
    gearDownAlpha: 15,        // degrees: the nose is eased down above this
    gearDownGroundAlpha: 13,  // degrees: on the wheels the stick cannot pull past this (tail strike)
    gearDownPressure: 6000,   // above this air pressure the stick is softened, Pa
  },
  mapHalfSize: 1000000,    // about an hour and a half of flying in any direction
  // Runway along the north axis, from `south` to `north` metres. The jet parks at north 0.
  runway: { south: -150, north: 2850, halfWidth: 23 },
  speedBrake: { drag: 0.045, seconds: 2 }, // drag figure is an estimate
  gear: { drag: 0.035, seconds: 4 },        // both estimates
  controls: {
    handAngleForFull: 25,    // degrees of wrist tilt for full stick
    breakout: 1.5,           // degrees of tilt ignored, so hand tremor does nothing
    linearShare: 0.4,        // lower gives finer control near the centre
    afterburnerAt: 0.8,
    notch: 0.12,             // extra hand travel to pass into afterburner
    startThrottle: 0.6,
    rudderDeadZone: 0.15,
  },
};
