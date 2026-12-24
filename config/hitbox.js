// The shape of a jet for hitting another jet: little balls laid along it, so a touch has to be
// fuselage to fuselage, wing to wing and so on. [forward, right, down, radius] in metres from the
// centre of gravity. Estimates for an F-16 (15 m long, 10 m across the wings).
export const HITBOX = {
  reach: 22, // beyond this distance between centres nothing can touch (skips the detail)
  balls: [
    // nose, cockpit, body, engine
    [7.0, 0, 0.1, 0.5], [5.5, 0, 0.1, 0.8], [4.0, 0, 0, 1.1], [2.0, 0, 0, 1.3], [0, 0, 0, 1.4],
    [-2.0, 0, 0.1, 1.3], [-4.0, 0, 0.2, 1.2], [-6.0, 0, 0.2, 1.1], [-7.5, 0, 0.2, 1.0],
    // wings, root to tip
    [-1.5, 1.8, 0.3, 0.6], [-2.0, 3.0, 0.3, 0.6], [-2.5, 4.0, 0.3, 0.6], [-3.0, 4.8, 0.3, 0.6],
    [-1.5, -1.8, 0.3, 0.6], [-2.0, -3.0, 0.3, 0.6], [-2.5, -4.0, 0.3, 0.6], [-3.0, -4.8, 0.3, 0.6],
    // tailplanes and fin
    [-6.5, 1.8, 0.3, 0.5], [-6.8, 3.0, 0.3, 0.5], [-6.5, -1.8, 0.3, 0.5], [-6.8, -3.0, 0.3, 0.5],
    [-6.0, 0, -1.5, 0.5], [-6.3, 0, -3.0, 0.5], [-6.6, 0, -4.5, 0.5],
  ],
};

// Your own jet's balls: the F-16's until another jet is picked (config/airframes.js). The circling
// AI jets always use HITBOX above.
export const PLAYER_HITBOX = { balls: HITBOX.balls };
