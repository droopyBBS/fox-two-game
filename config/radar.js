// The fire control radar on the centre screen. Angles in degrees, distances in metres.
export const RADAR = {
  azimuth: 60,       // scans this far left and right of the nose: a 120 degree scope
  elevation: 60,     // and sees this far above and below the horizon
  range: 37040,      // top of the scope to start with: 20 nautical miles
  ranges: [18520, 37040, 74080, 148160], // 10, 20, 40 and 80 nautical miles
  // The two range buttons, left of the centre screen: metres down from its top edge.
  rangeButtons: { rangeUp: -0.049, rangeDown: -0.073 },
  sweepSpeed: 60,    // degrees per second
  memory: 4.5,       // seconds a contact stays without being seen again
  cursorSpeed: 1,     // half scope widths a second with the thumbstick pushed right over
  cursorDeadZone: 0.2, // share of thumbstick travel that does nothing
  cursorSnap: 0.18,   // how near a mark it snaps on, in half scope widths
  // Track-while-scan (F-16 only): the button above the range buttons. A narrower scan that follows the
  // bugged jet (or the cursor), and a less firm track: the bugged one is dropped if it turns harder
  // than maxG between two paints, or after `coast` seconds in the notch (RWS: NOTCH.coast in bvr.js).
  modeButton: -0.025, // metres down from the screen's top edge, like rangeButtons
  tws: { azimuth: 25, sweepSpeed: 25, maxG: 4, coast: 1 },
};
