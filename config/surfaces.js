// The moving control surfaces seen from outside (cockpit/control-surfaces.js). The angles
// themselves come from the flight computer, except the tailplanes, roll flaperons and rudder, which follow the stick and pedal.
export const SURFACES = {
  // How much of the roll command the two tailplanes also add, one up and one down. An estimate:
  // the real jet's share is not known here.
  tailRoll: 0.3,
  // Where each tailplane turns, as a share of its root chord from the front (estimate).
  tailPivot: 0.5,
  // Tailplane angle at full stick, degrees (the flight computer's own limit is 25).
  tailTravel: 25,
  // Flaperon angle at full roll stick, degrees (the flight computer's own limit is 21.5).
  rollTravel: 21.5,
  // Rudder angle at full pedal, degrees (the flight computer's own limit is 30).
  rudderTravel: 30,
  // How far the speed brake panels open, degrees (estimate).
  brakeAngle: 60,
  // Leading-edge flap angle at full stick back, degrees: the flaps drop at least this share of it as
  // you hold the stick back, on top of the flight computer's own angle-of-attack setting (estimate).
  lefStickTravel: 15,
};
