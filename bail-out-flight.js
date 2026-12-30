// From the pulled handle to the next flight, for flight-loop.js: the ejection (ejection-flight.js),
// and if it kills you, handing over to the black screen and replay (crash-flight.js).
import { createEjection } from './ejection-flight.js';
import { leftJet } from './sim/replay-tail.js';

export function createBailOut(aircraft, crash) {
  let ejection = null;

  return {
    // False if the seat cannot be fired here.
    pull(controlsState) {
      ejection = createEjection(aircraft, controlsState);
      return !!ejection;
    },
    // True while you are drawn as out of the jet: until the screen has gone black, if you died.
    active: () => !!ejection,
    seat: () => ejection?.seat() ?? null,
    // Where you are and whether the empty jet has hit, or null while you are in it.
    out: () => ejection?.out() ?? null,
    // One physics step.
    step() {
      if (!ejection) return;
      ejection.step();
      if (crash.active()) return;
      crash.record(aircraft, ejection.stick); // the empty jet and you
      // The recording stops with you: the jet's own fall from here is flown for the replay.
      if (ejection.killed()) crash.begin(aircraft.event ? null : leftJet(aircraft, ejection.stick));
    },
    // Once a frame. Returns true when it is time to start again.
    advance(dt, hands) {
      if (!crash.active()) return ejection.over();
      const done = crash.advance(dt, hands);
      if (crash.covered()) ejection = null; // nothing of it is seen or heard from here on
      return done;
    },
    // t: how far from the physics step before to the last one.
    place: (jet, plane, world, t) => ejection.place(jet, plane, world, t),
    readings: () => ejection?.readings(),
    reset() { ejection = null; },
  };
}
