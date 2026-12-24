// What missiles look like in the air: the model, the motor's fire and glow, a thick smoke trail,
// and a flash where one bursts. Sits in the world group, so it slides with the ground.
import * as THREE from 'three';
import { MISSILES } from '../config/missile.js';
import { buildMissile } from './missile-model.js';
import { createBillboards } from './billboards.js';

const BODIES = 8, BLASTS = 6, FLASHES = 12;
const S = MISSILES.smoke, GLOW = MISSILES.glow;
const RAD = Math.PI / 180;

export function createMissileView(world) {
  const flameMaterial = new THREE.MeshBasicMaterial({ color: 0xff8a30, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });
  const F = MISSILES.flame;
  const flameShape = new THREE.ConeGeometry(F.width, F.length, 10).rotateX(Math.PI / 2).translate(0, 0, F.length / 2); // base at the nozzle, tip behind
  // Each slot holds one model of each kind and shows the one that is flying.
  const bodies = Array.from({ length: BODIES }, () => {
    const mesh = new THREE.Group();
    const models = {};
    for (const type of ['aim9', 'aim120', 'r73', 'r27r', 'r27et']) {
      models[type] = buildMissile(type);
      models[type].visible = false;
      mesh.add(models[type]);
    }
    const flame = new THREE.Mesh(flameShape, flameMaterial);
    const core = new THREE.Mesh(flameShape, new THREE.MeshBasicMaterial({ color: 0xffd890, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
    core.scale.set(0.45, 0.45, 0.6);
    mesh.add(flame, core);
    mesh.visible = false;
    mesh.frustumCulled = false;
    world.add(mesh);
    return { mesh, models, flame, core };
  });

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

  const dir = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), axis = new THREE.Vector3(), tip = new THREE.Quaternion();
  const still = new THREE.Vector3(0, 0, 1);

  function puff(x, y, z, hot, speedAway = 0) {
    if (puffs.length >= S.most) puffs.shift();
    const k = () => (Math.random() - 0.5) * 2;
    puffs.push({
      x: x + k() * 0.25, y: y + k() * 0.25, z: z + k() * 0.25,
      vx: k() * S.spread, vy: S.rise + k() * S.spread * 0.5, vz: k() * S.spread,
      age: 0, grow: 0.8 + Math.random() * 0.5, hot,
    });
  }

  // flying: the missiles from sim/missile.js. bursts: [[n, e, u]] since the last frame.
  function update(dt, flying, bursts) {
    bodies.forEach((b, i) => {
      const m = flying[i];
      b.mesh.visible = !!m;
      if (!m) return;
      const drop = MISSILES[m.type].drop ?? MISSILES.drop;
      const lit = m.age > drop && m.age - drop < MISSILES[m.type].burn;
      const length = MISSILES[m.type].length;
      b.mesh.position.set(m.e, m.u, -m.n);
      dir.set(m.ve, m.vu, -m.vn);
      if (dir.lengthSq() > 1) {
        dir.normalize();
        b.mesh.quaternion.setFromUnitVectors(still, dir.clone().negate()); // +z trails behind
        // Falling off the rail, the nose tips down until the motor lights.
        const tipped = Math.min(1, m.age / drop) * MISSILES.dropPitch * RAD;
        if (drop > 0.5 && m.age < drop + 0.4) { // a rail-launched one does not tip
          axis.crossVectors(dir, up);
          if (axis.lengthSq() > 1e-6) {
            tip.setFromAxisAngle(axis.normalize(), -tipped * (m.age < drop ? 1 : 1 - (m.age - drop) / 0.4));
            b.mesh.quaternion.premultiply(tip);
          }
        }
      }
      for (const [type, model] of Object.entries(b.models)) model.visible = type === m.type;
      b.flame.position.z = b.core.position.z = length / 2 - 0.05;
      const flicker = 0.85 + Math.random() * 0.3;
      b.flame.visible = b.core.visible = lit;
      b.flame.scale.set(flicker, flicker, flicker * (0.85 + 0.3 * Math.random()));
      let track = tracks.get(m);
      if (!track) { track = { x: m.e, y: m.u, z: -m.n, lit: false }; tracks.set(m, track); }
      if (lit && !track.lit) { // the motor lights: a bright burst of fire and smoke
        flashes.push({ x: m.e, y: m.u, z: -m.n, age: 0 });
        for (let k = 0; k < 10; k++) puff(m.e, m.u, -m.n, 1);
      }
      track.lit = lit;
      if (lit) {
        // Leave puffs along the path, one every S.spacing metres, from the nozzle backwards.
        const tail = dir.clone().multiplyScalar(-length / 2); // the nozzle, behind the middle
        const x = m.e + tail.x, y = m.u + tail.y, z = -m.n + tail.z;
        const gap = Math.hypot(x - track.x, y - track.y, z - track.z);
        const steps = Math.min(40, Math.floor(gap / S.spacing));
        for (let k = 1; k <= steps; k++) {
          const t = k / (steps + 1);
          puff(track.x + (x - track.x) * t, track.y + (y - track.y) * t, track.z + (z - track.z) * t, 0);
        }
        if (steps) { track.x = x; track.y = y; track.z = z; }
      } else { track.x = m.e; track.y = m.u; track.z = -m.n; }
    });

    smoke.begin();
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      p.age += dt;
      if (p.age > S.life) { puffs.splice(i, 1); continue; }
    }
    for (const p of puffs) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const t = p.age / S.life;
      const size = S.size[0] + (S.size[1] - S.size[0]) * Math.sqrt(t) * p.grow;
      const heat = p.hot ? Math.max(0, 1 - p.age * 3) : 0; // a puff from the lighting glows orange at first
      const fade = Math.min(1, p.age * 10) * (1 - t) ** 1.5;
      smoke.add(p.x, p.y, p.z, size, S.colour[0] + heat * 0.08, S.colour[1] - heat * 0.12, S.colour[2] - heat * 0.35, S.opacity * fade);
    }
    smoke.end();

    glow.begin();
    flying.forEach((m) => {
      const drop = MISSILES[m.type].drop ?? MISSILES.drop;
      if (!(m.age > drop && m.age - drop < MISSILES[m.type].burn)) return;
      const back = MISSILES[m.type].length / 2 + 0.3, v = Math.hypot(m.vn, m.ve, m.vu) || 1;
      glow.add(m.e - (m.ve / v) * back, m.u - (m.vu / v) * back, -m.n + (m.vn / v) * back, GLOW.size, ...GLOW.colour, 0.95);
    });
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
