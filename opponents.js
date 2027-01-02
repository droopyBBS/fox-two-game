// Everything that fights you, behind one face for flight-loop.js: the 1v1 fight (fight-flight.js)
// and the enemy area (enemy-flight.js, and its guns and missiles on the ground, enemy-defence-flight.js).
// Only one of the two is there on any flight.
import { F16 } from './config/f16.js';
import { N, E, ALT, U, V, W } from './sim/flight.js';
import { ENEMY_BASE } from './config/enemy-base.js';
import { SCRAMBLE } from './config/scramble.js';
import { placeLevel } from './sim/fight-start.js';
import { trueFromCalibrated } from './sim/atmosphere.js';
import { airframe } from './sim/airframe.js';
import { loadout } from './sim/loadout.js';
import { createFightFlight } from './fight-flight.js';
import { createEnemyFlight } from './enemy-flight.js';
import { createDefenceFlight } from './enemy-defence-flight.js';
import { createAreaGoal } from './sim/area-goal.js';
import { createMissionGoal, isMission } from './sim/mission.js';
import { MISSIONS } from './config/missions.js';
import { tgp } from './sim/tgp.js';
import { fightsBack } from './sim/enemy-jets.js';
import { sky } from './sim/sky.js';
import { NOTCH } from './config/bvr.js';

const NO_BOMBS = 'NO BOMBS: PICK GBU-12 ON THE LOADOUT PAGE';

export function createOpponents(world, base) {
  const fight = createFightFlight(world);
  const area = createEnemyFlight(world, base);
  const ground = createDefenceFlight(world, area.jets);
  const goal = createAreaGoal({ jetsDown: area.jets.jetsDown }); // winning the area, and its result
  const mission = createMissionGoal({ base });
  let noteFor = 3000; // ms the start's note stays up

  return {
    ...fight,
    is: (where) => fight.is(where) || where === 'enemy',
    // A line saying why this start cannot be flown in the jet picked now, or null.
    refuses(where) {
      if (!fight.canFly(where)) return 'FIGHTS ARE F-16 ONLY FOR NOW';
      if (isMission(where) && airframe() !== MISSIONS[where].jet) return 'MISSIONS ARE F-16 ONLY FOR NOW';
      return where === 'enemy' && !SCRAMBLE.jets.includes(airframe()) ? 'ENEMY TERRITORY: F-16, A-10 AND F-18 ONLY' : null;
    },
    place(aircraft, where) {
      if (where !== 'enemy') { fight.place(aircraft, where); return; }
      const { north, east, altitude, speed } = ENEMY_BASE.start;
      // A jet without an afterburner starts at its own usual speed: it cannot hold the fast one.
      placeLevel(aircraft, north, east, 0, altitude, F16.afterburner ? speed : trueFromCalibrated(F16.startSpeed, altitude));
    },
    // Every restart, after your weapons are reset. Returns a line for the pilot or null.
    reset(aircraft, where) {
      sky.setHot(false);
      area.reset(aircraft, where);
      ground.reset(where);
      goal.reset(where, area.jets.live() && fightsBack() && !isMission(where)); // asleep, it has no score to keep
      mission.reset(where);
      tgp.steerTo(isMission(where) ? MISSIONS[where].aim : null);
      const note = fight.reset(aircraft, where);
      const bare = (where === 'enemy' || isMission(where)) && !loadout.count('gbu12');
      noteFor = bare ? SCRAMBLE.noteSeconds * 1000 : 3000;
      return bare ? NO_BOMBS : note;
    },
    noteTime: () => noteFor,
    lend: (where) => (isMission(where) ? MISSIONS[where].stores : fight.lend(where)),
    mission: mission.now,
    limit: (input) => area.limit(fight.limit(input)),
    step(dt, aircraft, options) {
      const a = fight.step(dt, aircraft, options), b = area.step(dt, aircraft, options);
      ground.step(dt, aircraft, options); // its hits are felt on the next step, through area
      const how = area.jets.damage.destroyed() ? 'SHOT DOWN' : 'COLLISION';
      if (b.destroyed && !options.gone) { goal.lost(how); mission.lost(how); }
      const s = aircraft.state, said = a.note ?? b.note;
      sky.setHot(area.jets.live() && Math.hypot(s[N] - ENEMY_BASE.north, s[E] - ENEMY_BASE.east) < NOTCH.nearBase);
      const told = goal.step(dt, { me: { north: s[N], east: s[E] }, gone: options.gone, quiet: !!said });
      const aim = mission.step(dt, { me: { north: s[N], east: s[E] }, up: s[ALT], onGround: aircraft.onGround, speed: Math.hypot(s[U], s[V], s[W]), gone: options.gone });
      return { note: said ?? aim ?? told, broke: a.broke ?? b.broke, destroyed: a.destroyed || b.destroyed };
    },
    // Everything that fights you, as it is now, for the crash replay; null on a flight with nothing.
    snapshot() {
      const one = fight.snapshot();
      if (one) return one;
      const all = area.snapshot();
      return all && { ...all, missiles: [...all.missiles, ...ground.flying()], ground: ground.gotBy() };
    },
    groundReplay: ground.replay,
    warning: () => fight.warning() || area.warning() || ground.warning(),
    draw(dt, aircraft) { fight.draw(dt, aircraft); ground.draw(dt); area.draw(dt, aircraft, ground); },
    pose(t) { fight.pose(t); area.pose(t); },
    lost(how) { fight.lost(how); goal.lost(how); mission.lost(how); },
    over() { fight.over(); goal.over(); mission.over(); },
    takeResult: () => fight.takeResult() ?? goal.takeResult() ?? mission.takeResult(),
    area: area.jets,
    // Every cannon and every set of chaff and flares against you, for the crash replay's recording.
    guns: [fight.gun, ...area.jets.jets.map((j) => j.gun)],
    decoys: [fight.decoys, ...area.jets.jets.map((j) => j.counter.items())],
  };
}
