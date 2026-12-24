// Simplified flight computer. Approximates the F-16's: it is not the real control law.
// Stick commands G and roll rate; angle of attack and G are limited.
import { F16 } from '../config/f16.js';

const L = F16.fcs;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const DEG = 180 / Math.PI;

// Move an actuator towards its target at a limited speed.
const slew = (now, target, rate, dt) => now + clamp((target - now) / 0.05, -rate, rate) * dt;

// sense: { alpha, beta (deg), p, q, r (rad/s), nz (g), speed (m/s), qbar (Pa),
//          gravityDown (cos of tilt), bankSide (sin of bank times cos of pitch), onGround, gearDown }
export function flightComputer(sense, input, surfaces, dt) {
  const { alpha, beta, p, q, r, nz, speed, qbar } = sense;
  const v = Math.max(speed, 50);
  // Surfaces are weaker when slow, so work them harder.
  const schedule = clamp(L.referencePressure / Math.max(qbar, 1), 0.35, 2.5);

  // Pitch
  const stick = clamp(input.pitch, -1, 1);
  const wanted = stick >= 0 ? 1 + stick * (L.maxG - 1) : 1 + stick * (1 - L.minG);
  // Look slightly ahead, so the limits are not overshot.
  const alphaRate = DEG * (q - ((nz - sense.gravityDown) * 9.80665) / v);
  const ahead = alpha + alphaRate * L.alphaLead;
  const room = nz + (L.maxAlpha - ahead) * L.alphaGain; // G allowed by angle of attack
  surfaces.stickG = (surfaces.stickG ?? 1) + (wanted - (surfaces.stickG ?? 1)) * Math.min(1, dt / L.stickLag);
  const floor = nz + (L.minAlpha - ahead) * L.alphaGain; // and the same limit nose-down
  const command = Math.min(Math.max(surfaces.stickG, floor), room);
  const error = command - nz;
  const pitchRate = ((command - sense.gravityDown) * 9.80665) / v;

  surfaces.integral = clamp(surfaces.integral - L.integralGain * schedule * error * dt, -25, 25);
  const elevator = surfaces.integral
    - L.gGain * schedule * error
    + L.pitchDamping * schedule * DEG * (q - pitchRate)
    + L.alphaDamping * (Math.max(0, ahead - L.maxAlpha) + Math.min(0, ahead - L.minAlpha));
  // With the gear down the stick asks for a gentle pitch rate, the same on the wheels and in
  // the air, so nothing jumps at lift-off or touchdown. In the air a slow trim holds that rate.
  let target = elevator;
  if (sense.gearDown) {
    const soften = clamp(L.gearDownPressure / Math.max(qbar, 1), 0.25, 1);
    // Stick held back stops short of a tail strike on the wheels, and of a stall in the air.
    const most = sense.onGround ? L.gearDownGroundAlpha : L.gearDownAlpha;
    const pull = speed > 30 ? Math.max(-1, Math.min(stick, (most - alpha) / L.gearDownRate)) : stick;
    const rateError = pull * L.gearDownRate - DEG * q;
    const trim = surfaces.autotrim || 0;
    surfaces.autotrim = sense.onGround ? trim * Math.exp(-dt)
      : clamp(trim - L.gearDownTrim * rateError * dt, -20, 20);
    target = surfaces.autotrim + soften * (-25 * pull + 1.5 * DEG * q)
      + L.alphaDamping * Math.max(0, ahead - L.gearDownAlpha);
    surfaces.integral = surfaces.elevator; // ready for the gear to come up
  } else surfaces.autotrim = 0;
  surfaces.elevator = slew(surfaces.elevator, clamp(target, -25, 25), 60, dt);

  // Roll: less available at high angle of attack. Positive aileron rolls left.
  const authority = clamp(1 - (alpha - 12) / 18, 0.25, 1) * clamp(speed / 130, 0.3, 1);
  const rollRate = clamp(input.roll, -1, 1) * (L.maxRollRate / DEG) * authority;
  const aileron = -L.rollGain * schedule * DEG * (rollRate - p) - L.rollLead * rollRate;
  surfaces.aileron = slew(surfaces.aileron, clamp(aileron, -21.5, 21.5), 80, dt);

  // Yaw: pedal, damping and keeping the nose into the airflow. Positive rudder yaws left.
  const a = alpha / DEG;
  const yawError = r * Math.cos(a) - p * Math.sin(a) - (9.80665 * sense.bankSide) / v;
  const pedal = clamp(input.yaw, -1, 1) * 30 * clamp(1 - (alpha - 14) / 12, 0, 1);
  const rudder = sense.onGround ? -pedal
    : -pedal + L.yawDamping * schedule * DEG * yawError - L.slipGain * beta;
  surfaces.rudder = slew(surfaces.rudder, clamp(rudder, -30, 30), 120, dt);
  return surfaces;
}
