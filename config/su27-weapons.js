// The Su-27S's sights and seekers (sim/su27-wcs.js) and how its radar page and helmet sight are drawn.
// ESTIMATES from public figures; the missiles themselves are in config/missile.js. Degrees, seconds, metres.
export const SU27_WCS = {
  helmetCone: 4,       // how near the helmet ring a jet must be for the R-73's seeker to take it
  helmetAngle: 45,     // the seeker can be turned this far off the nose before launch; beyond it: a cross on the ring
  helmetDwell: 0.25,   // seconds the ring must rest on a jet before the seeker takes it
  holdAngle: 60,       // once it has one, it keeps it this far off the nose, wherever you look
  boresightCone: 4,    // with no helmet sight and no lock, the R-73's seeker sees only this far round the nose
  every: 0.1,          // seconds between launch range searches (the greatest and the turning one in turn)
  gunRange: 1200,      // the aiming cross shows with a lock nearer than this
};
export const SU27_SIGHT = {
  ring: 1.4,           // radius of the helmet ring, degrees of view
  blink: 2,            // times a second it flashes when a launch is allowed
};
export const SU27_PAGE = { speedLine: 22 }; // length of a contact's direction line on the radar page, pixels
