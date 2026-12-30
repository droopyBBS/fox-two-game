// What the crash replay records of the things that stay: the clock the circling jets fly by and
// which of them were shot down, which ground targets and runway craters there were, and what hung on
// your wings. Read back at any time, in any order. No graphics code.
import { createHistory } from './replay-ring.js';
import { wreckPath } from './replay-wreck.js';
import { createWreck } from './wrecks.js';
import { kills } from './kills.js';
import { sky } from './sky.js';
import { STEP } from './flight.js';
import { clock } from './traffic.js';
import { groundTargets } from './ground-targets.js';
import { enemyRunway } from './enemy-runway.js';
import { loadout } from './loadout.js';
import { TRAFFIC } from '../config/traffic.js';
import { GUN } from '../config/gun.js';
import { WRECK } from '../config/wreck.js';

const LONGEST_FALL = 150; // seconds: no wreck is in the air longer than this

export function createStateLog(timeline, wreckOf = createWreck) {
  const seconds = timeline.track({ size: 1 });
  const row = new Float64Array(1);
  let deaths = [];   // circling jets shot down: { id, jet, died (clock), born (recording), path }
  let made = 0;      // to number them
  let ticking = null; // the circling jets' clock as recorded
  const dead = Array(TRAFFIC.count).fill(null);
  const targets = []; // for each ground target, when it was destroyed (clock seconds, or null)
  const craters = createHistory();
  const stores = createHistory();
  let fighting = false, version = null;

  const clockAt = (t) => (seconds.read(t, row) ? row[0] : clock.seconds);

  return {
    // After each physics step of flight.
    step() {
      const now = timeline.now();
      // The clock moves once a frame and this runs once a physics step: recorded as it is, the
      // circling jets would be replayed in jerks. It is counted on by the step, and set again if it strays.
      ticking = ticking === null || Math.abs(ticking + STEP - clock.seconds) > 0.1 ? clock.seconds : ticking + STEP;
      row[0] = ticking;
      seconds.write(row);
      fighting = sky.fighting();
      for (let i = 0; i < TRAFFIC.count && !fighting; i++) {
        const died = kills.diedAt(i);
        if (died === dead[i]) continue;
        dead[i] = died;
        if (died !== null) deaths.push({ id: made++, jet: i, died, born: now, path: wreckPath(wreckOf(i, died)) });
      }
      if (!targets.length) for (let id = groundTargets.list(clock.seconds).length; id > 0; id--) targets.push(createHistory());
      for (let id = 0; id < targets.length; id++) targets[id].set(now, groundTargets.diedAt(id, clock.seconds));
      craters.set(now, enemyRunway.craters().length);
      if (loadout.version() === version && !stores.empty()) return;
      version = loadout.version();
      stores.set(now, Object.fromEntries(loadout.stations().map((s) => [s.id, { on: loadout.on(s.id), slots: [...loadout.slots(s.id)] }])), version);
    },
    clockAt,
    // Forgets the jets shot down so long before time `from` that they are back in the circle and
    // their fire is out: nothing of them shows in a replay from there on.
    trim(from) {
      const then = clockAt(from);
      deaths = deaths.filter((d) => {
        const age = then - d.died;
        if (age < GUN.respawn || age <= WRECK.ground.burn) return true;
        if (age > WRECK.ground.burn + LONGEST_FALL) return false;
        return !(d.path.at(age).down?.age > WRECK.ground.burn);
      });
    },
    fighting: () => fighting,
    // Was circling jet i out of the sky at clock time s?
    down: (i, s) => deaths.some((d) => d.jet === i && s >= d.died && s < d.died + GUN.respawn),
    // The circling jets' wrecks, as world/replay-jets.js reads the other jets.
    wrecks: {
      list: () => deaths.map((d) => ({ id: d.id, look: 'f16' })),
      read(id, t) {
        const d = deaths.find((x) => x.id === id);
        if (!d || t < d.born) return null;
        const age = clockAt(t) - d.died, w = d.path.at(age);
        return w.down && w.down.age > WRECK.ground.burn ? null : { wreck: w, age };
      },
      wreckOf: (id) => deaths.find((x) => x.id === id),
      mine: () => null,
      hits: () => [],
    },
    // The clock time ground target id had been destroyed by time t, or null if it was whole.
    targetDied: (id, t) => targets[id]?.at(t) ?? null,
    craters: (t) => craters.at(t) ?? 0,
    // What was on the wings at time t: { station: { on, slots } }, or null.
    stores: (t) => stores.at(t) ?? null,
    reset() {
      deaths = [];
      ticking = null;
      dead.fill(null);
      for (const h of targets) h.clear();
      craters.clear();
      stores.clear();
      version = null;
    },
  };
}
