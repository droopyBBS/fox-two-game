// A wing that strikes the ground comes off. The jet loses that wing's lift, which rolls it over the
// side that lost it, and the roll cannot be flown out. No graphics code.
// The state lives in the aircraft's surfaces: wingL and wingR (1 once snapped off, 2 once dug into
// the water so it only tumbles) and wingT (seconds since).
import { WING_LOSS as W } from '../config/wing-loss.js';

const extra = { lift: 0, roll: 0, yaw: 0 }; // reused: this is called many times a frame

// Extra force along the body's down axis, and moments, for the wings gone. fz: the force there is now.
export function wingForces(surfaces, fz) {
  const left = surfaces.wingL ? 1 : 0, right = surfaces.wingR ? 1 : 0;
  const carried = W.share * Math.max(0, -fz);
  extra.lift = (left + right) * carried;
  extra.roll = (right - left) * W.arm * carried;
  extra.yaw = (left - right) * W.arm * carried * W.yaw;
  return extra;
}

// parts: what touched the ground or a hangar: a wing there snaps off (1). dug: what touched the
// water: a wing there digs in and the jet tumbles, but the wing stays on (2).
// Returns true when the jet blows up: a body strike, or too long with a wing gone.
// Call once per physics step, after the step.
export function breakWings(surfaces, parts, dt, dug = []) {
  for (const [key, name] of [['wingL', 'leftWing'], ['wingR', 'rightWing']]) {
    if (surfaces[key]) continue;
    surfaces[key] = parts.includes(name) ? 1 : dug.includes(name) ? 2 : 0;
    if (surfaces[key]) surfaces.wingT = surfaces.wingT || 1e-9;
  }
  if (surfaces.wingT) surfaces.wingT += dt;
  return parts.includes('body') || dug.includes('body') || surfaces.wingT > W.explodeAfter;
}

// With a wing gone the ailerons can do little.
export function wingControls(surfaces) {
  if (surfaces.wingL || surfaces.wingR) surfaces.aileron *= W.aileron;
}

export const repairWings = (surfaces) => { surfaces.wingL = surfaces.wingR = surfaces.wingT = 0; };
export const wingsLost = (surfaces) => (surfaces.wingL ? 1 : 0) + (surfaces.wingR ? 1 : 0);
