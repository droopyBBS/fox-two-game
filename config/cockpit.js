// Cockpit layout and how the stick and throttle are drawn and grabbed. Metres.
// Positions are estimates, not taken from drawings.
// How far parts sit below their first position. Raise a number to move them further down.
// EYE_DROP lowers the player's eye. Everything near the body (and the HUD) goes down with it,
// so to the player the front panel and canopy edges look higher.
const EYE_DROP = 0.12;
const RAIL_DROP = 0.13;                 // canopy rails
const SEAT_DROP = 0.08 + EYE_DROP;      // consoles, stick and throttle
const PILOT_DROP = 0.13 + EYE_DROP;     // pilot (body and arms)
const SEAT_RAISE = 0.10;                // lifts the seat alone: pilot, eye and everything else stay put

// The angled panel between each console and the main panel: its lower and upper ends.
const RAMP = { x: 0.29, low: { y: -0.535 - SEAT_DROP, z: -0.5 }, high: { y: -0.6, z: -0.7 } };
const LEAN = Math.atan2(RAMP.low.z - RAMP.high.z, RAMP.high.y - RAMP.low.y); // from upright

// A point on the left angled panel (right, up, out from its centre) in cockpit coordinates.
const onRamp = (x, y, out) => ({
  x: -RAMP.x + x,
  y: (RAMP.low.y + RAMP.high.y) / 2 + y * Math.cos(LEAN) + out * Math.sin(LEAN),
  z: (RAMP.low.z + RAMP.high.z) / 2 - y * Math.sin(LEAN) + out * Math.cos(LEAN),
});

export const COCKPIT = {
  ramp: RAMP,
  gear: {
    plate: onRamp(0.061, 0.052, 0),
    knob: onRamp(0.061, 0.052, 0.05), // where the hand reaches for it
    pivot: [0, -0.004, 0.006],
    lean: LEAN,
    reach: 0.17,                       // generous: it is a long way forward
  },
  seatDrop: SEAT_DROP,
  pilotDrop: PILOT_DROP,
  seatRaise: SEAT_RAISE,
  chairDrop: PILOT_DROP - SEAT_RAISE,     // how far the seat itself sits below the eye
  railDrop: RAIL_DROP,
  eyeDrop: EYE_DROP,
  seatLeanDeg: 30,
  stick: { x: 0.27, y: -0.47 - SEAT_DROP, z: -0.24 },    // close beside the seat
  throttle: { x: -0.37, y: -0.43 - SEAT_DROP, z: -0.30 }, // on the left wall
  reach: 0.13,             // how close a hand must be to grab
  stickVisualTilt: 18,     // degrees the drawn stick tilts at full input
  throttleOff: 0.03,      // how far behind idle the OFF stop is
  throttleTravel: 0.14,    // lever movement from idle to full
};
