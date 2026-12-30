// A 1v1 fight: the enemy jet and its weapons, what its hits do to you, and who won. Its flying and
// decisions are in sim/bandit.js; your own weapons find it through sim/sky.js.
import * as sim from './sim/flight.js';
import { FIGHT } from './config/fight.js';
import { createBandit, body } from './sim/bandit.js';
import { createDamage } from './sim/damage.js';
import { incoming as closingOn } from './sim/missile-warning.js';
import { isFight, placeFight } from './sim/fight-start.js';
import { sky } from './sim/sky.js';
import { kills } from './sim/kills.js';
import { clock } from './sim/traffic.js';
import { touching } from './sim/hitbox.js';
import { carried, createYourJet } from './sim/your-jet.js';
import { createGun } from './sim/gun.js';
import { createMissiles } from './sim/missile.js';
import { airframe } from './sim/airframe.js';
import { createCountermeasureFlight } from './countermeasure-flight.js';
import { createShotEffects } from './world/shot-effects.js';
import { createMissileView } from './world/missile-view.js';
import { createBanditView } from './world/bandit-view.js';
import { shake } from './ui/vibration.js';
import { booms } from './sim/booms.js';
import { createFightRadar } from './fight-radar.js';
import { createEnemyStores } from './sim/bandit-shot.js';
import { enemyKind } from './sim/enemy-kind.js';
import { ENEMY_JETS } from './config/enemy-jets.js';
import { GUN } from './config/gun.js';
import { ENEMY_LOOKS } from './world/enemy-look.js';
import { liveLayer } from './world/live-layer.js';

export function createFightFlight(world) {
  const bandit = createBandit();
  const mine = createDamage();
  const live = liveLayer(world); // out of sight during the crash replay
  const views = { f16: createBanditView(live) }; // one for each kind of enemy jet, built when first met
  let view = views.f16, kit = ENEMY_JETS.f16; // kit: the jet the enemy flies (config/enemy-jets.js)
  const tracers = createShotEffects(live);
  const missileView = createMissileView(live);
  const counter = createCountermeasureFlight(world); // the enemy's chaff and flares
  const radar = createFightRadar(); // the enemy's, and what your warning scope shows of it
  const bursts = [], hits = []; // since the last frame was drawn

  let where = null;   // the kind of fight, or null
  let enemy = null;   // bandit's body() as of clock time `stamp`
  let stamp = 0;
  let merged = false, closest = Infinity;
  let outcome = null; // 'YOU WON', 'SHOT DOWN' ...
  let after = false;  // the coming restart is the one after your crash or ejection
  let due = false, wait = 0;
  let firing = false;
  const you = createYourJet(mine, () => kit.hits); // all the enemy's weapons can find
  const stores = createEnemyStores();
  const gun = createGun(you.view, () => kit.gun ?? GUN);
  const missiles = createMissiles(you.view, stores);

  const theirs = { now: (seconds) => ({ ...carried(enemy, stamp, seconds), heat: bandit.heat(), shape: kit.balls, look: ENEMY_LOOKS[kit.id] && kit.id }), flares: () => counter.items() };
  const alive = () => !!where && !kills.isDown(0, clock.seconds);

  function end(result) {
    if (!where || outcome) return;
    outcome = result;
    wait = result === 'YOU WON' ? FIGHT.resultDelay : 0;
  }

  // Everything gone, for the circling jets to come back.
  function stop() {
    where = null;
    radar.clear();
    sky.use(null);
    kills.use(null);
    view.clear();
    gun.reset(); // nothing of it left to be recorded on the next flight
    counter.reset();
    tracers.clear();
    missileView.clear();
    bursts.length = hits.length = 0;
  }

  return {
    is: isFight,
    gun,
    decoys: counter.items(),
    lend: (start) => (isFight(start) ? FIGHT.starts[start].lend ?? FIGHT.lend : null),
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
      // Only the radar fight has a choice of enemy jet; the dogfights are against an F-16.
      kit = FIGHT.starts[start].radarMissiles ? enemyKind.get() : ENEMY_JETS.f16;
      view = views[kit.id] ??= createBanditView(live, ENEMY_LOOKS[kit.id]());
      radar.start(start, kit);
      bandit.reset();
      bandit.arm(kit.gun);
      mine.reset();
      gun.reset();
      stores.carry(FIGHT.starts[start].radarMissiles, kit);
      missiles.reset();
      counter.reset(kit.id);
      you.reset();
      you.set(body(aircraft.state), 0.5, [], clock.seconds);
      enemy = body(bandit.aircraft.state);
      stamp = clock.seconds;
      merged = !(FIGHT.mergeHold && start === 'fightMerge');
      closest = Infinity;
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
      const me = body(aircraft.state);
      you.set(me, lever, flares, clock.seconds);
      stamp = clock.seconds;

      const range = Math.hypot(me.north - enemy.north, me.east - enemy.east, me.altitude - enemy.altitude);
      if (!merged && (range < FIGHT.mergeRange || range > closest + 20)) {
        merged = true;
        out.note = "FIGHT'S ON";
      }
      closest = Math.min(closest, range);

      let act = { gun: false, missile: false, flare: false };
      if (alive()) {
        act = bandit.step(dt, me, { incoming, hold: !merged || gone || !!outcome, intel: radar.intel() });
        enemy = body(bandit.aircraft.state);
        if (bandit.aircraft.event === 'crash' || bandit.damage.destroyed()) kills.down(0, clock.seconds);
      }
      const shoot = radar.step(dt, { enemy: alive() ? enemy : null, me: gone ? null : me, flying: missiles.flying(), left: missiles.left(kit.radarMissile), armed: merged && !outcome && !bandit.out() });
      counter.step(dt, act.flare, bandit.aircraft.state, false, false);

      const own = { q: enemy.q, north: enemy.north, east: enemy.east, up: enemy.altitude, vn: enemy.vn, ve: enemy.ve, vu: enemy.vu };
      if (act.missile && alive()) missiles.fire(kit.heat, own, 0);
      if (shoot) missiles.fire(kit.radarMissile, own, 0, radar.holds);
      firing = act.gun && alive() && !gone;
      const shots = gun.step(dt, firing, own, clock.seconds);
      hits.push(...shots.hits);
      bursts.push(...missiles.step(dt, clock.seconds).bursts);

      const felt = you.report(dt, gone);
      if (felt.shake) shake(...felt.shake);
      out.broke = felt.broke;
      out.note = felt.note ?? out.note;

      if (!gone && alive() && touching(you.balls(), { q: enemy.q, north: enemy.north, east: enemy.east, up: enemy.altitude, shape: kit.balls })) {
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
    // For the crash replay's recording (sim/replay-others.js), or null out of a fight.
    snapshot() {
      if (!where) return null;
      const jet = { id: 0, look: kit.id, state: bandit.aircraft.state, alive: alive(), burner: bandit.burner(), firing, stage: bandit.damage.stage(), gear: 0 };
      return { jets: [jet], missiles: missiles.flying(), stage: mine.stage(), hits: you.hits(), struckBy: you.struckBy(), shooter: 0, fight: true };
    },
    // For the warning sound: one of the enemy's missiles is closing on you.
    warning: () => !!where && !!you.body() && closingOn(missiles.flying(), you.body()),
    // You are out of it: crashed or ejected.
    lost(how) { if (!due) end(how); },
    // Once a frame.
    draw(dt, aircraft) {
      if (where) {
        view.update(dt, { state: bandit.aircraft.state, alive: alive(), burner: bandit.burner(), firing, stage: bandit.damage.stage() }, aircraft && { state: aircraft.state, stage: mine.stage() });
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
