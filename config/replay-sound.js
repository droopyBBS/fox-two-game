// Sound in the crash replay, heard from the camera that follows (audio/replay-sound.js, sim/replay-sound.js).
// Each sound is one the game already has, at its usual loudness times near / (near + metres away): so it
// is half as loud `near` metres off. All numbers are estimates: nobody has heard them yet.
export const REPLAY_SOUND = {
  near: {
    engine: 150, gun: 300, motor: 500,           // the running sounds
    launch: 300, release: 150, flare: 150, eject: 120, breaking: 150, impact: 400, // the single ones
  },
  speedOfSound: 340, // m/s: how late a single sound reaches a far camera
  latest: 5,         // seconds: never later than this (explosions have their own, config/booms.js)
  // The jets' engines are the cockpit's engine sound, heard from outside.
  engine: {
    loud: 0.7,       // of its usual loudness, before distance
    canopy: 0.5,     // how open the canopy it is heard through: 0 shut and dull, 1 bright and loud
    dry: 45,         // the power (0..100) an enemy jet is taken to have; above 50 is afterburner
    burner: 100,
  },
  rewind: 0.35,      // rewinding: only the engines, this much of them
  fade: 3,           // seconds over which the engines die away once the replay stands at its end
};
