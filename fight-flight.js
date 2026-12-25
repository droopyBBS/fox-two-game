// A 1v1 fight: the enemy jet and its weapons, what its hits do to you, and who won. Its flying and
// decisions are in sim/bandit.js; your own weapons find it through sim/sky.js.
import * as sim from './sim/flight.js';
import { FIGHT } from './config/fight.js';
import { PLAYER_HITBOX } from './config/hitbox.js';
import { createBandit, body } from './sim/bandit.js';
import { createDamage } from './sim/damage.js';
import { incoming as closingOn } from './sim/missile-warning.js';
import { isFight, placeFight } from './sim/fight-start.js';
import { sky } from './sim/sky.js';
import { kills } from './sim/kills.js';
import { clock } from './sim/traffic.js';
import { balls, touching } from './sim/hitbox.js';
import { createGun } from './sim/gun.js';
import { createMissiles } from './sim/missile.js';
import { airframe } from './sim/airframe.js';
import { createCountermeasureFlight } from './countermeasure-flight.js';
import { createShotEffects } from './world/shot-effects.js';
import { createMissileView } from './world/missile-view.js';
import { createBanditView } from './world/bandit-view.js';
import { shake } from './ui/vibration.js';
import { booms } from './sim/booms.js';

const DAMAGE_NOTES = ['HIT', 'HIT: ENGINE DAMAGE', 'HIT: FLIGHT CONTROLS DAMAGED', 'ON FIRE: EJECT', ''];

