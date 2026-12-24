// A shot-down jet: how it falls, and its fire and smoke. All numbers are estimates.
export const WRECK = {
  terminal: 130,     // m/s it settles at, falling
  lift: 0.7,         // the lift left just after the hit, in g ...
  liftFor: 6,        // ... fading away over this many seconds
  curl: 5,           // degrees a second its path swings round as it spirals down
  roll: 130,         // degrees a second it rolls
  rampUp: 3,         // seconds for the roll and spiral to build
  side: 1,           // the model is this many times its real size (raise it if too hard to see far off)
  charred: 0x3a3430, // the burnt jet's paint is darkened by this colour

  fire: { size: 20, spacing: 5, life: 0.7, glow: 34, minAngle: 0.009 }, // flames: m, m between, s; the glow keeps at least this size on screen (radians)
  ignite: { puffs: 26, size: 16, speed: 28, life: 1.1 },                  // the burst as it is hit
  trail: { spacing: 8, life: 14, size: [20, 85], opacity: 0.75, rise: 2 },  // the smoke it leaves behind
  impact: { puffs: 55, size: 45, speed: 65, life: 2.6, flash: 220 },      // the explosion on the land
  ground: { burn: 60, flame: 14, every: 0.12, smokeEvery: 0.3, smokeLife: 18, smokeSize: [12, 75], smokeRise: 14, opacity: 0.75 }, // the fire left burning
  splash: { puffs: 80, size: 15, speed: 50, spread: 0.45, life: 4.5, opacity: 0.5 },   // hitting the sea
  most: { smoke: 1400, fire: 500 }, // puffs at once, for all wrecks together
  // The distant boom when it hits (loudness: volume.wreckBoom in config/audio.js).
  boom: {
    speedOfSound: 340, // m/s
    longest: 5,        // seconds: the most it is ever late, so it still belongs to the sight
    near: 3000,        // metres at which it is half as loud as right beside you
    quietest: 0.4,     // the loudness it never drops below (1: right beside you)
    // What is heard: highs above 'muffle' Hz cut, fading over 'seconds'; 'thump' is the deep knock under it.
    land: { muffle: 900, seconds: 2.8, rumble: 3, thump: 2.5 },
    sea: { muffle: 700, seconds: 1.4, rumble: 3.5, thump: 0 }, // softer and duller
  },
};
