// Connects a fight to the radars: the enemy's radar and radar missiles report to your warning receiver,
// its radar says when it shoots one and holds it for the missile, and a long-range start opens your own
// radar far enough out. No graphics code.
import { BVR, RWR } from './config/bvr.js';
import { ENEMY_JETS } from './config/enemy-jets.js';
import { MISSILES } from './config/missile.js';
import { FIGHT } from './config/fight.js';
import { createEnemyRadar } from './sim/enemy-radar.js';
import { radarRequest } from './sim/radar.js';
import { rwr } from './sim/rwr.js';
import { helper } from './sim/helper-calls.js';
import { skill } from './sim/bandit-pilot.js';
import { createShooter } from './sim/bandit-shot.js';
import { yourLock } from './sim/bandit-bvr.js';
import { closing, radarGuided } from './sim/missile-warning.js';

export function createFightRadar() {
  const radars = {}; // one for each kind of enemy jet (config/enemy-jets.js)
  let jet = ENEMY_JETS.f16;
  let radar = (radars.f16 = createEnemyRadar(jet.radar));
  const shooter = createShooter();
  let there = false; // the enemy and you are both still flying
  let long = false;  // a long-range fight: the enemy flies it as one (sim/bandit-bvr.js)
  let support = 0, stock = 0; // its missiles that still need the lock, and those it still has
  return {
    // For the enemy's missiles (sim/missile.js): its radar still has you.
    holds: () => there && radar.state() === 'track',
    // Every restart: the scope empties.
    clear() {
      radar.reset();
      shooter.reset();
      there = long = false;
      support = stock = 0;
      yourLock.id = null;
      rwr.clear();
      helper.clear();
      radarRequest.range = null;
    },
    // A fight has started. enemy: the jet it flies.
    start(kind, enemy = ENEMY_JETS.f16) {
      jet = enemy;
      radar = radars[jet.id] ??= createEnemyRadar(jet.radar);
      radar.reset();
      radarRequest.range = FIGHT.starts[kind].radarRange ?? null;
      long = !!FIGHT.starts[kind].radarMissiles;
      stock = FIGHT.starts[kind].radarMissiles ?? 0;
    },
    // What the enemy pilot has to go on (sim/bandit.js), or null in a dogfight.
    intel: () => (long ? { sees: radar.sees(), locked: yourLock.id === 0, support, left: stock } : null),
    // One physics step. enemy: its body() (sim/bandit.js), or null when it is gone. me: yours, or null
    // when you are. flying: its missiles. left: radar missiles it still has. armed: it may shoot.
    // Returns true when it shoots a radar missile.
    step(dt, { enemy, me, flying = [], left = 0, armed = true }) {
      there = !!enemy && !!me;
      const was = radar.state();
      const state = there ? radar.step(dt, enemy, me, jet.radar.skills[skill.name()]) : null;
      if (was === 'track' && state === 'search' && radar.notched()) helper.say('ENEMY RADAR NOTCHED');
      if (!there) radar.reset();
      const missiles = me ? flying.filter((m) => radarGuided(m.type) && m.target !== null) : [];
      const inAir = missiles.filter((m) => (m.supported || m.found) && closing(m, me)).length;
      // A semi-active missile that has gone by needs no more holding.
      const needs = (m) => m.supported && !m.active && !(MISSILES[m.type].semiActive && m.age >= 5 && !closing(m, me));
      support = missiles.filter(needs).length;
      stock = left;
      const shoot = there && shooter.step(dt, { enemy, me, missile: MISSILES[jet.radarMissile], locked: state === 'track', inAir, left, armed }, jet.shot[skill.name()]);
      // What your warning scope shows: its radar (guiding, while a missile needs it), and each missile
      // whose own seeker is on. One that has lost the link shows nothing until then.
      const guided = missiles.filter((m) => needs(m) && (MISSILES[m.type].semiActive || RWR.datalinkLaunch));
      const shot = Math.max(0, ...guided.map((m) => m.id)); // ids only rise: a new one is a new launch
      const threats = state ? [{ id: 'bandit', label: jet.radar.label, state: guided.length ? 'launch' : state, shot, north: enemy.north, east: enemy.east, altitude: enemy.altitude }] : [];
      for (const m of missiles) {
        if (m.active && closing(m, me)) threats.push({ id: m.id, label: 'M', state: 'missile', north: m.n, east: m.e, altitude: m.u });
      }
      rwr.report('fight', threats);
      return shoot;
    },
  };
}
