// What happens after a crash: flames over the view, black, then a replay that follows your jet,
// which holds at its end until you press Done. Seconds, metres and degrees. Tuned for feel.
export const CRASH = {
  fire: 0.4,       // the view goes red almost at once, then black
  black: 2,        // seconds of black screen
  fadeIn: 0.5,     // seconds to fade from black into the replay
  // The right stick swings the replay's camera around and raises or lowers it (sim/replay-orbit.js).
  orbit: {
    speed: 60,      // degrees a second with the stick hard over
    ease: 0.3,      // seconds to reach that, and to stop
    deadZone: 0.2,  // stick travel that does nothing
    up: 30,         // degrees it can be raised from its usual place
    down: 20,       // and lowered (it still stays above the ground)
  },
  replay: {
    seconds: 20,     // how much flight is replayed (less if the flight was shorter)
    tail: 60,        // after a fatal ejection, the longest the empty jet is followed down, seconds
    distance: 42,    // the camera is this far behind the jet
    height: 9,       // and this far above it
    side: 18,        // and swung round this much, so the jet is not seen from dead astern (+ is its left)
    maxTurn: 25,     // the view never turns faster than this, degrees a second
    ease: 1,         // seconds either side over which a turn starts and stops gently
    look: 1.5,       // seconds either side that decide which way the jet was going
    minSpeed: 30,    // m/s over the ground below which the nose decides instead
    smooth: 0.3,     // seconds either side over which the camera's ride is smoothed
    minAbove: 5,     // the camera stays this far above the ground at least
    liftSpread: 1.5, // seconds either side over which it rises early and sinks late near ground
    rate: 20,        // points a second along the camera's path
    pullBack: { distance: 120, seconds: 3 }, // at the impact the camera draws back to this far
  },
  // The other things the replay's camera can follow. Each camera is as `replay` above, but for these.
  views: {
    fadeOut: 0.15,     // seconds to black when the view is changed: the camera moves only in the black
    fadeIn: 0.25,      // and back again
    enemyRange: 20000, // outside a 1v1 fight, an enemy that never hit you is offered only this near at the end
    afterHit: 3,       // seconds the missile view stays where it hit, if the replay goes on; then your jet
    enemy: {},
    // The enemy base's gun or launcher that got you, watched from behind it as it turns.
    ground: { distance: 24, height: 7, side: 25, pullBack: { distance: 45, seconds: 3 } },
    groundLabel: { aaa: 'AA gun', manpad: 'Shooter', sam: 'Launcher' },
    // You, after an ejection that killed you (the empty jet is followed as your jet was).
    // closeIn: seconds over which it closes from the jet's distance once the handle is pulled.
    pilot: {
      distance: 13, height: 2, side: 35, smooth: 0.15, minAbove: 2, closeIn: 1.5,
      pullBack: { distance: 10, seconds: 3 }, // near enough at the end to make you out lying there
    },
    missile: {
      distance: 18, height: 4, side: 20, look: 0.3, maxTurn: 40, ease: 0.5, smooth: 0.1,
      pullBack: { distance: 60, seconds: 3 },
    },
  },
  // A missile bursting, in the replay only (world/replay-missiles.js): soft puffs of fire that last as
  // long as the live flash (config/missile.js blast.life). Metres.
  burst: {
    flash: 10, flashTime: 0.25,          // the first white-hot glow, across
    puffs: 9, puff: 5, spread: 3.5,      // how many puffs, how big they grow, how far they are thrown
    opacity: 0.7,
  },
  // Smoke and flashes drawn in the replay from the recording (seconds between puffs, seconds they last).
  trails: {
    damage: { every: 0.05, life: 6 },  // a damaged jet's smoke
    wreck: { smokeEvery: 0.08, fireEvery: 0.03, columnEvery: 0.3 },
    hit: { seconds: 0.5, size: 16 },   // the flash on your jet each time you are hit
    most: 3000,                        // puffs at once, the jets' and wrecks'
    missilePuffs: 12000,               // and the missiles'
  },
  // Cannon fire, chaff, flares and bombs in the replay: how many are kept, and how many puffs drawn.
  shots: {
    tracers: 1600, strikes: 256, decoys: 320, // kept from the recording (yours and the enemy's)
    drawnTracers: 500,                        // tracers drawn at once
    decoySmoke: 1600, puffEvery: 0.05,        // flare smoke puffs at once, and seconds between them
    blastSmoke: 2400,                         // bomb and ground-fire smoke puffs at once
    wreckSmoke: 900,                          // and for the circling jets shot down
  },
  // The explosion where you hit (world/crash-explosion.js). Metres and seconds.
  explosion: {
    flash: 45, glow: 30, fireballs: 34, ballTime: 2.4, chunks: 32,
    airborne: 25,                                  // higher than this over the land: no ground fire
    cloud: { puffs: 26, life: 30, opacity: 0.6 },  // the black cloud left in the air instead
    trail: { every: 0.07, emit: 2.5, life: 2.5 },                             // smoke behind the thrown pieces
    flames: { every: 0.08, life: 0.9, size: 6 },                              // the fire left burning
    column: { every: 0.3, life: 14, rise: 9, drift: 2, from: 6, to: 28, opacity: 0.75 }, // its black smoke
  },
  // Pause, rewind and slow motion (sim/replay-playback.js).
  playback: {
    rewind: 2,    // times normal speed, backwards
    slow: 0.25,   // times normal speed
    ease: 0.25,   // seconds to change speed by one times normal
    tail: 3,      // rewinding from the end: a longer wait there is run back quickly down to this
    collapse: 3,  // and how quickly
    flicker: 30,  // changes a second of flames and flashes, at normal speed
    keys: { pause: 'Space', rewind: 'ArrowLeft', slow: 'ArrowDown' }, // desktop
  },
  // The floating buttons, in front of you and below the jet: what to watch and Skip on top,
  // Rewind, Pause and Slow under them, and the readout under those.
  buttons: { y: -0.42, z: -0.8, width: 0.16, height: 0.065, gap: 0.02, status: { width: 0.5, height: 0.065 } },
};
