// What the cannon looks like in the world: glowing tracers and a flash where a round strikes. A jet
// coming apart is drawn by wreck-view.js. Sits in the world group, so it slides with the ground.
import * as THREE from 'three';
import { GUN } from '../config/gun.js';

const FLASHES = 24;
const glow = (colour) => new THREE.MeshBasicMaterial({ color: colour, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });

export function createShotEffects(world) {
  const T = GUN.tracer;
  const tracers = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), glow(T.colour), T.most);
  tracers.frustumCulled = false;
  tracers.count = 0;
  world.add(tracers);

  const ball = new THREE.SphereGeometry(1, 12, 8);
  const flashes = Array.from({ length: FLASHES }, () => {
    const mesh = new THREE.Mesh(ball, glow(GUN.burst.colour).clone());
    mesh.visible = false;
    world.add(mesh);
    return { mesh, age: 99 };
  });

  const matrix = new THREE.Matrix4(), dir = new THREE.Vector3(), at = new THREE.Vector3();
  const spin = new THREE.Quaternion(), scale = new THREE.Vector3(), still = new THREE.Vector3(0, 0, 1);

  const start = (pool, [north, east, up]) => {
    const free = pool.find((p) => p.age >= 99) ?? pool.reduce((a, b) => (a.age > b.age ? a : b));
    free.age = 0;
    free.mesh.position.set(east, up, -north);
    free.mesh.visible = true;
  };
  function grow(pool, life, size, dt) {
    for (const p of pool) {
      if (p.age >= 99) continue;
      p.age += dt;
      if (p.age >= life) { p.age = 99; p.mesh.visible = false; continue; }
      const t = p.age / life;
      p.mesh.scale.setScalar(size * (0.3 + 0.7 * Math.sqrt(t)));
      p.mesh.material.opacity = (1 - t) ** 2;
    }
  }

  // bullets: the gun's rounds. result: { hits } the gun gave this frame (see sim/gun.js).
  function update(dt, bullets, result) {
    let n = 0;
    for (const b of bullets) {
      if (!b.tracer || n >= T.most) continue;
      const speed = Math.hypot(b.vn, b.ve, b.vu);
      if (speed < 1) continue;
      dir.set(b.ve, b.vu, -b.vn).divideScalar(speed); // north, east, up to the drawing's axes
      const length = speed * T.streak;
      at.set(b.e, b.u, -b.n).addScaledVector(dir, -length / 2); // the streak trails behind the round
      spin.setFromUnitVectors(still, dir);
      matrix.compose(at, spin, scale.set(T.width, T.width, length));
      tracers.setMatrixAt(n++, matrix);
    }
    tracers.count = n;
    tracers.instanceMatrix.needsUpdate = true;
    for (const h of result?.hits ?? []) start(flashes, h.at);
    grow(flashes, GUN.burst.life, GUN.burst.size, dt);
  }

  function clear() {
    tracers.count = 0;
    for (const p of flashes) { p.age = 99; p.mesh.visible = false; }
  }

  return { update, clear };
}
