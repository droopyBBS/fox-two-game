// What the helper captions say about missiles: yours, and those coming at you. Each thing once for each
// missile. No graphics code.
import { helper } from './helper-calls.js';

// M: its entry in config/missile.js. Only a radar missile is called: nothing warns of a heat one.
export const launched = (mine, M) => { if (!mine && (M.active || M.semiActive)) helper.say('ENEMY LAUNCH'); };

// After each step of each missile. struck: it reached its jet. ended: it is gone. range: metres to the
// jet now, or null (nothing to compare with). coasting: its motor is out and no decoy has it.
export function watch(m, M, { mine, struck, ended, range, coasting }) {
  if (struck) { m.over = true; return; }
  if (m.over) return;
  if (m.active && !m.toldActive) {
    m.toldActive = true;
    helper.say(mine ? 'YOUR MISSILE ACTIVE' : 'ENEMY MISSILE ACTIVE');
  }
  const opening = coasting && range !== null && m.range !== undefined && range > m.range; // it cannot catch up
  m.range = range ?? undefined;
  // Yours: the moment it has nothing to steer for. Theirs: only once it can no longer get you.
  const gone = ended || opening || (mine ? m.lost : m.target === null && !m.lure);
  if (gone) {
    m.over = true;
    if (mine) helper.say('YOUR MISSILE LOST');
    else if (M.active || M.semiActive) helper.say('MISSILE DEFEATED'); // nothing warned you of a heat one
  }
}
