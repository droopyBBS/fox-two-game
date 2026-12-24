// Which of the circling jets have been shot down, and how long until each is back. No graphics code.
import { GUN } from '../config/gun.js';
import { TRAFFIC } from '../config/traffic.js';

function create() {
  const health = Array(TRAFFIC.count).fill(GUN.health);
  const diedAt = Array(TRAFFIC.count).fill(null); // traffic clock seconds
  let model = null; // in a fight: (damage, info) => true when the enemy (jet 0) comes apart. No coming back.

  return {
    use(fight) { model = fight; },
    // The enemy went down some other way: it flew into the ground, or burned out.
    down(i, seconds) { diedAt[i] ??= seconds; },
    // The traffic clock time jet i was brought down, or null. sim/wrecks.js makes its wreck from it.
    diedAt: (i) => diedAt[i],
    // Is jet i out of the sky at this traffic time? It comes back whole after GUN.respawn seconds.
    isDown(i, seconds) {
      if (diedAt[i] === null) return false;
      if (model) return true;
      if (seconds - diedAt[i] < GUN.respawn && seconds >= diedAt[i]) return true;
      diedAt[i] = null;
      health[i] = GUN.health;
      return false;
    },
    // A round hit jet i. True if that was the one that brought it down.
    hit(i, seconds, damage = 1, info = null) {
      if (diedAt[i] !== null) return false;
      if (model) { if (!model(damage, info)) return false; }
      else if ((health[i] -= damage) > 0) return false;
      diedAt[i] = seconds;
      return true;
    },
    reset() { health.fill(GUN.health); diedAt.fill(null); },
  };
}

export const kills = create();
