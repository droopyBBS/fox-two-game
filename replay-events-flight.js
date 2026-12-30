// The crash replay's part for what happens besides the jets and missiles (crash-flight.js add()):
// records all cannon fire, chaff and flares, bombs, the circling jets, the ground targets and what
// hung on your wings, and draws them as they were.
import * as THREE from 'three';
import { createShotLog } from './sim/replay-shots.js';
import { createDecoyLog } from './sim/replay-decoys.js';
import { createBombLog } from './sim/replay-bombs.js';
import { createStateLog } from './sim/replay-state.js';
import { createReplayShots } from './world/replay-shots.js';
import { createReplayBlasts } from './world/replay-blasts.js';
import { createReplayJets } from './world/replay-jets.js';
import { N, E, ALT } from './sim/flight.js';
import { cannonSounds, decoySounds, bombSounds, wreckEvents } from './sim/replay-sound-sources.js';
import { CRASH } from './config/crash.js';

// gun: gun-flight.js. weapons: weapon-flight.js. counter: countermeasure-flight.js (yours).
// opponents: opponents.js.
export function createReplayEvents(world, timeline, gun, weapons, counter, opponents) {
  const layer = new THREE.Group(); // shown only in a replay
  layer.visible = false;
  world.add(layer);
  const shots = createShotLog(timeline);
  const decoys = createDecoyLog(timeline);
  const bombs = createBombLog(timeline);
  const state = createStateLog(timeline);
  const firing = timeline.track({ size: 4, held: [0] }); // your cannon: firing, and where
  const row = new Float64Array(4);
  const shotView = createReplayShots(layer);
  const blastView = createReplayBlasts(layer);
  const wreckView = createReplayJets(layer, CRASH.shots.wreckSmoke); // the circling jets shot down
  const traffic = () => world.children.find((child) => child.userData.jets)?.userData;
  const guns = [gun.cannon, ...opponents.guns];
  const lists = [counter.items(), ...opponents.decoys];
  // What the ground targets' own drawing is to show while the replay is on (world/ground-target-view.js).
  let past = 0;
  const ground = { diedAt: (id) => state.targetDied(id, past), craters: () => state.craters(past) };

  return {
    step(aircraft, stick) {
      shots.step(guns);
      decoys.step(lists);
      bombs.step(weapons.replay.bombs(), weapons.replay.takeImpacts());
      state.step();
      row[0] = gun.firing() && !stick.ejected ? 1 : 0; // it stays "firing" with nobody there
      row[1] = aircraft.state[N];
      row[2] = aircraft.state[E];
      row[3] = aircraft.state[ALT];
      firing.write(row);
    },
    // t: the recording's time. held: seconds the replay has stood at its end.
    show(t, held) {
      layer.visible = true;
      past = t;
      shotView.draw(shots, decoys, t, held);
      blastView.draw(bombs, state, t, held);
      wreckView.draw(state.wrecks, t, held);
      gun.flash(firing.read(t, row) && row[0] > 0, t + held);
      weapons.replay.stores(state.stores(t));
      weapons.replay.ground(ground);
      const jets = traffic();
      if (!jets) return;
      const seconds = state.clockAt(t) + held;
      for (let i = 0; i < jets.jets.length; i++) jets.place(i, seconds, !state.fighting() && !state.down(i, seconds));
    },
    // Nothing more to follow; only what is too old to show is dropped.
    subjects(from) {
      state.trim(from);
      return [];
    },
    sounds: () => [
      cannonSounds((t) => (firing.read(t, row) && row[0] > 0 ? [row[1], row[2], row[3]] : null)),
      decoySounds(decoys),
      bombSounds(bombs),
      { events: wreckEvents(state.wrecks.list().map((d) => state.wrecks.wreckOf(d.id))) }, // the circling jets
    ],
    // On the black screen, before the replay.
    prepare(from, to) { wreckView.prepare(state.wrecks, from, to); },
    reset() {
      for (const log of [shots, decoys, bombs, state, shotView, blastView, wreckView]) (log.reset ?? log.clear)();
      weapons.replay.stores(null);
      weapons.replay.ground(null);
      layer.visible = false;
    },
  };
}
