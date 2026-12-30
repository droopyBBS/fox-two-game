// The crash replay's part for everyone but you (crash-flight.js add()): records the jets that fight
// you and every missile, draws them as they were, and offers the camera the enemy and the missile
// that got you to follow.
import * as THREE from 'three';
import { CRASH } from './config/crash.js';
import { createOtherJets } from './sim/replay-others.js';
import { createMissileLog } from './sim/replay-missiles.js';
import { pickEnemy, enemySubject, missileSubject } from './sim/replay-subjects.js';
import { createReplayJets } from './world/replay-jets.js';
import { createReplayMissiles } from './world/replay-missiles.js';
import { groundGotYou } from './sim/replay-defences.js';
import { enemySounds, missileSounds } from './sim/replay-sound-sources.js';

// opponents: opponents.js. weapons: weapon-flight.js. aircraft: your jet's state.
export function createReplayOthers(world, timeline, opponents, weapons, aircraft) {
  const layer = new THREE.Group(); // shown only in a replay
  layer.visible = false;
  world.add(layer);
  const jets = createOtherJets(timeline);
  const missiles = createMissileLog(timeline, CRASH.replay.seconds);
  const jetView = createReplayJets(layer);
  const missileView = createReplayMissiles(layer);
  let last = null; // the last snapshot taken: who got you

  return {
    step() {
      const now = opponents.snapshot();
      last = now ?? last;
      jets.step(now, aircraft.state);
      missiles.step(now ? [...weapons.flying(), ...now.missiles] : weapons.flying());
    },
    // t: the recording's time. held: seconds the replay has stood at its end.
    show(t, held) {
      layer.visible = true;
      jetView.draw(jets, t, held);
      missileView.draw(missiles, t, held);
    },
    // What else the camera can follow in the replay from `from` to `to`.
    subjects(from, to) {
      // Shot down from the ground, the enemy to watch is that gun or launcher (enemy-defence-flight.js).
      const enemy = groundGotYou(last) ? null : pickEnemy(jets, last, aircraft.state, to);
      const hit = last?.struckBy == null ? null : missiles.byId(last.struckBy);
      return [enemy !== null && enemySubject(jets, enemy, from, to), hit && missileSubject(missiles, hit, from, to)].filter(Boolean);
    },
    sounds: () => [enemySounds(jets), missileSounds(missiles)],
    // On the black screen, before the replay.
    prepare(from, to) { jetView.prepare(jets, from, to); },
    reset() {
      last = null;
      jets.reset();
      missiles.reset();
      jetView.clear();
      missileView.clear();
      layer.visible = false;
    },
  };
}
