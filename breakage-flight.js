// What breaks off your jet in flight, for flight-loop.js: wings (lost to a hit or a scrape) and gear
// torn off by too much speed, the falling pieces, and which bang the sound is owed.
import * as sim from './sim/flight.js';
import { repairWings, wingsLost } from './sim/wing-loss.js';
import { createGearLimit } from './sim/gear-limit.js';
import { createWingDebris } from './world/wing-debris.js';

export function createBreakage(plane, world, timeline, controls) {
  const debris = createWingDebris(plane, world, timeline);
  const gearLimit = createGearLimit();
  let broke = null; // what broke last, for the sound: 'wing', 'wingDug' or 'gear'
  let wings = 0;    // wings lost so far this flight

  return {
    replay: debris, // the crash replay's part for the pieces (crash-flight.js add())
    // Every restart: the jet is whole again.
    reset(surfaces) {
      repairWings(surfaces);
      gearLimit.reset(surfaces);
      debris.reset();
      wings = 0;
    },
    // Once a frame. surfaces: your jet's. moving: the pieces fall (not behind a replay).
    update(dt, surfaces, moving) {
      if (moving !== null) debris.update(dt, moving);
      if (surfaces.gearOff) controls.state.gearDown = false; // there is nothing to lower
    },
    // One physics step, after your jet's and the enemy's. say(line): to the pilot.
    step(aircraft, say) {
      if (wingsLost(aircraft.surfaces) > wings) {
        say('WING LOST');
        broke = aircraft.surfaces.wingL === 2 || aircraft.surfaces.wingR === 2 ? 'wingDug' : 'wing';
        debris.snap(aircraft);
      }
      if (gearLimit.step(aircraft, sim.readings(aircraft), sim.STEP)) {
        say('GEAR TORN OFF');
        broke = 'gear';
        controls.state.gearDown = false;
        debris.snapGear(aircraft);
      }
      wings = wingsLost(aircraft.surfaces);
    },
    // A bang from somewhere else (an enemy's hit).
    hit: (what) => { broke = what; },
    take() { const was = broke; broke = null; return was; },
  };
}
