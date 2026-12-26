// A hostile jet's radar: it looks in a cone off its nose, finds you after a while and then locks you.
// One per jet. No graphics code.
import { BVR } from '../config/bvr.js';
import { turn } from './hitbox.js';
import { notched } from './notch.js';

const DEG = 180 / Math.PI;

export function createEnemyRadar(numbers = BVR.radar) {
  let state = null;     // null, 'search' (it paints you) or 'track' (locked)
  let inside = 0;       // seconds you have been in its cone
  let outside = 0;      // seconds since you were
  let hidden = false;   // you are in its cone but in the notch

  // Where you are from it: { range, seen }. me: { q, p: [north, east, down] }.
  function sight(me, him) {
    const to = [him.north - me.p[0], him.east - me.p[1], -him.altitude - me.p[2]];
    const [w, x, y, z] = me.q;
    const [ahead, right, down] = turn([w, -x, -y, -z], to); // as the jet sees it
    const range = Math.hypot(...to);
    const seen = range <= numbers.range
      && Math.abs(Math.atan2(right, ahead)) * DEG <= numbers.azimuth
      && Math.abs(Math.atan2(down, Math.hypot(ahead, right))) * DEG <= numbers.elevation;
    // In the cone, but flying across it: the ground hides you.
    const beam = seen && notched([me.p[0], me.p[1], -me.p[2]], [him.north, him.east, him.altitude], [him.vn ?? Infinity, him.ve ?? 0, him.vu ?? 0]);
    return { range, seen: seen && !beam, beam };
  }

  return {
    state: () => state,
    notched: () => hidden,
    sees: () => !!state && outside === 0, // it has you on its scope this moment
    reset() {
      state = null;
      inside = outside = 0;
      hidden = false;
    },
    // One physics step. skill: { find, lock } in seconds. Returns the state.
    step(dt, me, him, skill) {
      const { range, seen, beam } = sight(me, him);
      hidden = beam;
      if (seen) {
        inside += dt;
        outside = 0;
        if (inside >= skill.find) state ??= 'search';
        if (state === 'search' && inside >= skill.find + skill.lock && range <= numbers.lockRange) state = 'track';
      } else {
        outside += dt;
        if (state === 'track' && outside > numbers.trackMemory) {
          state = 'search';
          inside = skill.find; // it has to work up to the lock again
        }
        if (beam && state === 'search') inside = Math.min(inside, skill.find); // the lock starts over
        // Notched, it goes on searching where you were: your scope still shows it.
        if (!state || (outside > numbers.memory && !beam)) {
          state = null;
          inside = 0;
        }
      }
      return state;
    },
  };
}
