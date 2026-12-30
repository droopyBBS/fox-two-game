// The enemy guns' fire in the crash replay, drawn as it was at any moment: tracers, the flashes at the
// barrels and the dark puffs of rounds bursting themselves, looking as world/defence-fire-view.js
// draws them live. The recording is sim/replay-defences.js.
import * as THREE from 'three';
import { DEFENCES } from '../config/defences.js';
import { noise } from '../sim/replay-noise.js';
import { createBillboards } from './billboards.js';
import { MUZZLE_REACH } from './enemy-defence-models.js';

const V = DEFENCES.view;

export function createReplayDefenceView(layer) {
  const T = V.tracer;
  const streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ color: T.colour, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), T.most);
  streaks.frustumCulled = false;
  streaks.count = 0;
  const glow = createBillboards({ most: T.most + 8, additive: true, lumpy: false, minAngle: T.minAngle });
  const smoke = createBillboards({ most: V.puff.most });
  layer.add(streaks, glow.mesh, smoke.mesh);

  const matrix = new THREE.Matrix4(), dir = new THREE.Vector3(), at = new THREE.Vector3();
  const spin = new THREE.Quaternion(), scale = new THREE.Vector3(), still = new THREE.Vector3(0, 0, 1);
  let n = 0, drawn = 0;

  function tracer(r) {
    if (n >= T.most) return;
    const length = Math.min(r.speed * T.streak, r.muzzle * r.age); // never back past the gun
    dir.set(r.de, r.du, -r.dn);
    at.set(r.e, r.u, -r.n).addScaledVector(dir, -length / 2);
    spin.setFromUnitVectors(still, dir);
    streaks.setMatrixAt(n++, matrix.compose(at, spin, scale.set(T.width, T.width, length)));
    glow.add(r.e, r.u, -r.n, T.glow, 1, 0.5, 0.2, 0.9);
  }

  function puff([north, east, up], age) {
    if (drawn++ >= V.puff.most) return;
    const t = age / V.puff.life;
    smoke.add(east, up, -north, V.puff.size * (0.4 + 0.6 * Math.sqrt(t)), ...V.puff.colour, V.puff.opacity * (1 - t));
  }

  return {
    // log: sim/replay-defences.js. units: sim/defences.js. t: the recording's time. held: seconds the
    // replay has stood at its end.
    draw(log, units, t, held) {
      n = drawn = 0;
      glow.begin();
      smoke.begin();
      log.shots.tracers(t, held, tracer);
      units.forEach((u, i) => {
        const then = u.gun && log.read(i, t, held);
        if (!then?.firing) return;
        const flat = Math.cos(then.pitch) * MUZZLE_REACH;
        const north = u.north + Math.cos(then.yaw) * flat, east = u.east + Math.sin(then.yaw) * flat;
        glow.add(east, u.top + Math.sin(then.pitch) * MUZZLE_REACH, -north, V.flash.size * (0.6 + noise(t, i) * 0.7), ...V.flash.colour, 0.9);
      });
      log.puffs(t, held, V.puff.life, puff);
      glow.end();
      smoke.end();
      streaks.count = n;
      streaks.instanceMatrix.needsUpdate = true;
    },
    clear() {
      streaks.count = 0;
      for (const b of [glow, smoke]) { b.begin(); b.end(); }
    },
  };
}
