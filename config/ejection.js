// The ejection seat and parachute. Metres, seconds, m/s. Tuned for feel, not copied from a real seat.
export const EJECTION = {
  canopyDelay: 0.35,  // from pulling the handle: the canopy goes, then the rocket fires
  rocket: { seconds: 0.5, push: 130 },  // push along the jet's up, m/s² (about 13 G)
  drag: 0.003,        // air drag on the seat: deceleration per (m/s)²
  chute: {
    after: 1.7,       // seconds after the rocket lights
    opening: 0.8,     // seconds to fill
    shock: 70,        // most the air may slow you, m/s² (the opening jolt)
    slow: 5,          // descent near the ground
    fast: 25,         // descent high up, so the ride is not ten minutes long
    slowBelow: 200,   // height above ground where "slow" is reached
    fastAbove: 1000,
    wind: 3,          // m/s eastward under the chute, so you do not land back on the jet
    survive: 12,      // hitting the ground faster than this is fatal
  },
  feet: 1.35,         // the pilot's feet, below the eye
  upright: 2.5,       // seconds to roll the view level. Never snapped: it would be sickening.
  restartAfter: { landed: 8, water: 8 }, // killed: the black screen and replay (config/crash.js)
  // The handle, between the knees (cockpit coordinates; y is added to the seat's drop).
  handle: { y: -0.72, z: -0.4, reach: 0.3, pull: 0.08, doubleTap: 0.4 },
};