export function createFightFlight(world) {
  const bandit = createBandit();
  const mine = createDamage();
  const view = createBanditView(world);
  const tracers = createShotEffects(world);
  const missileView = createMissileView(world);
  const counter = createCountermeasureFlight(world); // the enemy's chaff and flares
  const bursts = [], hits = []; // since the last frame was drawn

  let where = null;   // the kind of fight, or null
  let enemy = null;   // bandit's body() as of clock time `stamp`
  let me = null, myHeat = 'mil', stamp = 0;
  let myFlares = [];
  let merged = false, closest = Infinity;
  let outcome = null; // 'YOU WON', 'SHOT DOWN' ...
  let after = false;  // the coming restart is the one after your crash or ejection
  let due = false, wait = 0;
  let hurt = null;    // what the enemy did to you on this step: 'round' or 'missile'
  let stage = 0, soundGap = 0, firing = false;

  // A jet's place at this time of the jets' clock, carried on from the last step.
  const carried = (b, seconds) => {
    const t = seconds - stamp;
    return { ...b, north: b.north + b.vn * t, east: b.east + b.ve * t, altitude: b.altitude + b.vu * t, up: b.altitude + b.vu * t };
  };
  // You, as the only thing the enemy's weapons can find.
  const you = {
    count: () => 1,
    at: (i, seconds) => ({ ...carried(me, seconds), heat: myHeat }),
    isDown: () => mine.destroyed(),
    hit(i, seconds, damage, info) {
      if (mine.destroyed()) return false;
      if (info?.missile) { mine.missile(); hurt = 'missile'; }
      else { mine.round(); hurt ??= 'round'; }
      return mine.destroyed();
    },
    flares: () => myFlares,
    list: () => (mine.destroyed() ? [] : [{ i: 0, at: me, balls: balls(me.q, me.north, me.east, me.altitude) }]),
  };
  let rails = 0;
  const stores = {
    take() { if (!rails) return null; rails--; return { at: [0, rails % 2 ? 4.7 : -4.7, 0.5] }; },
    count: () => rails,
    rearm() { rails = FIGHT.missiles; },
  };
  const gun = createGun(you);
  const missiles = createMissiles(you, stores);

  const theirs = { now: (seconds) => ({ ...carried(enemy, seconds), heat: bandit.heat() }), flares: () => counter.items() };
  const alive = () => !!where && !kills.isDown(0, clock.seconds);

  function end(result) {
    if (!where || outcome) return;
    outcome = result;
    wait = result === 'YOU WON' ? FIGHT.resultDelay : 0;
  }

  // Everything gone, for the circling jets to come back.
  function stop() {
    where = null;
    sky.use(null);
    kills.use(null);
    view.clear();
    tracers.clear();
    missileView.clear();
    bursts.length = hits.length = 0;
  }

  return {
    is: isFight,
    lend: (start) => (isFight(start) ? FIGHT.lend : null),
    // Puts both jets in their places. Called before reset().
    place(aircraft, start) { placeFight(aircraft, bandit.aircraft, start); },
    canFly: (start) => !isFight(start) || airframe() === FIGHT.jet,
    // The next restart follows your crash or ejection, so it brings the result up.
    over() { after = true; },
    // Every restart. Returns a line for the pilot or null.
    reset(aircraft, start) {
      const unseen = after ? outcome : null; // a start picked by hand drops the old result
      after = false;
      stop();
      outcome = null;
      due = false;
      if (!isFight(start)) return null;
      where = start;
      bandit.reset();
      mine.reset();
      gun.reset();
      missiles.reset();
      counter.reset();
      me = body(aircraft.state);
      enemy = body(bandit.aircraft.state);
      stamp = clock.seconds;
      merged = !(FIGHT.mergeHold && start === 'fightMerge');
      closest = Infinity;
      hurt = null;
      stage = soundGap = 0;
      firing = false;
      sky.use(theirs);
      kills.use((points, info) => {
        if (info?.missile) bandit.damage.missile(); else bandit.damage.round();
        return bandit.damage.destroyed();
      });
      if (unseen && unseen !== 'OVER') { outcome = unseen; due = true; }
      return merged ? "FIGHT'S ON" : 'WEAPONS HOT AFTER YOU PASS';
    },
    fighting: () => !!where,
    holding: () => !!where && !merged, // your weapons wait for the merge too
    // Your stick and engine, less what damage takes away.
    limit(input) {
      if (!where) return input;
      const c = mine.controls();
      return { ...input, pitch: input.pitch * c, roll: input.roll * c, yaw: input.yaw * c, engine: input.engine * mine.engine() };
    },
    // One physics step, after yours. lever: your throttle. flares: yours in the air. incoming: your
    // newest missile in flight. gone: you have ejected or crashed, so the enemy just flies on.
    // Returns { note, broke, destroyed }.
    step(dt, aircraft, { lever = 0.8, flares = [], incoming = null, gone = false } = {}) {
      const out = { note: null, broke: null, destroyed: false };
      if (!where) return out;
      me = body(aircraft.state);
      myHeat = lever > 0.8 ? 'ab' : lever < 0.1 ? 'idle' : 'mil';
      myFlares = flares;
      stamp = clock.seconds;
      soundGap -= dt;

      const range = Math.hypot(me.north - enemy.north, me.east - enemy.east, me.altitude - enemy.altitude);
      if (!merged && (range < FIGHT.mergeRange || range > closest + 20)) {
        merged = true;
        out.note = "FIGHT'S ON";
      }
      closest = Math.min(closest, range);

      let act = { gun: false, missile: false, flare: false };
      if (alive()) {
        act = bandit.step(dt, me, { incoming, hold: !merged || gone || !!outcome });
        enemy = body(bandit.aircraft.state);
        if (bandit.aircraft.event === 'crash' || bandit.damage.destroyed()) kills.down(0, clock.seconds);
      }
      counter.step(dt, act.flare, bandit.aircraft.state, false, false);

      const own = { q: enemy.q, north: enemy.north, east: enemy.east, up: enemy.altitude, vn: enemy.vn, ve: enemy.ve, vu: enemy.vu };
      if (act.missile && alive()) missiles.fire('aim9', own, 0);
      firing = act.gun && alive() && !gone;
      const shots = gun.step(dt, firing, own, clock.seconds);
      hits.push(...shots.hits);
      bursts.push(...missiles.step(dt, clock.seconds).bursts);

      mine.step(dt);
      if (hurt && !gone) {
        const missile = hurt === 'missile';
        shake(missile ? 0.7 : 0.2, missile ? 4 : 2);
        if (missile || soundGap <= 0) { out.broke = missile ? 'wing' : 'gear'; soundGap = 0.8; }
        out.note = DAMAGE_NOTES[mine.stage()] || null;
      } else if (mine.stage() > stage) out.note = DAMAGE_NOTES[mine.stage()] || null;
      stage = mine.stage();
      hurt = null;

      if (!gone && alive() && touching({ q: me.q, north: me.north, east: me.east, up: me.altitude, shape: PLAYER_HITBOX.balls }, { q: enemy.q, north: enemy.north, east: enemy.east, up: enemy.altitude })) {
        kills.down(0, clock.seconds);
        end('COLLISION');
        out.destroyed = true;
      }
      if (!gone && mine.destroyed()) {
        end(alive() ? 'SHOT DOWN' : 'DRAW');
        out.destroyed = true;
      }
      if (!gone && !alive()) end('YOU WON');
      if (outcome === 'YOU WON' && !due && !gone && (wait -= dt) <= 0) due = true;
      return out;
    },
    // For the warning sound: one of the enemy's missiles is closing on you.
    warning: () => !!where && !!me && closingOn(missiles.flying(), me),
    // You are out of it: crashed or ejected.
    lost(how) { if (!due) end(how); },
    // Once a frame.
    draw(dt, aircraft) {
      if (where) {
        view.update(dt, { state: bandit.aircraft.state, alive: alive(), burner: bandit.burner(), firing, stage: bandit.damage.stage() }, { state: aircraft.state, stage: mine.stage() });
        tracers.update(dt, gun.bullets(), { hits });
        hits.length = 0;
        missileView.update(dt, missiles.flying(), bursts);
        const ears = [world.position.z, -world.position.x, -world.position.y]; // the pilot, even after ejecting
        for (const at of bursts) booms.add('missile', at, ears, clock.seconds); // weapon-flight.js plays them
        bursts.length = 0;
      }
      counter.draw(dt);
    },
    pose(t) { view.pose(alive(), bandit.previous, bandit.aircraft.state, t); },
    // The result, once, when it is time to show it; else null.
    takeResult() {
      if (!due || !outcome) return null;
      due = false;
      const result = outcome;
      outcome = 'OVER'; // nothing more can change it
      return result;
    },
  };
}
