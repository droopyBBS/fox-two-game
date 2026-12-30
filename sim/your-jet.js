// Your jet as an enemy's weapons find it, and what their hits do to it: used by the 1v1 fight
// (fight-flight.js) and the enemy area (sim/enemy-jets.js). No graphics code.
import { PLAYER_HITBOX } from '../config/hitbox.js';
import { balls } from './hitbox.js';

const DAMAGE_NOTES = ['HIT', 'HIT: ENGINE DAMAGE', 'HIT: FLIGHT CONTROLS DAMAGED', 'ON FIRE: EJECT', ''];

// A jet's place at this time of the jets' clock, carried on from the last step (at time stamp).
export function carried(b, stamp, seconds) {
  const t = seconds - stamp;
  return { ...b, north: b.north + b.vn * t, east: b.east + b.ve * t, altitude: b.altitude + b.vu * t, up: b.altitude + b.vu * t };
}

// damage: your jet's (sim/damage.js). hits: how many rounds one of its hits counts for.
export function createYourJet(damage, hits = () => 1) {
  let me = null, heat = 'mil', flares = [], stamp = 0;
  let hurt = null; // what hit you on this step: 'round' or 'missile'
  let stage = 0, soundGap = 0;
  let taken = 0, struckBy = null; // hits this flight; the missile's number, if the last one was a missile

  return {
    // The only thing an enemy's gun and missiles can find.
    view: {
      count: () => 1,
      at: (i, seconds) => ({ ...carried(me, stamp, seconds), heat }),
      isDown: () => damage.destroyed(),
      hit(i, seconds, points, info) {
        if (damage.destroyed()) return false;
        taken++;
        struckBy = info?.missile ? info.id : null;
        if (info?.missile) { damage.missile(); hurt = 'missile'; }
        else { for (let n = 0; n < hits(); n++) damage.round(); hurt ??= 'round'; }
        return damage.destroyed();
      },
      flares: () => flares,
      list: () => (damage.destroyed() ? [] : [{ i: 0, at: me, balls: balls(me.q, me.north, me.east, me.altitude, PLAYER_HITBOX.balls) }]),
    },
    reset() { hurt = struckBy = null; stage = soundGap = taken = 0; flares = []; },
    hits: () => taken,
    struckBy: () => struckBy,
    // Where you are on this step (bandit's body()), your throttle lever and your flares in the air.
    set(body, lever, thrown, seconds) {
      me = body;
      heat = lever > 0.8 ? 'ab' : lever < 0.1 ? 'idle' : 'mil';
      flares = thrown;
      stamp = seconds;
    },
    body: () => me,
    balls: () => ({ q: me.q, north: me.north, east: me.east, up: me.altitude, shape: PLAYER_HITBOX.balls }),
    // After the enemy's weapons have moved. Returns { note, broke, shake: [seconds, strength] or null }.
    report(dt, gone) {
      const out = { note: null, broke: null, shake: null };
      soundGap -= dt;
      damage.step(dt);
      if (hurt && !gone) {
        const missile = hurt === 'missile';
        out.shake = missile ? [0.7, 4] : [0.2, 2];
        if (missile || soundGap <= 0) { out.broke = missile ? 'wing' : 'gear'; soundGap = 0.8; }
        out.note = DAMAGE_NOTES[damage.stage()] || null;
      } else if (damage.stage() > stage) out.note = DAMAGE_NOTES[damage.stage()] || null;
      stage = damage.stage();
      hurt = null;
      return out;
    },
  };
}
