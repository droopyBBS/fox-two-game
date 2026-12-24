// The automatic flaps. The real F-16 has no flap lever: the flight computer sets the leading-edge
// flaps (LEF) from angle of attack and Mach, and droops the flaperons (the trailing-edge flaps)
// with the gear down at low speed. Every number here is an estimate, not real data.
export const FLAPS = {
  lef: {
    from: 5,       // degrees of angle of attack where they start to drop
    perDegree: 1.25, // degrees of flap per degree of angle of attack
    max: 25,       // most they drop, degrees
    machFrom: 0.8, // fade out between these Mach numbers (supersonic: stowed)
    machTo: 1.1,
    gear: 15,      // dropped at least this far with the gear down at low speed
    rate: 25,      // degrees per second
  },
  tef: {
    gearDown: 20,  // flaperon droop with the gear down at low speed, degrees
    rate: 10,
  },
  fullBelow: 240,  // knots: gear-down flaps are fully out below this...
  stowedAbove: 300, // ...and fully back above this
  // Extra lift and drag coefficients per degree of flap (estimates).
  liftPerLef: 0.004,
  liftPerTef: 0.009,
  dragPerLef: 0.0003,
  dragPerTef: 0.0007,
};
