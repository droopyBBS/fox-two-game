// Mid-air refuelling in the game: the logic (sim/refuel.js) with the tanker drawn and the knock of
// the boom felt and heard, and the tanker's breakaway signal.
import { createRefuel } from './sim/refuel.js';
import { createTankerView } from './world/tanker-view.js';
import { shake } from './ui/vibration.js';
import { airRefuel } from './sim/refuel-state.js';
import { refuelCue } from './audio/refuel-sound.js';
import { TANKER_LIGHTS as L } from './config/tanker-lights.js';

export function createTankerFlight(world) {
  const refuel = createRefuel();
  const view = createTankerView(world);
  let breakaways = 0; // counted so far
  let signal = 0;     // seconds left of the breakaway lights
  return {
    ...refuel,
    reset(start) {
      refuel.reset(start);
      breakaways = signal = 0;
      refuelCue.connected = false;
      refuelCue.restarts++; // nothing that changed here is to be heard
    },
    step(dt, aircraft, controls) {
      const out = refuel.step(dt, aircraft, controls);
      // The latch is a longer knock than the rest.
      if (out.note) shake(out.note === 'CONTACT' ? 0.25 : 0.12, 0.6);
      refuelCue.connected = refuel.connected();
      signal = Math.max(0, signal - dt);
      if (airRefuel.breakaways > breakaways) signal = L.breakaway.seconds;
      breakaways = airRefuel.breakaways;
      return out;
    },
    // t: of the way between physics steps. lag: seconds ago, in a crash replay.
    pose(t, lag = 0) {
      const seen = refuel.picture(t, lag);
      const close = airRefuel.open() && (airRefuel.info?.range ?? Infinity) < L.quietRange;
      view.show(seen?.at ?? null, seen?.boom, seen?.director, { close, breakaway: signal > 0 });
    },
  };
}
