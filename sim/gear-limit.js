// Gear left down too fast is torn off. A broken gear stays broken until the jet restarts, and
// cannot be lowered again. No graphics code. The state is in the aircraft's surfaces: gearOff.
import { GEAR_LIMIT as L } from '../config/gear-limit.js';

// How close to the limit, 1 being at it. r: readings with knots and mach.
export const gearSpeedShare = (r) => Math.max(r.knots / L.knots, r.mach / L.mach);

// The warning: gear down or on its way, near or over the limit.
export const gearSpeedWarning = (r) => r.gear > 0.05 && !r.gearOff && gearSpeedShare(r) > L.warnShare;

export function createGearLimit() {
  let over = 0; // seconds over the limit
  return {
    // Call once per physics step. Returns true on the step the gear breaks off.
    step(aircraft, r, dt) {
      const surfaces = aircraft.surfaces;
      if (surfaces.gearOff || surfaces.gear < 0.05) { over = 0; return false; }
      over = gearSpeedShare(r) > 1 ? over + dt : 0;
      if (over <= L.grace) return false;
      surfaces.gearOff = 1;
      surfaces.gear = 0;
      over = 0;
      return true;
    },
    reset(surfaces) { over = 0; surfaces.gearOff = 0; },
  };
}
