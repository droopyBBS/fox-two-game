// Explosions heard from far off: a shot-down jet hitting, a missile bursting, a bomb going off.
// All one sound (audio/wreck-boom-sound.js), late and quieter by distance (sim/booms.js).
// The overall volume is volume.wreckBoom in config/audio.js. All numbers are estimates.
// Every explosion gets quieter with distance, ones added later too (the user's rule).
export const BOOM = {
  speedOfSound: 340, // m/s
  near: 3000,        // metres at which it is half as loud as right beside you
  quietest: 0.15,    // the share of its loudness it never drops below (reached at 17 km)
  // loud: 1 is a shot-down jet. longest: the most seconds it is ever late, so it still belongs to the sight.
  kinds: {
    wreck: { loud: 1, longest: 5 },     // a shot-down jet hitting the land or sea
    missile: { loud: 0.45, longest: 5 }, // any missile bursting, yours or the enemy's, hit or not
    bomb: { loud: 1.3, longest: 7 },
  },
  // What is heard: highs above 'muffle' Hz cut, fading over 'seconds'; 'thump' is the deep knock under it.
  land: { muffle: 900, seconds: 2.8, rumble: 3, thump: 2.5 }, // also in the air
  sea: { muffle: 700, seconds: 1.4, rumble: 3.5, thump: 0 },  // softer and duller
};
