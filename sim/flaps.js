// The automatic flaps: what the flight computer sets them to, how fast they move, and the extra lift
// and drag they give. No graphics code. The state lives in the aircraft's surfaces: lef and tef,
// both in degrees, positive meaning down.
import { FLAPS as F } from '../config/flaps.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const toward = (now, target, rate, dt) => now + clamp(target - now, -rate * dt, rate * dt);

// Where the flaps want to be. gearOut: the gear is down or on its way. knots: calibrated airspeed.
export function flapTargets(alpha, mach, knots, gearOut) {
  const slow = clamp((F.stowedAbove - knots) / (F.stowedAbove - F.fullBelow), 0, 1);
  const supersonic = 1 - clamp((mach - F.lef.machFrom) / (F.lef.machTo - F.lef.machFrom), 0, 1);
  let lef = clamp((alpha - F.lef.from) * F.lef.perDegree, 0, F.lef.max);
  if (gearOut) lef = Math.max(lef, F.lef.gear * slow);
  return { lef: lef * supersonic, tef: gearOut ? F.tef.gearDown * slow : 0 };
}

// Call once per physics step.
export function updateFlaps(surfaces, { alpha, mach, knots }, dt) {
  const target = flapTargets(alpha, mach, knots, surfaces.gear > 0.5 && !surfaces.gearOff);
  surfaces.lef = toward(surfaces.lef || 0, target.lef, F.lef.rate, dt);
  surfaces.tef = toward(surfaces.tef || 0, target.tef, F.tef.rate, dt);
}

// Extra lift and drag coefficients from the flaps as they are now.
export function flapCoefficients(surfaces) {
  const lef = surfaces.lef || 0, tef = surfaces.tef || 0;
  return { lift: F.liftPerLef * lef + F.liftPerTef * tef, drag: F.dragPerLef * lef + F.dragPerTef * tef };
}
