// When an explosion's boom reaches you, and how loud it is by then. Places are [north, east, up] in
// metres; seconds is the circling jets' clock, so it waits while paused.
// No graphics or sound code: audio/wreck-boom-sound.js plays it.
import { BOOM } from '../config/booms.js';
import { heightAt, inSea } from './terrain.js';

// The share of an explosion's loudness left after this many metres.
export const loudnessAt = (metres) => Math.max(BOOM.quietest, BOOM.near / (BOOM.near + metres));

// At the sea's surface; not up in the air over it, nor on a carrier's deck.
export const onWater = (at) => at[2] < 2 && inSea(at[0], at[1]) && heightAt(at[0], at[1]) < 1;

export function createBooms() {
  const coming = []; // { due, level, water }

  return {
    // kind: a name in BOOM.kinds. at: where it went off. ears: where the pilot is.
    add(kind, at, ears, seconds) {
      const { loud, longest } = BOOM.kinds[kind];
      const far = Math.hypot(at[0] - ears[0], at[1] - ears[1], at[2] - ears[2]);
      coming.push({
        due: seconds + Math.min(longest, far / BOOM.speedOfSound),
        level: loud * loudnessAt(far),
        water: onWater(at),
      });
    },
    // The loudest boom that has arrived since the last call, { level, water }, or null.
    take(seconds) {
      let heard = null;
      for (let i = coming.length - 1; i >= 0; i--) {
        if (coming[i].due > seconds) continue;
        const [{ level, water }] = coming.splice(i, 1);
        if (!heard || level > heard.level) heard = { level, water };
      }
      return heard;
    },
    clear() { coming.length = 0; },
  };
}

export const booms = createBooms(); // the game's one queue
