// What the enemy guns look like: their tracers, the flashes at the barrels and the small dark puffs of
// rounds bursting themselves. Three draw calls. Sits in the world group, so it slides with the ground.
import * as THREE from 'three';
import { DEFENCES } from '../config/defences.js';
import { createBillboards } from './billboards.js';
import { firingWay } from './enemy-defence-motion.js';
import { MUZZLE_REACH } from './enemy-defence-models.js';

const V = DEFENCES.view;

export function createDefenceFireView(world) {
  const T = V.tracer;
  const streaks = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ color: T.colour, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
    T.most,
  );
  streaks.frustumCulled = false;
  streaks.count = 0;
  const glow = createBillboards({ most: T.most + 8, additive: true, lumpy: false, minAngle: T.minAngle });
  const smoke = createBillboards({ most: V.puff.most });
  world.add(streaks, glow.mesh, smoke.mesh);
  const hide = () => { streaks.visible = glow.mesh.visible = smoke.mesh.visible = false; };
  hide();

  const puffs = []; // { x, y, z, age }
  const matrix = new THREE.Matrix4(), dir = new THREE.Vector3(), at = new THREE.Vector3();
  const spin = new THREE.Quaternion(), scale = new THREE.Vector3(), still = new THREE.Vector3(0, 0, 1);

  // guns: sim/defence-guns.js. burst: [[n, e, u]] new puffs.
  function update(dt, guns, burst) {
    let n = 0, lit = 0;
    glow.begin();
    for (const gun of guns) {
      for (const r of gun.rounds()) {
        if (!r.tracer || n >= T.most) continue;
        const speed = Math.hypot(r.vn, r.ve, r.vu);
        const length = speed * Math.min(T.streak, r.age); // never back past the gun
        dir.set(r.ve, r.vu, -r.vn).divideScalar(speed || 1);
        at.set(r.e, r.u, -r.n).addScaledVector(dir, -length / 2);
        spin.setFromUnitVectors(still, dir);
        streaks.setMatrixAt(n++, matrix.compose(at, spin, scale.set(T.width, T.width, length)));
        glow.add(r.e, r.u, -r.n, T.glow, 1, 0.5, 0.2, 0.9);
      }
      if (gun.firing()) {
        // At the muzzles of the drawn barrels (world/enemy-defence-motion.js).
        const way = firingWay(gun);
        const [north, east, up] = gun.muzzle.map((x, k) => x + (way ? way[k] * MUZZLE_REACH : 0));
        glow.add(east, up, -north, V.flash.size * (0.6 + Math.random() * 0.7), ...V.flash.colour, 0.9);
        lit++;
      }
    }
    glow.end();
    streaks.count = n;
    streaks.instanceMatrix.needsUpdate = true;
    streaks.visible = n > 0;
    glow.mesh.visible = n + lit > 0;

    for (const [north, east, up] of burst) {
      if (puffs.length >= V.puff.most) puffs.shift();
      puffs.push({ x: east, y: up, z: -north, age: 0 });
    }
    smoke.begin();
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      if ((p.age += dt) >= V.puff.life) { puffs.splice(i, 1); continue; }
      const t = p.age / V.puff.life;
      smoke.add(p.x, p.y, p.z, V.puff.size * (0.4 + 0.6 * Math.sqrt(t)), ...V.puff.colour, V.puff.opacity * (1 - t));
    }
    smoke.end();
    smoke.mesh.visible = puffs.length > 0;
  }

  function clear() {
    puffs.length = 0;
    streaks.count = 0;
    hide();
  }

  return { update, clear };
}
