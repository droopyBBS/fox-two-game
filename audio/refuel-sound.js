// Refuelling sounds, all made here: the air refuel door's motor and stop, the boom's nozzle latching
// and letting go, and the fuel running while it is on. They come through the airframe, not the canopy.
import { airRefuel } from '../sim/refuel-state.js';

// What tanker-flight.js tells this file: is the boom on, and a count that goes up at every restart.
export const refuelCue = { connected: false, restarts: 0 };

const DOOR = 1.5; // seconds the door takes (cockpit/refuel-door.js)

export function createRefuelSound(context, destination, noise, level, cue = refuelCue, jet = airRefuel) {
  function filtered(source, type, frequency, q, out) {
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    source.connect(filter).connect(out);
  }
  function volume() {
    const gain = context.createGain();
    gain.gain.value = 0;
    gain.connect(destination);
    return gain;
  }

  // The door's little motor.
  const motor = volume();
  const whine = context.createOscillator();
  whine.type = 'sawtooth';
  whine.frequency.value = 260;
  whine.start();
  filtered(whine, 'lowpass', 1100, 0.7, motor);

  // Fuel rushing down the pipe behind you, with a slow gurgle in it.
  const flow = volume();
  filtered(noise(), 'bandpass', 520, 1.4, flow);
  filtered(noise(), 'lowpass', 180, 0.7, flow);
  const gurgle = context.createOscillator();
  gurgle.frequency.value = 2.3;
  const depth = context.createGain();
  depth.gain.value = 0;
  gurgle.connect(depth).connect(flow.gain);
  gurgle.start();

  // A knock: a falling thud and a short burst of noise. size: against the others; pitch: Hz.
  function knock(at, size, pitch) {
    const thud = context.createOscillator();
    thud.frequency.setValueAtTime(pitch, at);
    thud.frequency.exponentialRampToValueAtTime(pitch / 3, at + 0.18);
    const body = context.createGain();
    body.gain.setValueAtTime(level * size * 2, at);
    body.gain.exponentialRampToValueAtTime(0.001, at + 0.22);
    thud.connect(body).connect(destination);
    thud.start(at);
    thud.stop(at + 0.25);

    const click = noise();
    const hit = context.createGain();
    hit.gain.setValueAtTime(level * size * 2.2, at);
    hit.gain.exponentialRampToValueAtTime(0.001, at + 0.06);
    filtered(click, 'bandpass', pitch * 3, 1, hit);
    hit.connect(destination);
    click.stop(at + 0.1);
  }

  let was = null;       // { open, connected, restarts } on the frame before
  let doorUntil = 0;    // while the door travels
  let doorRunning = false;

  // still: paused, crashed or ejected: nothing is heard, and nothing that changed then is played later.
  function update(still) {
    const now = context.currentTime;
    const is = { open: jet.open(), connected: cue.connected, restarts: cue.restarts };
    const fresh = still || !was || was.restarts !== is.restarts;
    if (fresh) {
      doorUntil = 0;
      doorRunning = false;
    } else {
      if (is.open !== was.open) {
        doorUntil = now + DOOR;
        doorRunning = true;
      }
      if (is.connected && !was.connected) { // the ball seats, then the latches close
        knock(now, 1, 240);
        knock(now + 0.13, 0.6, 420);
      }
      if (!is.connected && was.connected) knock(now, 0.65, 190);
    }
    was = is;
    if (doorRunning && now >= doorUntil) {
      doorRunning = false;
      knock(now, 0.3, 300); // the door meets its stop
    }
    motor.gain.setTargetAtTime(doorRunning ? level * 0.22 : 0, now, 0.05);
    const on = !still && is.connected;
    flow.gain.setTargetAtTime(on ? level * 0.17 : 0, now, on ? 0.6 : 0.15); // the flow builds up, and stops fast
    depth.gain.setTargetAtTime(on ? level * 0.04 : 0, now, on ? 0.6 : 0.05);
  }

  return { update };
}
