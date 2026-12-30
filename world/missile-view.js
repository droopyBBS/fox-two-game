// What missiles look like in the air: the model, the motor's fire and glow, a thick smoke trail,
// and a flash where one bursts. Sits in the world group, so it slides with the ground.
import * as THREE from 'three';
import { MISSILES } from '../config/missile.js';
import { createBillboards } from './billboards.js';
import { createMissileBody, drawMotorGlow, drawPuff, isLit } from './missile-look.js';

const BODIES = 8, BLASTS = 6, FLASHES = 12;
const S = MISSILES.smoke, GLOW = MISSILES.glow;

export function createMissileView(world) {
  const bodies = Array.from({ length: BODIES }, () => createMissileBody(world));

  const smoke = createBillboards({ most: S.most });
  const glow = createBillboards({ most: BODIES * 2 + FLASHES, additive: true, lumpy: false, minAngle: GLOW.minAngle });
  world.add(smoke.mesh, glow.mesh);
  const puffs = [];   // { x, y, z, vx, vy, vz, age, grow, hot }
  const flashes = []; // { x, y, z, age }: the motor lighting
  const tracks = new WeakMap(); // missile -> { x, y, z: where the last puff was left, lit }

  const ball = new THREE.SphereGeometry(1, 12, 8);
  const blasts = Array.from({ length: BLASTS }, () => {
    const mesh = new THREE.Mesh(ball, new THREE.MeshBasicMaterial({ color: MISSILES.blast.colour, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    mesh.visible = false;
    world.add(mesh);
    return { mesh, age: 99 };
  });

  const dir = new THREE.Vector3();

  // look: a missile's `plume`, or nothing for the plain smoke.
  function puff(x, y, z, hot, look = S) {
    if (puffs.length >= S.most) puffs.shift();
    const k = () => (Math.random() - 0.5) * 2;
    puffs.push({
      x: x + k() * 0.25, y: y + k() * 0.25, z: z + k() * 0.25,
      vx: k() * S.spread, vy: S.rise + k() * S.spread * 0.5, vz: k() * S.spread,
      age: 0, grow: 0.8 + Math.random() * 0.5, hot, look, shade: look === S ? 1 : 0.93 + Math.random() * 0.09,
    });
  }

  // flying: the missiles from sim/missile.js. bursts: [[n, e, u]] since the last frame.
  function update(dt, flying, bursts) {
    bodies.forEach((b, i) => {
      const m = flying[i];
      b.mesh.visible = !!m;
      if (!m) return;
      b.pose(m);
      const lit = isLit(m), length = MISSILES[m.type].length, own = MISSILES[m.type].plume;
      dir.set(m.ve, m.vu, -m.vn);
      if (dir.lengthSq() > 1) dir.normalize();
      let track = tracks.get(m);
      if (!track) { track = { x: m.e, y: m.u, z: -m.n, lit: false }; tracks.set(m, track); }
      if (lit && !track.lit) { // the motor lights: a bright burst of fire and smoke
        flashes.push({ x: m.e, y: m.u, z: -m.n, age: 0 });
        for (let k = 0; k < 10; k++) puff(m.e, m.u, -m.n, 1, own);
      }
      track.lit = lit;
      if (lit) {
        // Leave puffs along the path, one every S.spacing metres. The plain smoke starts at the nozzle,
        // the newer kind just beyond the clear part of the flame.
        const tail = dir.clone().multiplyScalar(-length / 2 - (own?.flame.length ?? 0));
        const x = m.e + tail.x, y = m.u + tail.y, z = -m.n + tail.z;
        const gap = Math.hypot(x - track.x, y - track.y, z - track.z);
        const steps = Math.min(own ? 60 : 40, Math.floor(gap / S.spacing));
        // The newer smoke is placed exactly S.spacing apart, the rest of the gap carried to the next
        // frame, so it never breaks into balls. The plain smoke shares out the whole gap.
        const stride = own ? S.spacing / gap : 1 / (steps + 1);
        for (let k = 1; k <= steps; k++) {
          const t = k * stride;
          puff(track.x + (x - track.x) * t, track.y + (y - track.y) * t, track.z + (z - track.z) * t, 0, own);
        }
        if (steps) {
          const t = own ? steps * stride : 1; // where the next puffs carry on from
          track.x += (x - track.x) * t; track.y += (y - track.y) * t; track.z += (z - track.z) * t;
        }
      } else { track.x = m.e; track.y = m.u; track.z = -m.n; }
    });

    smoke.begin();
    let kept = 0; // drop the old ones in one pass: there can be thousands
    for (const p of puffs) if ((p.age += dt) <= S.life) puffs[kept++] = p;
    puffs.length = kept;
    for (const p of puffs) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      drawPuff(smoke, p, p.x, p.y, p.z, p.age);
    }
    smoke.end();

    glow.begin();
    flying.forEach((m, i) => drawMotorGlow(glow, m, bodies[i]));
    for (let i = flashes.length - 1; i >= 0; i--) {
      const f = flashes[i];
      f.age += dt;
      if (f.age > 0.4) { flashes.splice(i, 1); continue; }
      glow.add(f.x, f.y, f.z, 3 + f.age * 22, 1, 0.8, 0.5, (1 - f.age / 0.4) * 0.9);
    }
    glow.end();

    for (const [n, e, u] of bursts) {
      const free = blasts.find((p) => p.age >= 99) ?? blasts[0];
      free.age = 0;
      free.mesh.position.set(e, u, -n);
      free.mesh.visible = true;
      for (let k = 0; k < 14; k++) puff(e, u, -n, 1); // and a cloud where it burst
    }
    for (const p of blasts) {
      if (p.age >= 99) continue;
      p.age += dt;
      const t = p.age / MISSILES.blast.life;
      if (t >= 1) { p.age = 99; p.mesh.visible = false; continue; }
      p.mesh.scale.setScalar(MISSILES.blast.size * (0.3 + 0.7 * Math.sqrt(t)));
      p.mesh.material.opacity = (1 - t) ** 2;
    }
  }

  function clear() {
    puffs.length = 0;
    flashes.length = 0;
    smoke.begin(); smoke.end();
    glow.begin(); glow.end();
    for (const b of bodies) b.mesh.visible = false;
    for (const p of blasts) { p.age = 99; p.mesh.visible = false; }
  }

  return { update, clear };
}
