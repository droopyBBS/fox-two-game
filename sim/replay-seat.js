// What the crash replay records of you: where your eyes were each physics step, in the jet and then
// in the ejection seat, and when the handle was pulled, the empty jet hit and you died. Read back at
// any time, in any order. No graphics code.
import * as sim from './flight.js';
import { turn } from './hitbox.js';
import { CG } from '../config/landing-gear.js';

export const PHASES = ['canopy', 'rocket', 'coast', 'chute', 'landed', 'water', 'killed'];
// A row: place, the way you were heading (north and east), the seat's turn in the drawing's axes,
// how open the chute was, seconds since the handle (negative: not pulled), seconds in the phase, phase.
const SIZE = 13, TURN = 5, CHUTE = 9, SINCE_PULL = 10, IN_PHASE = 11, PHASE = 12;

// The pilot's eye [north, east, altitude] while still in a jet in this state.
export function eyeInJet(s) {
  const [n, e, d] = turn([s[sim.Q0], s[sim.Q1], s[sim.Q2], s[sim.Q3]], [-CG[2], CG[0], -CG[1]]);
  return [s[sim.N] - n, s[sim.E] - e, s[sim.ALT] + d];
}

export function createSeatLog(timeline) {
  const track = timeline.track({ size: SIZE, quat: TURN, held: [SINCE_PULL, IN_PHASE, PHASE] });
  const row = new Float64Array(SIZE), out = new Float64Array(SIZE);
  let pulled = null, died = null, hit = null; // the recording's times
  let heading = 0;

  return {
    // After each physics step. seat: ejection-flight.js seat(), or null while you are in the jet.
    write(seat, aircraft) {
      const s = aircraft.state;
      if (seat) {
        if (pulled === null) pulled = timeline.now();
        heading = seat.heading;
        row.set([seat.north, seat.east, seat.alt, Math.cos(heading), Math.sin(heading), ...seat.turn,
          seat.chute, seat.t, seat.since, PHASES.indexOf(seat.phase)]);
        if (seat.jetDown && !hit) hit = { t: timeline.now(), burst: seat.jetDown === 'crash' };
        if (seat.phase === 'killed') died ??= timeline.now();
      } else {
        const [q0, q1, q2, q3] = [s[sim.Q0], s[sim.Q1], s[sim.Q2], s[sim.Q3]];
        const nose = Math.atan2(2 * (q1 * q2 + q0 * q3), 1 - 2 * (q2 * q2 + q3 * q3));
        row.set([...eyeInJet(s), Math.cos(nose), Math.sin(nose), 0, 0, 0, 1, 0, -1, 0, 0]);
      }
      track.write(row);
    },
    // You at time t: { north, east, altitude, heading, turn, chute, sincePull, since, phase }, or null.
    read(t) {
      if (!track.read(t, out)) return null;
      return {
        north: out[0], east: out[1], altitude: out[2], heading: Math.atan2(out[4], out[3]),
        turn: [out[TURN], out[TURN + 1], out[TURN + 2], out[TURN + 3]],
        chute: out[CHUTE], sincePull: out[SINCE_PULL], since: out[IN_PHASE], phase: PHASES[out[PHASE]],
      };
    },
    // For the replay's camera (sim/replay-camera.js): [north, east, altitude, q0, q1, q2, q3].
    pose(t) {
      if (!track.read(t, out)) return null;
      const half = Math.atan2(out[4], out[3]) / 2;
      return [out[0], out[1], out[2], Math.cos(half), 0, 0, Math.sin(half)];
    },
    pulled: () => pulled,
    // When you were killed, or null.
    died: () => died,
    // When the empty jet hit, { t, burst }: burst is false if it flew off the map. Or null.
    hit: () => hit,
    reset() { pulled = died = hit = null; heading = 0; },
  };
}
