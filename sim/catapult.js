// The carrier catapult: holds the jet on the shuttle, takes it through the launch sequence (tension,
// engine run-up, control check, countdown), then throws it down the deck. No graphics code.
import { CATAPULT } from '../config/carrier.js';
import { U, V, R, POW, engineThrottle } from './flight.js';
import { powerForThrottle } from './aero.js';

// The control check: each entry is one way the stick or rudder has to go.
const CHECKS = [
  ['STICK BACK', 'pitch', 1], ['STICK FORWARD', 'pitch', -1],
  ['STICK LEFT', 'roll', -1], ['STICK RIGHT', 'roll', 1],
  ['RUDDER LEFT', 'yaw', -1], ['RUDDER RIGHT', 'yaw', 1],
];

export function createCatapult(C = CATAPULT) {
  // 'ready' (holding back), 'runup' (engine spooling), 'check', 'set' (countdown), 'firing', 'done'
  let phase = 'ready';
  let clock = 0;       // seconds since the start
  let held = 0;        // seconds of countdown
  let t = 0;           // seconds into the shot
  let after = 0;       // seconds since the shot ended
  let along = 0;       // metres the shuttle has run
  let speed = 0;       // the jet's forward speed after the last step
  let said = '';       // the last caption, and how long ago
  let quiet = 0;
  let turned = false;  // the clearing turn reminder has been given
  const done = new Set();
  // Counters for the sound, which plays each time one goes up.
  let tensions = 0, launches = 0, stops = 0;

  // Speed of the shuttle t seconds into the shot: the acceleration is eased in, held, and eased
  // out again, so the pilot is never jerked. The shot lasts shotTime seconds.
  const shotTime = C.endSpeed / C.accel + C.ease;
  const speedAt = (time) => {
    if (time < C.ease) return (C.accel * time * time) / (2 * C.ease);
    if (time < shotTime - C.ease) return C.accel * (time - C.ease / 2);
    const left = Math.max(0, shotTime - time);
    return C.endSpeed - (C.accel * left * left) / (2 * C.ease);
  };
  const turn = C.lane < 0 ? 'LEFT' : 'RIGHT'; // away from the other bow catapult
  // The engine must really be at the lever's power, not just the lever.
  const needed = powerForThrottle(engineThrottle(C.powerAt)) - 1;

  function reset() {
    phase = 'ready';
    clock = held = t = after = along = speed = quiet = 0;
    said = '';
    turned = false;
    done.clear();
    tensions = launches = stops = 0;
  }
  reset();

  // A caption when it changes, and again every hintEvery seconds while it still applies.
  function prompt(text) {
    if (text === said && quiet < C.hintEvery) return null;
    said = text;
    quiet = 0;
    return text;
  }

  // One physics step. s: the aircraft state. input: { throttle 0..1, pitch, roll, yaw -1..1 }.
  // noRudder: the rudder thumbstick is switched off (drift), so the check leaves it out.
  // Returns a short caption when there is something to say, otherwise null.
  function step(dt, s, input, noRudder = false) {
    clock += dt;
    quiet += dt;
    if (phase === 'done') {
      after += dt;
      if (turned || after < C.turnAfter) return null;
      turned = true;
      return `GEAR UP. TURN ${turn}`;
    }
    s[V] = 0; // the shuttle holds the nose wheel to the track: no sliding or swinging
    s[R] = 0;
    if (phase === 'firing') {
      t += dt;
      // The hold-back lets go: the engine's own push is eased in too, or it would arrive all at once.
      const own = speed + (s[U] - speed) * Math.min(1, t / C.ease);
      speed = s[U] = Math.max(own, speedAt(t)); // the shuttle drags the jet; the engine can only add to it
      along += s[U] * dt;
      if (t < shotTime) return null;
      phase = 'done';
      stops++;
      return 'EASE BACK ON THE STICK';
    }
    speed = s[U] = Math.min(s[U], 0); // the hold-back bar: the jet cannot move forward yet
    if (clock < C.tension) return null;
    if (!tensions) tensions = 1;
    if (input.throttle < C.powerAt) {
      const suspended = phase !== 'ready';
      phase = 'ready';
      held = 0;
      done.clear();
      return prompt(suspended || (said === 'LAUNCH SUSPENDED' && quiet < 2) ? 'LAUNCH SUSPENDED' : 'IN TENSION: FULL POWER');
    }
    if (phase === 'ready') phase = 'runup';
    if (phase === 'runup') {
      if (s[POW] < needed) return prompt('ENGINE RUNNING UP');
      phase = C.wipeout ? 'check' : 'set';
    }
    if (phase === 'check') {
      for (const [name, axis, way] of CHECKS) if (input[axis] * way >= C.wipeoutAt) done.add(name);
      const next = CHECKS.find(([name, axis]) => !done.has(name) && !(noRudder && axis === 'yaw'));
      if (next) return prompt(`CHECK: ${next[0]}`);
      phase = 'set';
    }
    held += dt;
    if (held >= C.countdown) {
      phase = 'firing';
      launches++;
      return 'LAUNCH! HAND ON STICK';
    }
    return prompt(`LAUNCH IN ${Math.ceil(C.countdown - held)}`);
  }

  // For the drawing, the sound and the shake.
  const status = () => ({
    phase, into: t, along, shotTime, tensions, launches, stops,
    inTension: clock >= C.tension,
    sinceShot: phase === 'done' ? after : null,
  });

  return { reset, step, status, phase: () => phase };
}
