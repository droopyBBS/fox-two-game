// The landing challenge: where it starts, and judging the landing. No graphics code.
import { F16 } from '../config/f16.js';
import { trueFromCalibrated } from './atmosphere.js';
import { powerForThrottle } from './aero.js';
import { trim, leverFor, reset, N, E, ALT, U, V, W, Q0, Q2, POW } from './flight.js';

const C = F16.challenge;
const { south, north, halfWidth } = F16.runway;

// Out over the sea, lined up with the runway, level, gear already down.
export function resetOnApproach(aircraft) {
  reset(aircraft, C.height); // the usual air start, then changed to a slow one
  const speed = trueFromCalibrated(C.speed, C.height);
  const t = trim(C.height, speed, 1);
  const s = aircraft.state;
  s[N] = south - C.distance;
  s[U] = speed * Math.cos(t.alpha);
  s[W] = speed * Math.sin(t.alpha);
  s[Q0] = Math.cos(t.alpha / 2);
  s[Q2] = Math.sin(t.alpha / 2);
  s[POW] = powerForThrottle(t.throttle);
  Object.assign(aircraft.surfaces, { elevator: t.elevator, integral: t.elevator, autotrim: t.elevator, gear: 1, ...t.flaps });
  aircraft.nz = Math.cos(t.alpha);
  aircraft.trimLever = leverFor(t.throttle);
}

// Call after every physics step. Returns the verdict once, when the jet has slowed
// down on the ground; otherwise null. Touching the grass at any point spoils it.
export function createLandingJudge() {
  let missed = false, judged = false;
  return ({ state: s, onGround }) => {
    if (judged || !onGround) return null;
    if (s[N] < south || s[N] > north || Math.abs(s[E]) > halfWidth) missed = true;
    if (Math.hypot(s[U], s[V], s[W]) > C.slowedTo) return null;
    judged = true;
    return missed ? 'MISSED THE RUNWAY' : 'GOOD LANDING';
  };
}
