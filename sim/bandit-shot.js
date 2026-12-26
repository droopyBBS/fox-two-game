// The enemy's radar missiles: what it carries, and when it shoots one. Numbers: SHOT in config/bvr.js
// and the fight start in config/fight.js. No graphics code.
import { SHOT } from '../config/bvr.js';
import { FIGHT } from '../config/fight.js';
import { turn } from './hitbox.js';

const RAD = Math.PI / 180;

// Where its missiles come from, as sim/loadout.js: FIGHT.missiles heat ones, and the start's radar ones.
export function createEnemyStores() {
  let left = {}, types = { radarMissile: 'aim120', heat: 'aim9' };
  let radar = 0, side = 1;
  return {
    // kinds: which missiles they are, as config/enemy-jets.js.
    carry(radarMissiles = 0, kinds = types) { radar = radarMissiles; types = kinds; },
    take(type) {
      if (!left[type]) return null;
      left[type]--;
      side = -side;
      return { at: [0, 4.7 * side, 0.5] };
    },
    count: (type) => left[type] ?? 0,
    rearm() { left = { [types.heat]: FIGHT.missiles, [types.radarMissile]: radar }; },
  };
}

export function createShooter() {
  let held = 0, gap = 0; // seconds locked, and until it may shoot again
  return {
    reset() { held = gap = 0; },
    // One physics step. enemy: its body(), me: yours. skill: { range, delay, gap, most }. True: shoot now.
    step(dt, { enemy, me, locked, inAir, left, armed }, skill) {
      gap -= dt;
      held = locked ? held + dt : 0;
      if (!armed || !locked || !left || gap > 0 || held < skill.delay || inAir >= skill.most) return false;
      const to = [me.north - enemy.north, me.east - enemy.east, enemy.altitude - me.altitude];
      const range = Math.hypot(...to);
      const nose = turn(enemy.q, [1, 0, 0]);
      const off = Math.acos(Math.min(1, Math.max(-1, (to[0] * nose[0] + to[1] * nose[1] + to[2] * nose[2]) / range)));
      if (range > skill.range || range < SHOT.minRange || off > SHOT.nose * RAD) return false;
      gap = skill.gap;
      return true;
    },
  };
}
