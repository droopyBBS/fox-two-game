// A mission's goal: what is left to do, and whether it ended in success or failure. Strike and return:
// both of the enemy base's jet shelters destroyed, then a landing on the home runway. It fails on a
// crash or an ejection, or on landing with a shelter standing and no bombs left. No graphics code.
import { MISSIONS, MISSION as M } from '../config/missions.js';
import { ENEMY_BASE as B } from '../config/enemy-base.js';
import { F16 } from '../config/f16.js';
import { enemyBase } from './enemy-base.js';
import { loadout } from './loadout.js';
import { scoreMission } from './mission-score.js';

export const isMission = (where) => Object.hasOwn(MISSIONS, where);

const done = { win: true, title: 'MISSION COMPLETE', reason: 'Both shelters destroyed, and you are home.' };
const failed = (reason) => ({ win: false, title: 'MISSION FAILED', reason });
const LOST = { 'YOU CRASHED': 'You crashed.', EJECTED: 'You ejected.', 'SHOT DOWN': 'You were shot down.', COLLISION: 'You hit another jet.' };

export function createMissionGoal({ base = enemyBase, bombs = () => loadout.count('gbu12') } = {}) {
  let id = null, run = 0;         // the mission being flown, and which try (a new one each restart)
  let aloft = 0, flown = false;
  let outcome = null, wait = 0;   // this try's result, and the time left before it is shown
  let due = false, last = null;   // a result waiting to be shown
  let after = false;              // the coming restart follows your crash or ejection
  let standing = B.hangars.length;
  let elapsed = 0, lastUp = 0, sinking = 0, grounded = true; // for the score: time, and the touchdown
  let sink = null, carried = 0;
  let dry = 0, near = false;      // seconds out of bombs with work left; close to the target

  // landed: it ended with a touchdown, which scores. finished: and at home, so the time does too.
  const tally = ({ home = false, landed = false, finished = false }) => scoreMission({
    flown, home, sink: landed ? sink : null, used: Math.max(0, carried - bombs()),
    down: B.hangars.map((_, i) => base.hangarDown(i)),
    seconds: finished ? elapsed : null,
  });

  function end(result, delay, how = {}) {
    outcome = last = { ...result, score: tally(how) };
    wait = delay;
    due = false;
  }

  return {
    // Every restart. where: the start.
    reset(where) {
      const unseen = after ? last : null; // a start picked by hand drops the old result
      after = false;
      id = isMission(where) ? where : null;
      run++;
      aloft = 0;
      flown = false;
      outcome = null;
      wait = 0;
      last = id ? unseen : null;
      due = !!last;
      standing = B.hangars.length;
      dry = 0;
      near = false;
      elapsed = sinking = carried = 0;
      grounded = true;
      sink = null;
    },
    // One physics step. me: { north, east }. speed: over the ground, m/s. gone: crashed or ejected.
    // Returns a line for the pilot or null.
    step(dt, { me, up = 0, onGround, speed, gone = false }) {
      if (!id) return null;
      if (gone) { // a bomb already on its way still counts
        if (outcome && !outcome.win) Object.assign(outcome.score, tally({}));
        return null;
      }
      carried = Math.max(carried, bombs());
      if (aloft > 0) elapsed += dt;
      if (!onGround) sinking = (lastUp - up) / dt;
      else if (!grounded && flown && !outcome) sink = Math.max(sink ?? 0, sinking, 0);
      grounded = onGround;
      lastUp = up;
      if (wait > 0 && (wait -= dt) <= 0) due = true;
      let note = null;
      const left = B.hangars.filter((_, i) => !base.hangarDown(i)).length;
      if (left < standing) note = left ? `SHELTER DOWN: ${left} TO GO` : 'BOTH SHELTERS DOWN: GO HOME AND LAND';
      standing = left;
      const { aim, attackRange } = MISSIONS[id];
      near = left > 0 && Math.hypot(me.north - aim.north, me.east - aim.east) < attackRange;
      if (!left || bombs() || onGround || !flown) dry = 0;
      else if (dry < M.bombWait && (dry += dt) >= M.bombWait) note ??= 'NO BOMBS LEFT: USE THE GUN, OR LAND';
      if (!onGround && (aloft += dt) >= M.airborne) flown = true;
      if (outcome || !flown || !onGround || speed > M.slowedTo) return note;
      const { south, north, halfWidth } = F16.runway;
      const home = me.north >= south && me.north <= north && Math.abs(me.east) <= halfWidth;
      if (!left && home) end(done, M.resultDelay, { home, landed: true, finished: true });
      else if (left && !bombs()) end(failed('You landed with a shelter still standing and no bombs left.'), M.resultDelay, { home, landed: true });
      return note;
    },
    // You are out of it. how: as opponents.js says it.
    lost(how) {
      if (!id || (outcome && wait <= 0)) return; // the result has been shown already
      end(failed(LOST[how] ?? how), 0);
    },
    over() { after = true; },
    // The result { win, title, reason, score }, once, when it is time to show it; else null.
    takeResult() {
      if (!due) return null;
      due = false;
      const result = last;
      last = null;
      return result;
    },
    // For the briefing: null, or { id, run, flown, near }.
    now: () => (id ? { id, run, flown, near } : null),
  };
}
