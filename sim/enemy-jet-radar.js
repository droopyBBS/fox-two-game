// One enemy area jet's radar and radar missiles: hills hide you from it, what your warning scope hears
// of it, and when it shoots. No graphics code.
import { BVR, AREA_JETS as A, RWR } from '../config/bvr.js';
import { MISSILES } from '../config/missile.js';
import { createEnemyRadar } from './enemy-radar.js';
import { createShooter } from './bandit-shot.js';
import { closing, radarGuided } from './missile-warning.js';
import { inSight } from './line-of-sight.js';
import { skill } from './bandit-pilot.js';
import { helper } from './helper-calls.js';
import { STEP } from './flight.js';

const NOWHERE = 1e9; // behind a hill is as good as this far away

// k: which jet (0 or 1), for its own place on the beat of looks (the defences take the odd steps).
export function createJetRadar(id, k = 0) {
  const radar = createEnemyRadar();
  const shooter = createShooter();
  const first = (1.5 + 12 * k) * STEP;
  let there = false, clear = true, wait = first;

  return {
    // For its missiles (sim/missile.js): the radar still has you.
    holds: () => there && radar.state() === 'track',
    state: radar.state,
    reset() {
      radar.reset();
      shooter.reset();
      there = false;
      clear = true;
      wait = first;
    },
    // One physics step. enemy: its body(), or null when it is not flying. me: yours, or null. flying:
    // its missiles. left: radar missiles it has. Returns { shoot, threats } (for sim/rwr.js).
    step(dt, { enemy, me, flying, left, armed }) {
      there = !!enemy && !!me;
      const was = radar.state();
      let state = null;
      const look = (wait -= dt) <= 0; // the beat runs on even while it is not flying
      if (look) wait += A.look;
      if (there) {
        if (look) {
          clear = inSight([enemy.north, enemy.east, enemy.altitude], [me.north, me.east, me.altitude]);
        }
        state = radar.step(dt, enemy, clear ? me : { ...me, north: NOWHERE }, BVR.radar.skills[skill.name()]);
        if (was === 'track' && state === 'search' && radar.notched()) helper.say('ENEMY RADAR NOTCHED');
      } else radar.reset();
      const missiles = me ? flying.filter((m) => radarGuided(m.type) && m.target !== null) : [];
      const inAir = missiles.filter((m) => m.supported && closing(m, me)).length;
      let shoot = false;
      if (there) {
        const S = A.skills[skill.name()];
        const away = me.vn * (me.north - enemy.north) + me.ve * (me.east - enemy.east) > 0;
        shoot = shooter.step(dt, { enemy, me, locked: state === 'track', inAir, left, armed }, away ? { ...S, range: S.range * A.rear } : S);
      }
      const guided = missiles.filter((m) => m.supported && (MISSILES[m.type].semiActive || RWR.datalinkLaunch));
      const shot = Math.max(0, ...guided.map((m) => m.id));
      const threats = state ? [{ id, label: A.label, state: guided.length ? 'launch' : state, shot, north: enemy.north, east: enemy.east, altitude: enemy.altitude }] : [];
      return { shoot, threats };
    },
  };
}
