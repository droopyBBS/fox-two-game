// The aircraft carrier (drawn to look like the USS Gerald R. Ford, CVN-78), its catapult, its angled
// landing deck and arresting wires, used by both the drawing and the physics. Metres north and
// east of the runway start. No graphics code. All numbers are estimates from memory: tune them here.
//
// The ship lies east to west with its bow to the west (a heading of 270), parked in open sea
// well south of the beach, and does not move. Along the ship, "forward" runs from stern to bow
// and "starboard" is the right hand side facing the bow, which is north. "Deck coordinates" are
// (x forward from the middle of the deck, y to starboard), in metres.

export const CARRIER = {
  north: -8000,         // the middle of the flight deck
  east: 0,
  heading: 270,         // degrees: the bow points west. The physics only works for 90 degree steps.
  length: 333,          // flight deck, stern to bow (x runs -166.5 to +166.5)
  width: 88,            // the widest the flight deck gets, port to starboard (y runs -50 to +38)
  deckHeight: 18,       // metres above the sea
  hullHalfWidth: 34,    // the solid hull under the deck, either side of the middle
  // The tower: x and y range, and metres above the deck. The Ford has a small island, well aft of the middle.
  island: { aft: -72, fore: -38, inner: 22, outer: 36, height: 24 },
  // The edge of the flight deck, clockwise from the stern port corner. The port side from the
  // stern runs along the angled landing area (LANDING), then the deck narrows to the bow. The
  // physics ground (sim/carrier.js) and the drawing both follow it: change them together.
  outline: [
    [-166.5, -11], [76, -49.4], [100, -38], [150, -26], [166.5, -3],
    [162, 14], [130, 30], [95, 38], [-166.5, 38],
  ],
};

// The angled landing area. The strip starts at deck point (originX, originY) and runs
// "angle" degrees to port of the ship's heading, 'width' wide, for 'length' metres. Jets land heading along it.
// The three arresting wires lie across it, 'wires' metres from its start; the glide path (and the optical
// landing aid, "the meatball") aims at the wire 'aim' below.
export const LANDING = {
  angle: 9,
  originX: -150, originY: 2,
  width: 30,
  length: 230,
  wires: [45, 60, 75],
  aim: 1,               // index of the wire the glide path aims the hook at (the number 2 wire: kinder than the real number 3)
  glide: 3.5,           // degrees
  // The optical landing aid sits beside the strip, on the port side: metres along the strip, and
  // metres to port of its middle.
  lens: { along: 85, aside: 18 },
};

// The tail hook, in cockpit coordinates (right, up, back from the eye, as config/landing-gear.js)
// before the fuselage drop. It hangs down below the tail when the gear is down. Estimate.
export const HOOK = { at: [0, -1.85, 9.4], reach: 0.8 };

// The arresting gear. When the hook crosses a wire (hook down, within 'reach' metres of the deck),
// the wire drags the jet down in speed at 'decel' m/s squared (about 3 g), eased in over 'ease'
// seconds so the view never jerks. Once stopped, the wire holds the jet (a parked jet at idle would creep
// off the deck) until 'release' seconds have passed and the throttle lever is above 'letGoAt' (0 to 1).
export const ARREST = { decel: 30, ease: 0.4, release: 5, letGoAt: 0.3, bolterAfter: 4 };

// The carrier landing start (menu: Carrier landing): this far behind the aim wire, on the glide
// path, pointing along the landing strip, gear down, at this calibrated speed (metres per second).
export const TRAP_START = { distance: 2800, speed: 72 };

// The catapult (electromagnetic, as on the Ford: no steam). The jet's nose wheel stands on the
// shuttle at `start` metres along the deck, on a lane `lane` metres to port of the middle. The
// launch goes: the shuttle takes tension (after `tension` seconds); the pilot pushes the throttle to
// `powerAt` or more; once the engine has run up, the pilot works the stick and rudder to their limits
// (the "wipeout" control check); then, `countdown` seconds later, the shuttle drags the jet at
// `accel` metres per second squared (about 3 g, eased in and out over `ease` seconds so the view
// never jerks) up to `endSpeed`. Throttle back before the shot and the launch is suspended.
// The shot ends on time, not on position, so its length (about endSpeed squared over twice `accel`,
// plus a little for the easing) must fit between `start` and the bow: lowering `accel` means
// moving `start` aft. tests/carrier.test.mjs checks it.
export const CATAPULT = {
  start: 10,
  lane: -9,
  tension: 1.5,         // seconds from the start until the jet is in tension
  powerAt: 0.75,        // throttle lever, 0 to 1 (0.8 is where afterburner starts)
  wipeout: true,        // false: no control check, the countdown starts once the engine has run up
  wipeoutAt: 0.6,       // how far (0 to 1) stick and rudder must go each way in the check
  countdown: 2,         // seconds from a good check to the shot
  turnAfter: 4,         // seconds after the shot for the "gear up, clearing turn" reminder
  accel: 32,
  ease: 0.4,
  endSpeed: 82,         // 160 knots
  hintEvery: 3,         // seconds between repeats of what to do next
  // Cockpit shake, as a multiple of the cannon's (GUN.shake): engine run up on the shuttle, the
  // kick as it lets go (`kickFor` seconds), the run down the track, and the thump at the end.
  shake: { runUp: 0.25, kick: 3, kickFor: 0.3, stroke: 1.2, stop: 2.5 },
};

// The jet blast deflector behind the catapult (looks only, no crash box: it lies inside the angled
// landing strip, so it is only up for a catapult start). Hinged along its forward edge at `hinge`
// metres along the deck; raised to `angle` degrees over `seconds`, and lowered `lowerAfter` seconds
// after the shot.
export const DEFLECTOR = { hinge: -4.5, length: 4.8, width: 10, angle: 50, seconds: 2.5, lowerAfter: 4 };

// The solid parts, as boxes: [south, north, west, east, bottom, top] (see config/airfield.js).
// Hull below the deck, and the island. The deck itself is the ground (sim/carrier.js).
export const CARRIER_BOXES = (() => {
  const { north, east, length, deckHeight, hullHalfWidth, island } = CARRIER;
  const under = deckHeight - 1; // a metre of margin below the deck, so wheels and the belly never touch it
  return [
    [north - hullHalfWidth, north + hullHalfWidth, east - length / 2, east + length / 2, 0, under],
    // Bow to the west: forward (x) is minus east, starboard (y) is north.
    [north + island.inner, north + island.outer, east - island.fore, east - island.aft, under, deckHeight + island.height],
  ];
})();
