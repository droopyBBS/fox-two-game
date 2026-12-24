// A wing striking the ground snaps off and the jet tumbles, then explodes. Estimates, tuned for feel.
export const WING_LOSS = {
  share: 0.45,         // part of the jet's lift each wing gives
  arm: 3,              // metres from the middle that the lift of a wing acts
  yaw: 0.2,            // sideways drag of the remaining wing, as a share of the lift it carries
  aileron: 0.1,        // what is left of the roll control with a wing gone
  explodeAfter: 7,     // seconds from the wing coming off to the jet blowing up, if nothing is hit first
};
