// The targeting pod and ground mode (every jet; config/airframes.js moves the pod). Angles in degrees, distances in metres.
// The WIDE and NARO widths are the F-16 manual's (MLU M3, FLIR); everything else is an estimate. The
// slew speeds are deliberately slower than the manual's (8.5 and 1.8 degrees a second), for a thumbstick.
import { GROUND_TARGETS } from './ground-targets.js';
import { ENEMY_BASE } from './enemy-base.js';

export const TGP = {
  // Where the pod's eye is, level with the pilot's eye (x right, y up, z back): under the right of the intake.
  eye: [0.55, -2.08, 0.3],
  // What OSB 3 steps through: the label, the zoom line under it, the width of the picture,
  // and how fast the thumbstick moves the sight (degrees a second at full tilt).
  views: [
    { label: 'WIDE', zoom: 1, fov: 5.9, slew: 3 },
    { label: 'NARO', zoom: 1, fov: 1.7, slew: 1.1 },
    { label: 'NARO', zoom: 4, fov: 0.45, slew: 0.3 },
  ],
  lockView: 2,       // the view it steps into when it locks a vehicle
  deadZone: 0.15,    // thumbstick
  slewRate: 30,      // times a second the sight's ground point is found again while slewing
  snapShare: 0.12,   // lets go this near a vehicle (share of half the picture): it locks it
  // Where the sight goes when ground mode comes on (the steerpoint: the parked column).
  steerpoint: { north: GROUND_TARGETS.north, east: GROUND_TARGETS.east },
  // ...or, when the jet is nearer to it than to that, the enemy base.
  farSteerpoint: { north: ENEMY_BASE.north, east: ENEMY_BASE.east },
  // One of those behind you and farther than this gives way to the one ahead of you.
  behindReach: 12000,
  ahead: { depression: 8, most: 15000 }, // used if the steerpoint is out of the pod's sight
  // The jet's own body hides anything higher than this above the jet's level, by direction from the
  // nose (0) round to the tail (180); right is positive. The pod hangs on the right, so left is worse.
  mask: [[-180, -25], [-135, -20], [-90, -10], [-45, -2], [0, 6], [45, 8], [90, 4], [135, -15], [180, -25]],
  maskWarning: 6,    // the crosshair flashes this near to being hidden
  laserCode: '1688',
  nameWithin: 5,     // B this near a switch names it; anywhere else it swings the pod
  // The made-up place the map starts at, for the latitude and longitude on the page (degrees).
  origin: { north: 36.4, east: 37.29 },

  // The picture itself.
  picture: 384,      // pixels square
  everyFrames: 3,    // drawn again every so many frames
  near: 100,         // nearest thing the pod camera draws
  gain: 1.05, contrast: 1.45, // black-and-white picture
  light: { hemi: 2.2, sun: 1.4 }, // the pod sees as well at night as by day
  haze: 0x9aa4ac,
  hot: 0.55,         // how strongly vehicles glow (white-hot)
};
