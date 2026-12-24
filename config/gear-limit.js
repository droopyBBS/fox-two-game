// The speed above which the landing gear is torn off if it is down. The real F-16's limit is
// 300 knots or Mach 0.65, whichever is lower (general knowledge, to be checked).
export const GEAR_LIMIT = {
  knots: 300,      // calibrated airspeed
  mach: 0.65,
  warnShare: 0.92, // "GEAR SPEED" shows from this share of either limit
  grace: 1,        // seconds over the limit before the gear goes
};
