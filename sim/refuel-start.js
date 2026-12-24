// The "Refuelling practice" start: you trimmed level at the tanker's speed, a little behind and
// below the contact place, with little fuel. No graphics code.
import * as sim from './flight.js';
import { trueFromCalibrated } from './atmosphere.js';
import { tip } from './boom.js';
import { attitudeOf, fromCG } from './refuel-contact.js';
import { REFUEL } from '../config/refuel.js';

export function placeRefuel(aircraft, tanker, jet) {
  const height = jet.altitude ?? REFUEL.altitude;
  const altitude = height - 13; // about what puts the socket where it starts
  const knots = jet.knots / 1.943844;
  sim.reset(aircraft, altitude, knots);
  const s = aircraft.state;
  const [n, e, d] = fromCG(attitudeOf(s), jet.socket);
  const [, up, aft] = tip({ ...REFUEL.boom.ideal, azimuth: 0 }); // the contact place from the pivot
  // The jet keeps its place; the tanker (heading north) is put ahead of it and above.
  s[sim.ALT] = height + up - REFUEL.start.below + d;
  tanker.place({
    north: s[sim.N] + n + aft + REFUEL.start.back,
    east: s[sim.E] + e,
    altitude: height,
    heading: 0,
    speed: trueFromCalibrated(knots, s[sim.ALT]),
    racetrack: REFUEL.route,
    first: REFUEL.route.practiceFirst,
  });
}
