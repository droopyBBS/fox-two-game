// Can an enemy's missile reach you from here, if you fly on as you are? The same flight the HUD's launch
// zone works from (sim/launch-zone.js), asked once for the shot as it is now. No graphics code.
import { SHOOTING as S } from '../config/shooting.js';
import { predict } from './launch-zone.js';
import { skill } from './bandit-pilot.js';

// M: its entry in config/missile.js. from: { north, east, altitude, speed (m/s the missile starts with) }.
// me: your { north, east, altitude, vn, ve }.
export function canReach(M, from, me) {
  const north = me.north - from.north, east = me.east - from.east, up = me.altitude - from.altitude;
  const range = Math.max(1, Math.hypot(north, east, up));
  const targetSpeed = Math.hypot(me.vn, me.ve); // over the ground
  const closing = -(me.vn * north + me.ve * east) / range;
  const angle = Math.acos(Math.max(-1, Math.min(1, closing / Math.max(targetSpeed, 1))));
  // The same line of sight, but this much farther out, must still be within reach: margin for the skill,
  // and for a crossing jet, which the missile has to lead (the prediction flies it straight at you).
  const far = (1 + S.lead * Math.abs(Math.sin(angle))) / S.share[skill.name()];
  return predict(M, {
    range: range * far, speed: from.speed, altitude: from.altitude,
    targetAltitude: from.altitude + up * far, targetSpeed, angle,
  }, S.arrive).hit;
}

// One shooter's answer, worked out only every so often.
export function createReach() {
  let wait = 0, yes = false;
  return {
    reset() { wait = 0; yes = false; },
    // asked: everything else lets it shoot. While false the old answer is forgotten.
    step(dt, asked, M, from, me) {
      if (!asked) { wait = 0; return false; }
      if ((wait -= dt) <= 0) { wait = S.every; yes = canReach(M, from, me); }
      return yes;
    },
  };
}
