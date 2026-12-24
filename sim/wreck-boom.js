// When the boom of a wreck striking the land or sea reaches you, and how loud it is by then.
// north, east, up in metres; seconds is the circling jets' clock, so it waits while paused.
// No graphics or sound code: audio/wreck-boom-sound.js plays it.
import { WRECK } from '../config/wreck.js';

export function createWreckBooms() {
  const B = WRECK.boom;
  const coming = []; // { due, level, water }

  return {
    // wreck: from sim/wrecks.js, just struck. ears: [north, east, up] of the pilot.
    add(wreck, ears, seconds) {
      const far = Math.hypot(wreck.n - ears[0], wreck.e - ears[1], wreck.u - ears[2]);
      coming.push({
        due: seconds + Math.min(B.longest, far / B.speedOfSound),
        level: Math.max(B.quietest, B.near / (B.near + far)),
        water: wreck.down.water,
      });
    },
    // The loudest boom that has arrived since the last call, { level 0..1, water }, or null.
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
