// Where a flight starts: the trim for level flight, and putting the jet in the air or on the runway.
import { F16 } from '../config/f16.js';
import { atmosphere, calibratedFromTrue, trueFromCalibrated } from './atmosphere.js';
import { flapTargets } from './flaps.js';
import { powerForThrottle } from './aero.js';
import { restingPose } from './ground.js';
import { K } from './body-constants.js';
import { derivative } from './dynamics.js';
import { G, DEG, N, E, ALT, U, W, Q0, Q1, Q2, Q3, Q, POW, SIZE } from './state.js';

// The throttle lever's notch (0.8) is military power.
const notch = F16.controls.afterburnerAt;
export const engineThrottle = (lever) => (!F16.afterburner ? lever * 0.7699 // no afterburner: full lever is military
  : lever <= notch ? (lever / notch) * 0.77 : 0.77 + ((lever - notch) / (1 - notch)) * 0.23);
export const leverFor = (t) => (!F16.afterburner ? Math.min(1, t / 0.7699) : t <= 0.77 ? (t / 0.77) * notch : notch + ((t - 0.77) / 0.23) * (1 - notch));

// Find the angle of attack, elevator and throttle that hold level flight.
export function trim(altitude, speed, gear = 0) {
  const s = new Float64Array(SIZE);
  const out = new Float64Array(SIZE);
  // The automatic flaps as they will sit in that flight, or the start would balloon as they drop.
  const knots = calibratedFromTrue(speed, altitude) * 1.943844, mach = speed / atmosphere(altitude).sound;
  const flapsAt = (alpha) => flapTargets(alpha * DEG, mach, knots, gear > 0.5);
  const error = ([alpha, elevator, throttle]) => {
    s.fill(0);
    s[ALT] = altitude;
    s[U] = speed * Math.cos(alpha);
    s[W] = speed * Math.sin(alpha);
    s[Q0] = Math.cos(alpha / 2);
    s[Q2] = Math.sin(alpha / 2);
    s[POW] = powerForThrottle(throttle);
    derivative(s, { elevator, aileron: 0, rudder: 0, gear, ...flapsAt(alpha) }, throttle, out);
    return [out[U], out[W], out[Q]];
  };
  const x = [0.05, -1, 0.3];
  const nudge = [1e-5, 1e-3, 1e-4];
  for (let pass = 0; pass < 40; pass++) {
    const f = error(x);
    const jacobian = [[], [], []];
    for (let j = 0; j < 3; j++) {
      const moved = [...x];
      moved[j] += nudge[j];
      const g = error(moved);
      for (let i = 0; i < 3; i++) jacobian[i][j] = (g[i] - f[i]) / nudge[j];
    }
    const change = solve(jacobian, f);
    for (let j = 0; j < 3; j++) x[j] -= 0.7 * change[j];
  }
  return { alpha: x[0], elevator: x[1], throttle: x[2], flaps: flapsAt(x[0]), residual: Math.max(...error(x).map(Math.abs)) };
}

function solve(a, b) {
  const m = a.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < 3; col++) {
    let best = col;
    for (let i = col + 1; i < 3; i++) if (Math.abs(m[i][col]) > Math.abs(m[best][col])) best = i;
    [m[col], m[best]] = [m[best], m[col]];
    for (let i = 0; i < 3; i++) {
      if (i === col) continue;
      const k = m[i][col] / m[col][col];
      for (let j = col; j < 4; j++) m[i][j] -= k * m[col][j];
    }
  }
  return m.map((row, i) => row[3] / row[i]);
}

// Back to the start, flying level and heading north.
// calibrated: airspeed in m/s, if not the usual one for a start.
export function reset(aircraft, altitude = aircraft.startAltitude, calibrated = F16.startSpeed) {
  aircraft.startAltitude = altitude;
  const speed = trueFromCalibrated(calibrated, altitude);
  const t = trim(altitude, speed);
  const s = aircraft.state;
  s.fill(0);
  s[ALT] = altitude;
  s[U] = speed * Math.cos(t.alpha);
  s[W] = speed * Math.sin(t.alpha);
  s[Q0] = Math.cos(t.alpha / 2);
  s[Q2] = Math.sin(t.alpha / 2);
  s[POW] = powerForThrottle(t.throttle);
  Object.assign(aircraft.surfaces, { elevator: t.elevator, aileron: 0, rudder: 0, integral: t.elevator, stickG: 1, brake: 0, gear: 0, wheelBrake: 0, steer: 0, autotrim: 0, engine: 1, ...t.flaps });
  aircraft.onGround = false;
  aircraft.event = null;
  aircraft.nz = Math.cos(t.alpha);
  aircraft.trimLever = leverFor(t.throttle);
}

// Parked on the ground: gear down, engine idling. Left out, the place is the runway start.
// north and east in metres, heading in degrees.
export function resetOnRunway(aircraft, north = 0, east = 0, heading = 0) {
  const { angle, altitude } = restingPose(K.M * G);
  const s = aircraft.state;
  s.fill(0);
  s[N] = north;
  s[E] = east;
  s[ALT] = altitude;
  // The resting nose-up angle, then turned to the heading.
  const turn = heading / DEG / 2;
  s[Q0] = Math.cos(turn) * Math.cos(angle / 2);
  s[Q1] = -Math.sin(turn) * Math.sin(angle / 2);
  s[Q2] = Math.cos(turn) * Math.sin(angle / 2);
  s[Q3] = Math.sin(turn) * Math.cos(angle / 2);
  s[POW] = powerForThrottle(0);
  Object.assign(aircraft.surfaces, { elevator: 0, aileron: 0, rudder: 0, integral: 0, stickG: 1, brake: 0, gear: 1, wheelBrake: 1, steer: 0, autotrim: 0, engine: 1 });
  aircraft.nz = 1;
  aircraft.trimLever = 0;
  aircraft.onGround = true;
  aircraft.event = null;
}
