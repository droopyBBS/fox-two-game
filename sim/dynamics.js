// The forces and moments on the jet: how fast every state value is changing.
import { F16 } from '../config/f16.js';
import { atmosphere } from './atmosphere.js';
import { coefficients, thrust, powerForThrottle, powerRate } from './aero.js';
import { groundForces } from './ground.js';
import { heightAt } from './terrain.js';
import { wingForces } from './wing-loss.js';
import { flapCoefficients } from './flaps.js';
import { K } from './body-constants.js';
import { G, DEG, clamp, N, E, ALT, U, V, W, Q0, Q1, Q2, Q3, P, Q, R, POW } from './state.js';

// Wave drag near and above Mach 1. An approximation: the tables are low-speed only.
const waveDrag = (mach) => F16.waveDrag.size * clamp((mach - F16.waveDrag.from) / F16.waveDrag.over, 0, 1) + F16.extraDrag;

export function airData(s) {
  const speed = Math.hypot(s[U], s[V], s[W]);
  const air = atmosphere(s[ALT]);
  const flow = clamp((speed - 2) / 8, 0, 1); // flow angles mean nothing when almost still
  return {
    speed,
    alpha: Math.atan2(s[W], s[U]) * DEG * flow,
    beta: Math.asin(clamp(s[V] / Math.max(speed, 10), -1, 1)) * DEG * flow,
    mach: speed / air.sound,
    qbar: 0.5 * air.density * speed * speed,
  };
}

// Rate of change of every state value. Also reports the G felt along the jet's up axis.
export function derivative(s, surfaces, throttle, out) {
  const { M, c1, c2, c3, c4, c5, c6, c7, c8, c9 } = K;
  const { speed, alpha, beta, mach, qbar } = airData(s);
  const u = s[U], v = s[V], w = s[W], p = s[P], q = s[Q], r = s[R];
  const q0 = s[Q0], q1 = s[Q1], q2 = s[Q2], q3 = s[Q3];
  const c = coefficients(alpha, beta, surfaces.elevator, surfaces.aileron, surfaces.rudder,
    p, q, r, Math.max(speed, 10), F16.span_aero, F16.chord, F16.cg, mach);
  const qs = qbar * F16.wingArea;
  const flaps = flapCoefficients(surfaces); // the automatic flaps (sim/flaps.js)
  let fx = qs * (c.x - waveDrag(mach) - flaps.drag - F16.speedBrake.drag * (surfaces.brake || 0)
    - F16.gear.drag * (surfaces.gear || 0)) + thrust(s[POW], s[ALT], mach) * (surfaces.engine ?? 1);
  let fy = qs * c.y;
  let fz = qs * (c.z * F16.liftScale - flaps.lift);
  const wings = wingForces(surfaces, fz); // lift, roll and yaw lost with a wing
  fz += wings.lift;

  // Body to north-east-down rotation
  const r11 = 1 - 2 * (q2 * q2 + q3 * q3), r12 = 2 * (q1 * q2 - q0 * q3), r13 = 2 * (q1 * q3 + q0 * q2);
  const r21 = 2 * (q1 * q2 + q0 * q3), r22 = 1 - 2 * (q1 * q1 + q3 * q3), r23 = 2 * (q2 * q3 - q0 * q1);
  const r31 = 2 * (q1 * q3 - q0 * q2), r32 = 2 * (q2 * q3 + q0 * q1), r33 = 1 - 2 * (q1 * q1 + q2 * q2);

  const touch = surfaces.gear > 0.99
    ? groundForces([r11, r12, r13, r21, r22, r23, r31, r32, r33],
      { altitude: s[ALT] - heightAt(s[N], s[E]), u, v, w, p, q, r }, // ground taken as level here
      { brake: surfaces.wheelBrake || 0, steer: surfaces.steer || 0 })
    : null;
  if (touch) {
    fx += touch.fx;
    fy += touch.fy;
    fz += touch.fz;
  }

  out[N] = r11 * u + r12 * v + r13 * w;
  out[E] = r21 * u + r22 * v + r23 * w;
  out[ALT] = -(r31 * u + r32 * v + r33 * w);
  out[U] = r * v - q * w + G * r31 + fx / M;
  out[V] = p * w - r * u + G * r32 + fy / M;
  out[W] = q * u - p * v + G * r33 + fz / M;
  out[Q0] = 0.5 * (-q1 * p - q2 * q - q3 * r);
  out[Q1] = 0.5 * (q0 * p + q2 * r - q3 * q);
  out[Q2] = 0.5 * (q0 * q - q1 * r + q3 * p);
  out[Q3] = 0.5 * (q0 * r + q1 * q - q2 * p);

  const roll = qs * F16.span_aero * c.l + (touch?.l || 0) + wings.roll;
  const pitch = qs * F16.chord * c.m + (touch?.m || 0);
  const yaw = qs * F16.span_aero * c.n + F16.engineMomentum * q + (touch?.n || 0) + wings.yaw;
  out[P] = (c1 * r + c2 * p) * q + c3 * roll + c4 * yaw;
  out[Q] = c5 * p * r - c6 * (p * p - r * r) + c7 * (pitch - F16.engineMomentum * r);
  out[R] = (c8 * p - c2 * r) * q + c4 * roll + c9 * yaw;
  out[POW] = powerRate(s[POW], powerForThrottle(throttle));
  return -fz / (M * G);
}

// Body-to-ground rotation from the state, as [r11..r33].
export function rotation(s) {
  const q0 = s[Q0], q1 = s[Q1], q2 = s[Q2], q3 = s[Q3];
  return [1 - 2 * (q2 * q2 + q3 * q3), 2 * (q1 * q2 - q0 * q3), 2 * (q1 * q3 + q0 * q2),
    2 * (q1 * q2 + q0 * q3), 1 - 2 * (q1 * q1 + q3 * q3), 2 * (q2 * q3 - q0 * q1),
    2 * (q1 * q3 - q0 * q2), 2 * (q2 * q3 + q0 * q1), 1 - 2 * (q1 * q1 + q2 * q2)];
}
