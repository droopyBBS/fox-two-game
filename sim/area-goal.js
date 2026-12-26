// What it takes to win the enemy area: both jets, every defence, both hangars and the runway. Says how
// far you are as things fall, "AREA CLEAR" at the end, and on the Enemy territory start brings up the
// result, as a fight does. No graphics code.
import { AREA_GOAL as G, ENEMY_BASE as B } from '../config/enemy-base.js';
import { enemyBase } from './enemy-base.js';
import { loadout } from './loadout.js';

export function createAreaGoal({ base = enemyBase, jetsDown, bombs = () => loadout.count('gbu12') }) {
  let live = false, ours = false; // the area is there; this is the Enemy territory start
  let outcome = null;             // this flight's: 'AREA CLEAR', 'SHOT DOWN' ...
  let due = false, wait = 0;      // the result is waiting to be shown
  let after = false, last = null; // the coming restart follows your crash; the result it brings along
  let queue = [], cool = 0;       // notes still to say
  let had = false, without = 0, reminded = false;
  let seen = { jets: 0, defences: 0, hangars: 0, runway: 0 };

  const count = () => ({
    jets: jetsDown(),
    defences: base.defences().filter((d) => d.down).length,
    hangars: B.hangars.filter((_, i) => base.hangarDown(i)).length,
    runway: base.runwayDown() ? 1 : 0,
  });

  // A line for each thing that has fallen since the last look.
  function progress(now) {
    const jets = B.hangars.length, defences = base.defences().length;
    // Both jets down is said by the jets themselves (sim/enemy-jets.js).
    if (now.jets > seen.jets && now.jets < jets) queue.push(`JET DOWN ${now.jets} OF ${jets}`);
    if (now.defences > seen.defences) queue.push(now.defences < defences ? `DEFENCES LEFT ${defences - now.defences}` : 'ALL DEFENCES DOWN');
    if (now.hangars > seen.hangars) queue.push(now.hangars < B.hangars.length ? `HANGAR DOWN ${now.hangars} OF ${B.hangars.length}` : 'BOTH HANGARS DOWN');
    if (now.runway > seen.runway) queue.push('RUNWAY CUT');
    seen = now;
    return now.jets === jets && now.defences === defences && now.hangars === B.hangars.length && !!now.runway;
  }

  // Once, when the runway is whole and there is nothing left to cut it with. The wait lets the last
  // bomb land first.
  function remind(dt, near) {
    const left = bombs();
    if (left) had = true;
    // On the Enemy territory start with none, the start has already said so (opponents.js).
    if (reminded || left || base.runwayDown() || !(had || (near && !ours))) { without = 0; return; }
    if ((without += dt) < (had ? G.bombWait : 0)) return;
    reminded = true;
    queue.push('NO GBU-12 LEFT: RUNWAY NOT CUT');
  }

  return {
    // Every restart. where: the start. there: the area is on this flight.
    reset(where, there) {
      const unseen = after ? last : null; // a start picked by hand drops the old result
      after = false;
      live = there;
      ours = where === 'enemy';
      outcome = null;
      last = ours ? unseen : null;
      due = !!last;
      wait = 0;
      queue = [];
      cool = without = 0;
      had = reminded = false;
      seen = { jets: 0, defences: 0, hangars: 0, runway: 0 };
    },
    // One physics step. me: your { north, east }. gone: crashed or ejected. quiet: something else is
    // being said on this step. Returns a note or null.
    step(dt, { me, gone = false, quiet = false }) {
      if (!live) return null;
      if (wait > 0 && (wait -= dt) <= 0 && !gone) { due = true; last = outcome; }
      if (!gone) {
        const cleared = progress(count());
        if (cleared && !outcome) {
          outcome = 'AREA CLEAR';
          queue.push(outcome);
          if (ours) { wait = G.resultDelay; last = null; }
        }
        remind(dt, Math.hypot(me.north - B.north, me.east - B.east) < B.wakeRange);
      }
      cool -= dt;
      if (quiet) cool = Math.max(cool, G.noteGap); // give that line its time before the next of these
      if (quiet || cool > 0 || !queue.length) return null;
      cool = G.noteGap;
      return queue.shift();
    },
    // You are out of it: shot down, crashed or ejected.
    lost(how) {
      if (!ours || (outcome && outcome !== 'AREA CLEAR')) return;
      if (!outcome) outcome = how;
      else if (wait <= 0) return; // the win has been shown
      wait = 0;
      last = outcome;
    },
    // The next restart follows your crash or ejection, so it brings the result up.
    over() { after = true; },
    // The result, once, when it is time to show it; else null.
    takeResult() {
      if (!due) return null;
      due = false;
      const result = last;
      last = null;
      return result;
    },
  };
}
