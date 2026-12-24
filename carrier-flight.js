// The carrier in flight: the catapult start and its shake, the carrier landing start, the arresting wires and the
// landing aid. Wired up by flight-loop.js.
import * as sim from './sim/flight.js';
import { launchSpot } from './sim/carrier.js';
import { createCatapult } from './sim/catapult.js';
import { createArrest } from './sim/arrest.js';
import { resetOnTrap } from './sim/carrier-approach.js';
import { CARRIER, CATAPULT } from './config/carrier.js';
import { shake } from './ui/vibration.js';
import { F16 } from './config/f16.js';
import { sticks } from './input/stick-switch.js';

// landingAid and launchView: the drawn meatball (world/meatball.js) and the blast deflector and shuttle
// (world/catapult-view.js), both left out in node tests.
export function createCarrierFlight(landingAid = null, launchView = null) {
  const catapult = createCatapult();
  let onCatapult = false; // this flight started on the catapult
  const S = CATAPULT.shake;

  // What the airframe is doing on the catapult, felt in the view and the stick hand.
  function feel() {
    const c = catapult.status();
    if (c.phase === 'firing') shake(0.1, c.into < S.kickFor ? S.kick : S.stroke);
    else if (c.sinceShot !== null && c.sinceShot < 0.1) shake(0.3, S.stop);
    else if (c.phase === 'check' || c.phase === 'set') shake(0.1, S.runUp);
  }
  const arrest = createArrest();
  return {
    // Parked on the shuttle, engine running, nose to the bow.
    reset(aircraft) {
      const spot = launchSpot();
      sim.resetOnRunway(aircraft, spot.north, spot.east, spot.heading);
      aircraft.state[sim.ALT] += CARRIER.deckHeight; // resetOnRunway stands it on the sea
      catapult.reset();
      arrest.reset();
      onCatapult = true;
    },
    // On the glide path to the wires, gear down.
    resetLanding(aircraft) {
      resetOnTrap(aircraft);
      arrest.reset();
      onCatapult = false;
    },
    // Any other start: only the wires and the landing aid are live.
    clear() { arrest.reset(); onCatapult = false; },
    // One physics step, after the flight model's. launching: the catapult start. Returns a caption or null.
    step(dt, aircraft, input, launching) {
      const wire = arrest.step(dt, aircraft.state, F16.hook && aircraft.surfaces.gear > 0.99, aircraft.onGround, input.throttle);
      const call = launching && catapult.step(dt, aircraft.state, input, sticks.isStopped('left'));
      if (launching) feel();
      return call || wire;
    },
    draw(aircraft, dt) {
      landingAid?.update(aircraft.state);
      launchView?.update(onCatapult ? catapult.status() : null, dt);
    },
    status: () => (onCatapult ? catapult.status() : null),
    phase: catapult.phase,
    arrest,
  };
}
