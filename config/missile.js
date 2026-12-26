// The two air-to-air missiles. All numbers are rough estimates from public figures, tune here.
// Distances in metres, angles in degrees, times in seconds.
// Drag once the motor is out follows the air: `coast` is the loss at the height airRef (metres), more in
// thicker air low down, less higher up. air: how much of that difference this missile feels (1 all).
export const MISSILES = {
  airRef: 7620,          // 25,000 ft
  estimateEvery: 0.1,    // seconds between a missile's time-to-active and time-to-impact estimates
  // Heat seeker: no radar needed. It growls while searching, its tone changes when the target is inside its cone.
  aim9: {
    name: 'AIM-9', length: 3.0, width: 0.127, // metres; how many and where is in config/loadout.js
    seekerCone: 20,        // half angle round the nose in which it can see a target
    seekerRange: 12000,    // it sees no farther than this
    burn: 3, thrust: 200,  // seconds of motor, and m/s^2 it adds along its path
    topSpeed: 800, coast: 30, // m/s it cannot pass; m/s it loses each second when the motor is out
    air: 0.25, airRef: 4500, // short shots at dogfight height: the air changes little
    maxG: 35, nav: 4,      // how hard it can turn, and how sharply it leads the target
    fuze: 9, life: 22,     // blast distance; seconds until it burns out and falls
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
    burn: 7, thrust: 140,
    topSpeed: 1250, coast: 18,
    maxG: 30, nav: 4,
    fuze: 12, life: 55,
    gimbal: 60,
    plume: { flame: { length: 3.8, width: 0.24 }, smoke: [5.6, 16], glow: 1.3, opacity: 0.45, colour: [0.92, 0.92, 0.91] },
  },
  // The Su-27's. drop and eject (when given) replace the shared ones below: a rail launch lights at once.
  // head and rear: how far it may be launched at a jet coming at you or flying away; minRange: not nearer.
  // Heat seeker on the wingtips and outer pylons, aimed with the helmet sight. Thrust vectoring: turns very hard.
  r73: {
    name: 'R-73', length: 2.9, width: 0.17,
    burn: 3, thrust: 220, topSpeed: 850, coast: 30, maxG: 45, nav: 4, fuze: 9, life: 25, gimbal: 75, air: 0.25, airRef: 4500,
    drop: 0.05, eject: 0.5, head: 14000, rear: 7000, minRange: 300,
  },
  // Semi-active radar: the radar lock must be held until it hits.
  r27r: {
    name: 'R-27R', length: 4.08, width: 0.23, semiActive: true,
    burn: 6, thrust: 135, topSpeed: 1150, coast: 18, maxG: 27, nav: 4, fuze: 12, life: 55, gimbal: 50,
    drop: 0.4, eject: 2, head: 30000, rear: 14000, minRange: 600,
  },
  // The heat-seeking long one: locked before launch (here by the radar's lock), then on its own.
  r27et: {
    name: 'R-27ET', length: 4.5, width: 0.26,
    burn: 10, thrust: 105, topSpeed: 1150, coast: 18, maxG: 27, nav: 4, fuze: 12, life: 60, gimbal: 55, air: 0.25, airRef: 4500,
    drop: 0.4, eject: 2, head: 25000, rear: 13000, minRange: 700,
  },
  // The enemy's shoulder-fired heat missile (sim/defences.js). Small, quick to burn out.
  igla: {
    name: 'Igla', length: 1.6, width: 0.072,
    burn: 2, thrust: 270, topSpeed: 600, coast: 45, maxG: 16, nav: 4, fuze: 5, life: 15, gimbal: 40,
    drop: 0.05, eject: 0,
    plume: { flame: { length: 1.6, width: 0.11 }, smoke: [3, 11], glow: 0.8, opacity: 0.55, colour: [0.88, 0.88, 0.86] },
  },
  // The radar launcher's (sim/sam-missile.js): command guided, so it needs the launcher's track until it
  // hits (`semiActive` here: the same rule). Less agile than an air-to-air missile. airRef: low down.
  osa: {
    name: '9M33', length: 3.16, width: 0.21, semiActive: true,
    burn: 10, thrust: 72, topSpeed: 800, coast: 30, airRef: 1500, maxG: 16, nav: 3.5, fuze: 10, life: 24, gimbal: 80,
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
// The AIM-120 lock call: a recorded woman's voice saying "Lock", repeated while a lock is held.
export const LOCK_CALL = { every: 5, volume: 1.2 }; // seconds between calls; loudness (my guess)
// How loud the AIM-9 seeker's growl and lock tone are, times volume.missile (config/audio.js).
export const SEEKER_SOUND = { growl: 1.0, lock: 0.6 };
