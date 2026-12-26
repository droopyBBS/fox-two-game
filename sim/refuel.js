// Mid-air refuelling: the tanker and its boom beside your jet, the fuel passed across, your
// disconnect button, and what bumping into it does. No graphics code (tanker-flight.js draws it).
import * as sim from './flight.js';
import { REFUEL } from '../config/refuel.js';
import { FUEL } from './fuel.js';
import { airframe } from './airframe.js';
import { createTanker } from './tanker.js';
import { createBoom } from './boom.js';
import { socketAt, touches, boomGap } from './refuel-contact.js';
import { createBoomHold } from './boom-hold.js';
import { placeRefuel } from './refuel-start.js';
import { airRefuel } from './refuel-state.js';
import { createApproach } from './refuel-info.js';
import { trueFromCalibrated } from './atmosphere.js';
import { FIGHT } from '../config/fight.js';

export function createRefuel() {
  const tanker = createTanker();
  const boom = createBoom();
  const approach = createApproach();
  const hold = createBoomHold();
  let jet = null;       // REFUEL.jets entry while the tanker is out
  let socket = null;    // on the step before
  let held = false;     // the disconnect button, on the step before
  let swallow = false;  // that press was the boom's: it must not also change the weapon

  return {
    canFly: (start) => start !== 'refuel' || !!REFUEL.jets[airframe()],
    // Every restart, before the jet is placed: door shut, and the tanker (on any flight but a fight,
    // for a jet that has a REFUEL.jets entry) on its racetrack.
    reset(start) {
      jet = (!FIGHT.starts[start] && REFUEL.jets[airframe()]) || null;
      const practice = start === 'refuel' && !!jet;
      boom.reset();
      approach.reset();
      airRefuel.reset(practice ? REFUEL.fuel : null, FUEL.capacity);
      airRefuel.practice = practice;
      if (jet && !practice) {
        const { north, east, heading } = REFUEL.route;
        const altitude = jet.altitude ?? REFUEL.altitude;
        const speed = trueFromCalibrated(jet.knots / 1.943844, altitude);
        tanker.place({ north, east, heading: (heading * Math.PI) / 180, altitude, speed, racetrack: REFUEL.route });
      }
      socket = null;
      swallow = false;
    },
    place(aircraft) { placeRefuel(aircraft, tanker, jet); },
    // One physics step, after yours. button: right A (or Q) is down. gone: you have ejected or
    // crashed, so the tanker just flies on. Returns { note, crash }.
    step(dt, aircraft, { button = false, gone = false } = {}) {
      const out = { note: null, crash: false };
      const press = button && !held;
      held = button;
      if (!button) swallow = false;
      if (!jet) return out;
      tanker.step(dt);
      if (gone) { // the boom goes back to waiting
        boom.step(dt, { socket: [0, -100, 100], speed: 0, open: false, full: false, press: false, bumped: false });
        airRefuel.lights = boom.lights(false);
        if (airRefuel.info) airRefuel.info.connected = false;
        return out;
      }
      const at = socketAt(aircraft, jet, tanker);
      const speed = socket ? Math.hypot(at[0] - socket[0], at[1] - socket[1], at[2] - socket[2]) / dt : 0;
      const was = socket ?? at;
      socket = at;
      const touch = touches(aircraft, jet, tanker, boom.tip());
      if (press && boom.connected()) swallow = true;
      const near = approach.step(dt, at);
      const result = boom.step(dt, {
        socket: at, speed, open: airRefuel.open(), full: airRefuel.level >= REFUEL.full,
        press: press || airRefuel.takeLetGo(), bumped: touch.boom, gap: boomGap(aircraft, jet, tanker), hold: airRefuel.hold, cycle: !!jet.cycleDoor,
      });
      if (result.note === 'BREAKAWAY') airRefuel.breakaways++;
      out.note = result.note;
      out.crash = result.crash || touch.hull;
      if (boom.connected()) {
        airRefuel.give(REFUEL.rate * dt);
        hold.step(aircraft, at, was, tanker.state, dt);
      } else hold.release();
      airRefuel.lights = boom.lights(airRefuel.open());
      airRefuel.info = { ...near, connected: boom.connected(), level: airRefuel.level, tanker: tanker.state, knots: jet.knots };
      return out;
    },
    // Your controls as the weapons see them: while the boom is on, right A is the disconnect button,
    // and the press that let go does not change the weapon either.
    weaponInput: (input) => (boom.connected() || swallow ? { ...input, cycle: false } : input),
    connected: () => boom.connected(),
    // Your controls as the flight model gets them: next to nothing while the boom is on.
    limit: (input) => hold.limit(input, boom.connected()),
    // For drawing: null while there is no tanker.
    picture: (t, lag = 0) => (jet ? { at: tanker.pose(t, lag), boom: boom.pose(t), director: boom.director() } : null),
  };
}
