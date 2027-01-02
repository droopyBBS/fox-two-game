// The game's missiles. All numbers are rough estimates from public figures, tune here.
// Distances in metres, angles in degrees, times in seconds.
// How they fly (sim/missile-motion.js): drag with the air's thickness and the Mach number, more drag the
// harder they turn, and gravity along the path. mass: kg at launch. width: also the body the drag acts on.
// motor: one [seconds, kg of propellant] for each stage. exhaust: m/s, how much push a kg of it gives.
// cd0: drag when not turning. vector: its motor turns it while burning. topSpeed: a ceiling it cannot pass.
import { HARM } from './harm.js';

export const MISSILES = {
  mach: [[0.8, 0.75], [1.2, 1.35], [2, 1.0], [3, 0.8], [4, 0.7]], // [Mach, times cd0]
  lift: 35,              // how much its body and fins lift per radian of angle: more, less drag in a turn
  alpha: 0.35,           // radians of angle it can fly at: sets how hard it turns when slow or high
  dead: 200,             // m/s: slower than this with the motor out, the time estimate says it will not arrive
  estimateEvery: 0.1,    // seconds between a missile's time-to-active and time-to-impact estimates
  // Heat seeker: no radar needed. It growls while searching, its tone changes when the target is inside its cone.
  aim9: {
    name: 'AIM-9', length: 3.0, width: 0.127, // metres; how many and where is in config/loadout.js
    seekerCone: 20,        // half angle round the nose in which it can see a target
    seekerRange: 12000,    // it sees no farther than this
    mass: 85, motor: [[5.2, 27]], exhaust: 2200, cd0: 1.1, vector: true,
    topSpeed: 1000,
    maxG: 35, nav: 4,      // how hard it can turn, and how sharply it leads the target
    fuze: 9, life: 40,     // blast distance; seconds until it burns out and falls
    gimbal: 45,            // once launched it can still follow a target this far off its own nose
    // Drawing only. The motor's flame (metres long, radius at its fattest) and its smoke: a puff
    // grows from smoke[0] to smoke[1] metres across; opacity 1 is solid. Reduced-smoke motor: thin.
    // Under about 1.6 times smoke.spacing the trail near the missile breaks into separate dots.
    // glow: metres across the bright spot at the nozzle close up (far off it stays GLOW.minAngle).
    plume: { flame: { length: 2.6, width: 0.17 }, smoke: [5, 13], glow: 1.0, opacity: 0.4, colour: [0.9, 0.9, 0.89] },
  },
  // Radar missile: needs a radar lock to fire, and the lock must be held until its own seeker goes
  // active; then it is fire and forget (sim/missile-datalink.js).
  aim120: {
    name: 'AIM-120', length: 3.66, width: 0.178,
    lockRange: 59264,      // the lock must be nearer than this to fire: 32 nautical miles
    active: 18520,         // its seeker goes active this near the target (or where it expects it): 10 nm
    search: 6,             // lock lost before that: it finds the jet only this far (half angle) off where it looks
    searchNear: 3000,      // this near the expected place it looks straight ahead instead
    mass: 157, motor: [[7.75, 51]], exhaust: 2350, cd0: 0.55,
    topSpeed: 1400,
    maxG: 30, nav: 4,
    fuze: 12, life: 80,
    gimbal: 60,
    plume: { flame: { length: 3.8, width: 0.24 }, smoke: [5.6, 16], glow: 1.3, opacity: 0.45, colour: [0.92, 0.92, 0.91] },
  },
  // The HARM (looks in config/harm.js): flies to a marked enemy radar on the ground (sim/harm-missile.js).
  // antiRadar: it chases those, never a jet. damage: to the unit it reaches, enough to destroy any.
  harm: {
    name: HARM.name, length: HARM.length, width: HARM.width, antiRadar: true, damage: 100,
    call: 'magnum',        // said on the radio as it leaves (config/radio.js)
    mass: 355, motor: [[4, 55], [16, 70]], exhaust: 2300, cd0: 0.55,
    topSpeed: 1000, maxG: 18, nav: 3, fuze: 12, life: 150,
    gimbal: 90,            // wider than the seeker hears (config/harm.js), so a marked radar is never out of sight at launch
    drop: 0.3, eject: 1,   // it slides off its launcher: the motor lights almost at once
    plume: { flame: { length: 3.6, width: 0.26 }, smoke: [5, 15], glow: 1.3, opacity: 0.45, colour: [0.9, 0.9, 0.89] },
  },
  // The Su-27's. drop and eject (when given) replace the shared ones below: a rail launch lights at once.
  // head and rear: how far a seeker sees a jet coming at you or flying away (radar R-27R: no such limit,
  // sim/su27-wcs.js works out its reach from the flight); minRange: not nearer.
  // Heat seeker on the wingtips and outer pylons, aimed with the helmet sight. Thrust vectoring: turns very hard.
  r73: {
    name: 'R-73', length: 2.9, width: 0.17,
    mass: 105, motor: [[5.5, 32]], exhaust: 2200, cd0: 0.85, vector: true,
    topSpeed: 1000, maxG: 45, nav: 4, fuze: 9, life: 40, gimbal: 75,
    drop: 0.05, eject: 0.5, head: 14000, rear: 7000, minRange: 300,
  },
  // Semi-active radar: the radar lock must be held until it hits.
  r27r: {
    name: 'R-27R', length: 4.08, width: 0.23, semiActive: true,
    mass: 253, motor: [[3, 45], [7, 35]], exhaust: 2350, cd0: 0.55,
    topSpeed: 1400, maxG: 27, nav: 4, fuze: 12, life: 80, gimbal: 50,
    drop: 0.4, eject: 2, head: 30000, rear: 14000, minRange: 600,
  },
  // The heat-seeking long one: locked before launch (here by the radar's lock), then on its own.
  r27et: {
    name: 'R-27ET', length: 4.5, width: 0.26,
    mass: 343, motor: [[4, 75], [8, 45]], exhaust: 2350, cd0: 0.55,
    topSpeed: 1400, maxG: 27, nav: 4, fuze: 12, life: 80, gimbal: 55,
    drop: 0.4, eject: 2, head: 25000, rear: 13000, minRange: 700,
  },
  // The enemy's shoulder-fired heat missile (sim/defences.js). Small, quick to burn out.
  igla: {
    name: 'Igla', length: 1.6, width: 0.072,
    mass: 10.8, motor: [[2, 3], [6, 1.5]], exhaust: 2200, cd0: 0.9,
    topSpeed: 700, maxG: 16, nav: 4, fuze: 5, life: 12, gimbal: 40,
    drop: 0.05, eject: 0,
    plume: { flame: { length: 1.6, width: 0.11 }, smoke: [3, 11], glow: 0.8, opacity: 0.55, colour: [0.88, 0.88, 0.86] },
  },
  // The radar launcher's (sim/sam-missile.js): command guided, so it needs the launcher's track until it
  // hits (`semiActive` here: the same rule). Less agile than an air-to-air missile.
  osa: {
    name: '9M33', length: 3.16, width: 0.21, semiActive: true,
    mass: 126, motor: [[2, 33], [15, 20]], exhaust: 2200, cd0: 0.7,
    topSpeed: 900, maxG: 16, nav: 3.5, fuze: 10, life: 35, gimbal: 80,
    drop: 0.05, eject: 0,
    plume: { flame: { length: 3.2, width: 0.22 }, smoke: [5, 16], glow: 1.3, opacity: 0.6, colour: [0.9, 0.9, 0.88] },
  },
  drop: 1.0,        // seconds a missile falls away from the rail before its motor lights
  eject: 5,         // m/s the rack kicks it downwards as it leaves
  dropPitch: 14,    // degrees its nose tips down by the time the motor lights (drawing only)
  // Cockpit shake, as a multiple of the cannon's (GUN.shake): the thump of the launch and of the motor lighting.
  shake: { launch: { seconds: 0.5, strength: 3 }, ignite: { seconds: 0.35, strength: 2 }, buzz: 0.9 },
  blast: { colour: 0xffb050, size: 30, life: 1.2 }, // the flash where a missile bursts
  // The AIM-9 and AIM-120 have their own `plume` above; the numbers here are the Russian missiles' and
  // the parts all of them share (spacing, life, most, rise, spread).
  // `most` puffs at once: 8 AIM-120s in the air at full speed need about 19,000.
  // The smoke trail: a puff every `spacing` metres of flight, growing from `size[0]` to `size[1]` metres across
  // and fading over `life` seconds, drifting up a little (`rise`, m/s) and spreading (`spread`, m/s).
  smoke: { colour: [0.92, 0.92, 0.9], size: [3.5, 18], life: 8, spacing: 3, most: 20000, rise: 0.8, spread: 1.5, opacity: 0.8 },
  // The bright light of the motor, visible from far: at least `minAngle` radians across on screen.
  glow: { size: 2.2, minAngle: 0.007, colour: [1, 0.72, 0.38] },
  flame: { length: 6, width: 0.22 }, // the motor's fire close up, metres
};
// burn: seconds the motor runs, all stages (drawing, sound and the calls ask).
for (const M of Object.values(MISSILES)) if (M?.motor) M.burn = M.motor.reduce((sum, stage) => sum + stage[0], 0);
// The AIM-120 lock call: a recorded woman's voice saying "Lock", repeated while a lock is held.
export const LOCK_CALL = { every: 5, volume: 1.2 }; // seconds between calls; loudness (my guess)
// How loud the AIM-9 seeker's growl and lock tone are, times volume.missile (config/audio.js).
export const SEEKER_SOUND = { growl: 1.0, lock: 0.6 };
