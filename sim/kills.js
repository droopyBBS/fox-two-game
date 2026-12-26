// Which of the circling jets have been shot down, and how long until each is back. No graphics code.
import { GUN } from '../config/gun.js';
import { TRAFFIC } from '../config/traffic.js';
import { ENEMY_BASE } from '../config/enemy-base.js';

// The circling jets, then the enemy area's.
export const MOST_JETS = TRAFFIC.count + ENEMY_BASE.hangars.length;

function create() {
  const health = Array(TRAFFIC.count).fill(GUN.health);
  const diedAt = Array(MOST_JETS).fill(null); // traffic clock seconds
  let area = null; // the enemy area's jets: (k, damage, info) => true when its jet k comes apart
  let model = null; // in a fight: (damage, info) => true when the enemy (jet 0) comes apart. No coming back.

  return {
    use(fight) { model = fight; },
    join(fn) { area = fn; },
    // The enemy went down some other way: it flew into the ground, or burned out.
    down(i, seconds) { diedAt[i] ??= seconds; },
    // The traffic clock time jet i was brought down, or null. sim/wrecks.js makes its wreck from it.
    diedAt: (i) => diedAt[i],
    // Is jet i out of the sky at this traffic time? It comes back whole after GUN.respawn seconds.
    isDown(i, seconds) {
      if (diedAt[i] === null) return false;
      if (model || i >= TRAFFIC.count) return true; // an enemy does not come back
      if (seconds - diedAt[i] < GUN.respawn && seconds >= diedAt[i]) return true;
      diedAt[i] = null;
      health[i] = GUN.health;
      return false;
    },
    // A round hit jet i. True if that was the one that brought it down.
    hit(i, seconds, damage = 1, info = null) {
      if (diedAt[i] !== null) return false;
      if (model) { if (!model(damage, info)) return false; }
      else if (i >= TRAFFIC.count) { if (!area?.(i - TRAFFIC.count, damage, info)) return false; }
      else if ((health[i] -= damage) > 0) return false;
      diedAt[i] = seconds;
      return true;
    },
    reset() { health.fill(GUN.health); diedAt.fill(null); },
  };
}

export const kills = create();
