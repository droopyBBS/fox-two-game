// The enemy jets' scramble from their shelters (config/enemy-base.js says where those are). Metres,
// seconds, m/s, degrees. All numbers are guesses to tune.
export const SCRAMBLE = {
  jets: ['f16', 'a10', 'f18'], // jets you may fly to this area from the menu; others are switched to the F-16
  asleepNote: 'ENEMY BASE ASLEEP: IT LEAVES THIS JET ALONE', // said once near it in a jet not listed above
  order: [1, 0],        // which shelter's jet goes first (the southern one, so it is not in the way)
  alert: 6,             // after you come within range: seconds until the first jet starts to move
  spacing: 18,          // the second jet starts this long after the first
  // The taxi way, as the base draws it: out of the door and west along the apron to `apron` metres
  // east, north to `north`, then west onto the runway and south down it. Keep with config/enemy-base.js.
  taxi: { apron: 90, north: 61190 },
  taxiSpeed: 11,
  turnRadius: 15,       // of each corner on the way
  lineUp: { length: 15, seconds: 4 }, // stands this far down the runway, engines running up
  acceleration: 8,      // on the take-off roll, m/s each second
  braking: 8,           // when the runway is wrecked under it
  liftSpeed: 85,
  rotate: 6,            // degrees a second the nose comes up
  climbPitch: 18,
  climbSpeed: 190,
  handover: 850,        // height over the ground at which it starts to fight (the pilot's floor is 700)
  gearUp: 30,           // height at which the wheels come up
  gearSeconds: 4,
  drawRange: 25000,     // farther from you than this they are not drawn
  bombRadius: 25,       // a bomb bursting this near destroys a jet outright
  noteSeconds: 8,       // how long the "no bombs" note stays up
};
