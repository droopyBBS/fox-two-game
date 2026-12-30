// Chaff and flares in flight: the dispenser (sim/countermeasures.js), what it has thrown out, and
// how that is drawn (world/countermeasure-view.js).
import * as sim from './sim/flight.js';
import { CM } from './config/countermeasures.js';
import { createDispenser, fall } from './sim/countermeasures.js';
import { airframe } from './sim/airframe.js';
import { turn } from './sim/hitbox.js';
import { createCountermeasureView } from './world/countermeasure-view.js';
import { liveLayer } from './world/live-layer.js';

export function createCountermeasureFlight(world) {
  const dispenser = createDispenser();
  const view = createCountermeasureView(liveLayer(world));
  const flying = [];

  return {
    // One physics step. press: the button is down. Returns a line to show the pilot, or null.
    step(dt, press, s, onGround, blackedOut) {
      const q = [s[sim.Q0], s[sim.Q1], s[sim.Q2], s[sim.Q3]];
      const [vn, ve, vd] = turn(q, [s[sim.U], s[sim.V], s[sim.W]]);
      const { items, note } = dispenser.step(dt, press, { q, north: s[sim.N], east: s[sim.E], up: s[sim.ALT], vn, ve, vu: -vd }, onGround, blackedOut);
      for (const item of items) flying.push({ ...item, age: 0 });
      return note;
    },
    // Once a frame. They fall here, not in step(), so they keep falling after an ejection or a crash.
    draw(dt) {
      for (let i = flying.length - 1; i >= 0; i--) {
        const item = flying[i];
        fall(item, CM[item.type].drag, dt);
        if ((item.age += dt) >= CM[item.type].life) flying.splice(i, 1);
      }
      view.update(dt, flying);
    },
    items: () => flying, // what is in the air, for a missile to be drawn off by
    shots: dispenser.shots,
    // jet: whose load it carries (config/countermeasures.js). Left out, the jet you fly.
    reset(jet = airframe()) { dispenser.reset(jet); flying.length = 0; view.clear(); },
  };
}
