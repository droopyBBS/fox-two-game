// Who is in the sky to be shot at: the circling jets, or in a fight the one enemy. The cannon, the
// missiles and the wrecks all ask here. No graphics code.
import { TRAFFIC } from '../config/traffic.js';
import { circling, BANK } from './traffic.js';
import { kills } from './kills.js';
import { balls, levelAttitude } from './hitbox.js';
import { groundTargets } from './ground-targets.js';

let enemy = null; // in a fight: { now(), flares() }, see sim/bandit.js

// Jet i at this time of the jets' clock: place, speed over the ground and heading (radians).
function at(i, seconds) {
  if (enemy) return enemy.now(seconds);
  const a = circling(i, seconds);
  return { ...a, bank: BANK, vn: Math.cos(a.heading) * TRAFFIC.speed, ve: Math.sin(a.heading) * TRAFFIC.speed, vu: 0 };
}

export const sky = {
  use(source) { enemy = source; },
  fighting: () => !!enemy,
  count: () => (enemy ? 1 : TRAFFIC.count),
  at,
  isDown: (i, seconds) => kills.isDown(i, seconds),
  hit: (i, seconds, damage, info) => kills.hit(i, seconds, damage, info),
  flares: () => (enemy ? enemy.flares() : []),
  // Every jet still flying, with the little balls a round can strike.
  list(seconds) {
    const out = [];
    for (let i = 0; i < sky.count(); i++) {
      if (kills.isDown(i, seconds)) continue;
      const a = at(i, seconds);
      out.push({ i, at: a, balls: balls(a.q ?? levelAttitude(a.heading, a.bank), a.north, a.east, a.altitude) });
    }
    return out;
  },
  ground: groundTargets, // the cannon can also strike vehicles
  onReset() { kills.reset(); groundTargets.reset(); },
};
