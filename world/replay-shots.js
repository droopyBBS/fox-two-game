// Cannon fire, chaff and flares in the crash replay, drawn as they were at any moment: tracers, the
// flash where a round struck, the flares' light and smoke and the chaff's glinting foil. The
// recordings are sim/replay-shots.js and sim/replay-decoys.js.
import * as THREE from 'three';
import { GUN } from '../config/gun.js';
import { CM } from '../config/countermeasures.js';
import { CRASH } from '../config/crash.js';
import { scatter } from '../sim/replay-missiles.js';
import { noise } from '../sim/replay-noise.js';
import { createBillboards } from './billboards.js';

const S = CRASH.shots;
const SMOKE_LIFE = 2.5; // as world/countermeasure-view.js

export function createReplayShots(layer) {
  const tracers = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ color: GUN.tracer.colour, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), S.drawnTracers);
  tracers.frustumCulled = false;
  tracers.count = 0;
  const glow = createBillboards({ most: 160, additive: true, lumpy: false, minAngle: 0.004 });
  const smoke = createBillboards({ most: S.decoySmoke });
  const foil = createBillboards({ most: 24 * CM.chaff.bits, lumpy: false, minAngle: 0.0015 });
  layer.add(tracers, smoke.mesh, foil.mesh, glow.mesh);

  const matrix = new THREE.Matrix4(), dir = new THREE.Vector3(), at = new THREE.Vector3();
  const spin = new THREE.Quaternion(), scale = new THREE.Vector3(), still = new THREE.Vector3(0, 0, 1);
  let n = 0, now = 0; // tracers drawn, and the replay's moment

  function tracer(r) {
    if (n >= S.drawnTracers) return;
    const length = Math.min(r.speed * GUN.tracer.streak, r.muzzle * r.age); // never back past the gun
    dir.set(r.de, r.du, -r.dn);
    at.set(r.e, r.u, -r.n).addScaledVector(dir, -length / 2);
    spin.setFromUnitVectors(still, dir);
    tracers.setMatrixAt(n++, matrix.compose(at, spin, scale.set(GUN.tracer.width, GUN.tracer.width, length)));
  }

  function strike(north, east, up, age) {
    const t = age / GUN.burst.life;
    glow.add(east, up, -north, GUN.burst.size * 2 * (0.3 + 0.7 * Math.sqrt(t)), 1, 0.9, 0.6, (1 - t) ** 2);
  }

  function flare(log, i, age) {
    const F = CM.flare;
    if (age < F.life) {
      const [n, e, u] = log.place(i, age), flicker = 0.75 + noise(now, i) * 0.25, fade = Math.min(1, F.life - age);
      glow.add(e, u, -n, F.size * flicker, ...F.colour, fade);
      glow.add(e, u, -n, F.size * 0.3, 1, 1, 1, fade);
    }
    // Puffs left every S.puffEvery seconds along the way it came.
    for (let k = Math.ceil(Math.max(0, age - SMOKE_LIFE) / S.puffEvery); k * S.puffEvery <= Math.min(age, F.life); k++) {
      const old = (age - k * S.puffEvery) / SMOKE_LIFE;
      const [n, e, u] = log.place(i, k * S.puffEvery);
      smoke.add(e, u, -n, 2 + 3 * Math.sqrt(old), 0.75, 0.75, 0.74, 0.5 * (1 - old));
    }
  }

  function chaff(log, i, age) {
    const C = CM.chaff;
    if (age >= C.life) return;
    const [north, east, up] = log.place(i, age), t = age / C.life;
    const wide = 0.5 + C.spread * Math.sqrt(t), seed = log.serial(i) * 53;
    for (let j = 0; j < C.bits; j++) {
      const glint = noise(now, seed + j) < 0.15 ? 1.8 : 0.8;
      foil.add(east + scatter(seed + j * 3) * wide / 2, up + scatter(seed + j * 3 + 1) * wide / 2, -north + scatter(seed + j * 3 + 2) * wide / 2,
        C.size * glint, ...C.colour, Math.min(1, glint * (1 - t)));
    }
  }

  return {
    // t: the recording's time. held: seconds the replay has stood at its end.
    draw(shots, decoys, t, held) {
      n = 0;
      now = t + held;
      glow.begin(); smoke.begin(); foil.begin();
      shots.tracers(t, held, tracer);
      shots.strikes(t + held, GUN.burst.life, strike);
      for (let i = 0; i < decoys.count(); i++) {
        const age = t + held - decoys.born(i);
        if (age < 0 || age > CM.flare.life + SMOKE_LIFE || decoys.born(i) > t) continue;
        if (decoys.flare(i)) flare(decoys, i, age); else chaff(decoys, i, age);
      }
      glow.end(); smoke.end(); foil.end();
      tracers.count = n;
      tracers.instanceMatrix.needsUpdate = true;
    },
    clear() {
      tracers.count = 0;
      for (const b of [glow, smoke, foil]) { b.begin(); b.end(); }
    },
  };
}
