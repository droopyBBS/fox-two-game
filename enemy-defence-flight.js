// What you see and hear of the enemy base's defences. Their doings are in sim/defences.js; their
// missiles are drawn with the enemy jets' (enemy-flight.js).
import * as THREE from 'three';
import { DEFENCES } from './config/defences.js';
import { createDefences } from './sim/defences.js';
import { createDefenceLog, groundGotYou, groundSubject } from './sim/replay-defences.js';
import { flak } from './sim/flak-noise.js';
import { clock } from './sim/traffic.js';
import { createDefenceFireView } from './world/defence-fire-view.js';
import { createDefenceMotion } from './world/enemy-defence-motion.js';
import { createReplayDefenceView } from './world/replay-defences.js';
import { flakSounds } from './sim/replay-sound-sources.js';
import { liveLayer } from './world/live-layer.js';
import { harm } from './sim/harm.js';

const S = DEFENCES.sound;

// jets: sim/enemy-jets.js, whose picture of you (and your damage) the defences shoot at.
export function createDefenceFlight(world, jets) {
  const defences = createDefences({ you: jets.you, otherMissiles: () => jets.jets.flatMap((j) => j.missiles.flying()) });
  harm.connect(() => (defences.live() ? defences.units : null)); // what the HARM's seeker listens to
  const view = createDefenceFireView(liveLayer(world));
  const motion = createDefenceMotion(world); // the turrets, launchers and shooters that turn
  const guns = defences.units.filter((u) => u.gun).map((u) => u.gun);
  let burst = [], undrawn = []; // self-destruct puffs: of the last step, and since the last frame
  // What each gun's sound is doing on its way to you: [{ at, level }], and what is heard of it now.
  const sounds = guns.map(() => ({ coming: [], sent: false, now: 0 }));
  let time = 0;

  function listen(dt) {
    time += dt;
    const ears = [world.position.z, -world.position.x, -world.position.y];
    flak.level = 0;
    guns.forEach((gun, i) => {
      const s = sounds[i], on = gun.firing();
      if (on !== s.sent) {
        s.sent = on;
        const far = Math.hypot(...gun.muzzle.map((x, k) => x - ears[k]));
        s.coming.push({ at: time + far / S.speedOfSound, level: on && far < S.far ? S.near / (S.near + far) : 0 });
      }
      while (s.coming.length && s.coming[0].at <= time) s.now = s.coming.shift().level;
      flak.level = Math.max(flak.level, s.now);
    });
  }

  // The crash replay's part (crash-flight.js add()): the guns' fire, and every turret, launcher and
  // shooter turned as it was.
  function replay(timeline) {
    const layer = new THREE.Group(); // shown only in a replay
    layer.visible = false;
    world.add(layer);
    const log = createDefenceLog(timeline);
    const past = createReplayDefenceView(layer);
    let last = null; // who got you, as of the last step recorded
    return {
      step() {
        log.step(defences.units, motion.poses, burst);
        if (jets.live()) last = { shooter: jets.shooter(), ground: defences.gotBy() };
      },
      // t: the recording's time. held: seconds the replay has stood at its end.
      show(t, held) {
        layer.visible = true;
        past.draw(log, defences.units, t, held);
        motion.show((i) => log.read(i, t, held));
      },
      sounds: () => flakSounds(log, defences.units),
      // The gun or launcher that got you, if nothing in the air did: the camera's "Enemy".
      subjects(from, to) {
        const i = groundGotYou(last) ? defences.units.findIndex((u) => u.id === last.ground) : -1;
        return i < 0 ? [] : [groundSubject(log, defences.units[i], i, from, to)];
      },
      reset() {
        last = null;
        log.reset();
        past.clear();
        motion.show(null);
        layer.visible = false;
      },
    };
  }

  return {
    defences,
    replay,
    gotBy: defences.gotBy,
    reset(where) {
      defences.reset(where);
      burst = [];
      undrawn = [];
      view.clear();
      motion.reset();
      for (const s of sounds) { s.coming.length = 0; s.sent = false; s.now = 0; }
      flak.level = 0;
    },
    step(dt, aircraft, options) {
      defences.step(dt, aircraft, { ...options, seconds: clock.seconds });
      burst = defences.takePuffs();
      undrawn.push(...burst);
      listen(dt);
    },
    warning: defences.warning,
    flying: defences.flying,
    takeBursts: defences.takeBursts,
    // Once a frame.
    draw(dt) {
      motion.update(dt, defences.units, defences.live() ? jets.you.body() : null);
      if (defences.live()) view.update(dt, guns, undrawn.splice(0));
    },
  };
}
