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
  const signals = () => ({ close: airRefuel.open() && (airRefuel.info?.range ?? Infinity) < L.quietRange, breakaway: signal > 0 });
  function show(at, seen) { view.show(at, seen?.boom, seen?.director, signals()); }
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
    // t: of the way between physics steps.
    pose(t) {
      const seen = refuel.picture(t);
      show(seen?.at ?? null, seen);
    },
    // The tanker's part of the crash replay (crash-flight.js): where it was, its boom and its
    // lights, on its own track.
    replay(timeline) {
      // place and bank (5), boom (3), director lamps (there, up-down, fore-aft), close, breakaway
      const track = timeline.track({ size: 13, held: [8, 9, 10, 11, 12] });
      const row = new Float64Array(13);
      return {
        step() {
          const seen = refuel.picture(1);
          if (!seen?.at) return;
          const { at, boom, director } = seen, lit = signals();
          track.write([at.north, at.east, at.altitude, at.heading, at.bank, boom.elevation, boom.azimuth, boom.extend,
            director ? 1 : 0, director?.vertical ?? 0, director?.foreAft ?? 0, lit.close ? 1 : 0, lit.breakaway ? 1 : 0]);
        },
        // held: seconds the replay has stood at its end.
        show(time, held = 0) {
          const there = track.read(time, row);
          const [north, east, altitude, heading, bank, elevation, azimuth, extend, lamps, vertical, foreAft, close, breakaway] = row;
          view.show(there ? { north, east, altitude, heading, bank } : null, { elevation, azimuth, extend },
            lamps ? { vertical, foreAft } : null, { close: !!close, breakaway: !!breakaway }, time + held);
        },
      };
    },
  };
}
