// Six-degree-of-freedom F-16 simulation. No graphics code, so it can run on a server.
// World axes: north, east, down. Body axes: forward, right, down. SI units.
// This file steps it. Forces: dynamics.js. Starting places: trim.js. Display numbers: readings.js.
import { F16 } from '../config/f16.js';
import { calibratedFromTrue } from './atmosphere.js';
import { flightComputer } from './fcs.js';
import { groundForces, hullStrikeParts, hangarStrikeParts, seaStrikeParts, broken } from './ground.js';
import { heightAt, slopeAt } from './terrain.js';
import { breakWings, wingControls } from './wing-loss.js';
import { updateFlaps } from './flaps.js';
import { airData, derivative, rotation } from './dynamics.js';
import { engineThrottle, reset } from './trim.js';
import { DEG, clamp, N, E, ALT, U, V, W, Q0, Q1, Q2, Q3, P, Q, R, SIZE } from './state.js';

export { STEP, N, E, ALT, U, V, W, Q0, Q1, Q2, Q3, P, Q, R, POW } from './state.js';
export { engineThrottle, leverFor, trim, reset, resetOnRunway } from './trim.js';
export { readings } from './readings.js';

export function createAircraft(altitude = F16.startAltitude) {
  const aircraft = {
    state: new Float64Array(SIZE),
    surfaces: { elevator: 0, aileron: 0, rudder: 0, integral: 0 },
    nz: 1,
    trimLever: 0,
    startAltitude: altitude,
    event: null,
    onGround: false,
  };
  reset(aircraft);
  return aircraft;
}

const k = [0, 1, 2, 3].map(() => new Float64Array(SIZE));
const mid = new Float64Array(SIZE);

// input: { pitch, roll, yaw (-1..1), throttle (lever position 0..1) }
// After a call, aircraft.event is null, 'crash', 'edge' or 'fault'.
export function step(aircraft, input, dt) {
  const s = aircraft.state;
  const { speed, alpha, beta, mach, qbar } = airData(s);
  const q0 = s[Q0], q1 = s[Q1], q2 = s[Q2], q3 = s[Q3];
  updateFlaps(aircraft.surfaces, { alpha, mach, knots: calibratedFromTrue(speed, s[ALT]) * 1.943844 }, dt);
  flightComputer({
    alpha, beta, qbar, speed,
    p: s[P], q: s[Q], r: s[R],
    nz: aircraft.nz,
    onGround: aircraft.onGround,
    gearDown: aircraft.surfaces.gear > 0.99,
    gravityDown: 1 - 2 * (q1 * q1 + q2 * q2),
    bankSide: 2 * (q2 * q3 + q0 * q1),
  }, input, aircraft.surfaces, dt);
  wingControls(aircraft.surfaces);

  const travel = dt / F16.speedBrake.seconds;
  aircraft.surfaces.brake += clamp((input.speedBrake ? 1 : 0) - aircraft.surfaces.brake, -travel, travel);

  const gearTravel = dt / F16.gear.seconds;
  // The gear cannot be raised while the jet is standing on it.
  aircraft.surfaces.gear += clamp((!aircraft.surfaces.gearOff && (input.gearDown || aircraft.onGround) ? 1 : 0) - aircraft.surfaces.gear, -gearTravel, gearTravel);

  aircraft.surfaces.wheelBrake = input.parked ? 1 : input.wheelBrake || 0;
  // The nose wheel turns less as speed builds, so it is not twitchy on the take-off run.
  // Its limit keeps the turn under about 0.3 G, or the jet would tip over.
  const lock = Math.min(30, Math.atan(12 / Math.max(speed * speed, 1)) * DEG);
  aircraft.surfaces.steer = clamp(input.yaw, -1, 1) * lock / DEG;

  // chocked: a game rule. Until cleared, the parked jet stays put at any throttle (the brakes
  // alone cannot hold the thrust).
  aircraft.surfaces.engine = input.chocked ? 0 : input.engine ?? 1;

  // Fourth-order Runge-Kutta
  const throttle = engineThrottle(input.throttle);
  aircraft.nz = derivative(s, aircraft.surfaces, throttle, k[0]);
  for (let stage = 1; stage < 4; stage++) {
    const h = stage === 3 ? dt : dt / 2;
    for (let i = 0; i < SIZE; i++) mid[i] = s[i] + k[stage - 1][i] * h;
    derivative(mid, aircraft.surfaces, throttle, k[stage]);
  }
  for (let i = 0; i < SIZE; i++) s[i] += (dt / 6) * (k[0][i] + 2 * k[1][i] + 2 * k[2][i] + k[3][i]);
  const length = Math.hypot(s[Q0], s[Q1], s[Q2], s[Q3]);
  for (let i = Q0; i <= Q3; i++) s[i] /= length;

  const edge = F16.mapHalfSize;
  const m = rotation(s);
  const down = aircraft.surfaces.gear > 0.99;
  const touch = down ? groundForces(m,
    { altitude: s[ALT] - heightAt(s[N], s[E]), u: s[U], v: s[V], w: s[W], p: s[P], q: s[Q], r: s[R] },
    { brake: 0, steer: 0 }) : null;
  const above = s[ALT] - heightAt(s[N], s[E]);
  // Wheels cannot cope with a hillside.
  const struck = hullStrikeParts(m, s[ALT], (north, east) => heightAt(s[N] + north, s[E] + east));
  const hit = [...struck, ...hangarStrikeParts(m, s[N], s[E], s[ALT])]; // a wing in a hangar snaps off too
  const crashed = breakWings(aircraft.surfaces, hit, dt, seaStrikeParts(m, s[N], s[E], s[ALT])) // in the sea it digs in
    || (down ? broken(touch, !aircraft.onGround && touch.onGround) || (touch.onGround && slopeAt(s[N], s[E]) > 0.1)
      : above <= F16.groundClearance);
  aircraft.onGround = !!touch?.onGround;
  aircraft.event = !s.every(Number.isFinite) || !Number.isFinite(aircraft.nz) ? 'fault'
    : crashed ? 'crash'
      : Math.abs(s[N]) > edge || Math.abs(s[E]) > edge ? 'edge' : null;
}
