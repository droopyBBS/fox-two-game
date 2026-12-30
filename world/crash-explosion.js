// The explosion where you hit: a flash, a rolling fireball, a shockwave along the ground, chunks of
// wreckage thrown out trailing smoke, and on the ground a fire left burning with its column and a
// scorch mark; high in the air a black cloud that hangs where the jet was. All of it is worked out
// from its age alone, so any moment can be drawn (the crash replay).
import * as THREE from 'three';
import { heightAt } from '../sim/terrain.js';
import { scatter } from '../sim/replay-missiles.js';
import { CRASH } from '../config/crash.js';
import { noise } from '../sim/replay-noise.js';
import { createBillboards } from './billboards.js';

const X = CRASH.explosion, G = 9.81;
const unit = (i) => (scatter(i) + 1) / 2; // 0 to 1

export function createExplosion(world) {
  const group = new THREE.Group();
  group.visible = false;
  world.add(group);

  const smoke = createBillboards({ most: X.chunks * 36 + 200 });
  const fire = createBillboards({ most: 200 });
  const glow = createBillboards({ most: 8, additive: true, lumpy: false, minAngle: 0.004 });
  fire.mesh.renderOrder = 6;
  glow.mesh.renderOrder = 7;
  const wave = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 64).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  const scorch = new THREE.Mesh(new THREE.CircleGeometry(16, 24).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x050403, transparent: true, opacity: 0.7, depthWrite: false }));
  const pieces = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), X.chunks);
  pieces.frustumCulled = false;
  const colour = new THREE.Color();
  for (let i = 0; i < X.chunks; i++) pieces.setColorAt(i, colour.setHex([0x2a2a2c, 0x55595e, 0x8b949d][i % 3]));
  group.add(scorch, wave, pieces, smoke.mesh, fire.mesh, glow.mesh);

  const chunks = Array.from({ length: X.chunks }, () => ({ v: new THREE.Vector3(), axis: new THREE.Vector3(), spin: 0, size: 1, lands: 0 }));
  const centre = new THREE.Vector3();
  const at = new THREE.Vector3(), scale = new THREE.Vector3(), matrix = new THREE.Matrix4(), turn = new THREE.Quaternion();
  let ground = 0, seed = 0;
  let airborne = false; // too high for a fire or a ring on the ground

  function chunkAt(c, t, out) {
    return out.set(centre.x + c.v.x * t, centre.y + 1 + c.v.y * t - 0.5 * G * t * t, centre.z + c.v.z * t);
  }

  // where: where the jet hit, in the world's axes.
  function set(where) {
    centre.copy(where);
    ground = heightAt(-where.z, where.x);
    seed = Math.random() * 1000;
    airborne = where.y - ground > X.airborne;
    scorch.visible = !airborne;
    scorch.position.set(where.x, ground + 0.12, where.z);
    for (const c of chunks) {
      const angle = Math.random() * Math.PI * 2, out = 8 + Math.random() * 45;
      c.v.set(Math.cos(angle) * out, 12 + Math.random() * 40, Math.sin(angle) * out);
      c.axis.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      c.spin = 3 + Math.random() * 10;
      c.size = 0.3 + Math.random() * 1.4;
      let floor = ground;
      for (let k = 0; k < 3; k++) { // when it comes down, where the land there is
        c.lands = (c.v.y + Math.sqrt(Math.max(0, c.v.y ** 2 + 2 * G * (centre.y + 1 - floor)))) / G;
        chunkAt(c, c.lands, at);
        floor = heightAt(-at.z, at.x) + 0.15;
      }
    }
  }

  function fireball(age) {
    for (let k = 0; k < X.fireballs; k++) {
      const i = seed + k * 9, t = (age - unit(i) * 0.25) / X.ballTime;
      if (t <= 0 || t >= 1) continue;
      const grow = 1 - Math.exp(-t * 8), size = (8 + unit(i + 1) * 12) * (grow + t * 0.4);
      const heat = Math.min(1, t * 1.6);
      fire.add(centre.x + scatter(i + 2) * 14 * grow, centre.y + 3 + unit(i + 3) * 12 * grow + t * 18, centre.z + scatter(i + 4) * 14 * grow,
        size, 1, 0.8 - 0.62 * heat, 0.35 - 0.32 * heat, 0.95 * (1 - t * t));
    }
  }

  // The fire left burning, and the black column over it, for as long as it is watched.
  function burning(age) {
    const F = X.flames, C = X.column;
    for (let k = Math.floor(age / F.every); k >= 0 && age - k * F.every < F.life; k--) {
      const old = age - k * F.every, t = old / F.life, i = seed + (k % 499) * 3;
      fire.add(centre.x + scatter(i) * 8, ground + 1 + (6 + unit(i + 1) * 6) * old, centre.z + scatter(i + 2) * 8,
        F.size * (0.6 + unit(i + 1) * 0.8) * (1 - 0.6 * t) * Math.min(1, age), 1, 0.6 - 0.4 * t, 0.12 - 0.1 * t, 0.9 * (1 - t * t));
    }
    for (let k = Math.floor(age / C.every); k >= 0 && age - k * C.every < C.life; k--) {
      const old = age - k * C.every, t = old / C.life, i = seed + (k % 491) * 4;
      smoke.add(centre.x + scatter(i) * 4 + C.drift * old, ground + 6 + (C.rise + scatter(i + 1) * 1.5) * old, centre.z + scatter(i + 2) * 4,
        C.from + (C.to - C.from) * Math.sqrt(t), 0.05 + 0.15 * t, 0.045 + 0.15 * t, 0.04 + 0.15 * t, C.opacity * Math.min(1, old * 3) * (1 - t * t));
    }
  }

  // In the air: the black cloud the fireball leaves, spreading and slowly thinning.
  function cloud(age) {
    const C = X.cloud;
    if (age >= C.life) return;
    const t = age / C.life, grow = 1 - Math.exp(-age * 2.5);
    for (let k = 0; k < C.puffs; k++) {
      const i = seed + 700 + k * 11, wide = 6 + 16 * grow + age;
      smoke.add(centre.x + scatter(i) * wide, centre.y + scatter(i + 1) * wide * 0.7 + age * 1.5, centre.z + scatter(i + 2) * wide,
        (10 + unit(i + 3) * 10) * grow + age * 1.2, 0.08 + 0.1 * t, 0.07 + 0.1 * t, 0.065 + 0.1 * t, C.opacity * Math.min(1, age * 2.5) * (1 - t * t));
    }
  }

  function thrown(age) {
    for (let i = 0; i < chunks.length; i++) {
      const c = chunks[i], t = Math.min(age, c.lands);
      turn.setFromAxisAngle(c.axis, c.spin * t);
      pieces.setMatrixAt(i, matrix.compose(chunkAt(c, t, at), turn, scale.set(c.size, c.size * 0.3, c.size * 0.6)));
      // Its smoke: a puff every 0.07 s of the first 2.5 s of its flight.
      const until = Math.min(t, X.trail.emit), life = X.trail.life;
      for (let k = Math.ceil(Math.max(0, age - life) / X.trail.every); k * X.trail.every <= until; k++) {
        const when = k * X.trail.every, old = (age - when) / life;
        chunkAt(c, when, at);
        smoke.add(at.x, at.y + 2 * old * life, at.z, 1.2 + 6 * Math.sqrt(old), 0.17, 0.16, 0.14, 0.5 * (1 - old));
      }
    }
    pieces.instanceMatrix.needsUpdate = true;
  }

  // age: seconds since the impact; negative: not there (yet).
  function draw(age) {
    group.visible = age >= 0;
    if (age < 0) return;
    smoke.begin(); fire.begin(); glow.begin();
    if (age < 0.5) glow.add(centre.x, centre.y + 6, centre.z, X.flash * (0.5 + age), 1, 0.85, 0.55, 1 - age * 2);
    if (!airborne) glow.add(centre.x, ground + 6, centre.z, X.glow * (0.85 + noise(age) * 0.3), 1, 0.4, 0.08, 0.55);
    thrown(age);
    if (airborne) cloud(age); else burning(age);
    fireball(age);
    smoke.end(); fire.end(); glow.end();
    wave.visible = !airborne && age < 1;
    wave.position.set(centre.x, ground + 0.4, centre.z);
    wave.scale.setScalar(5 + 170 * (1 - Math.exp(-age * 4)));
    wave.material.opacity = Math.max(0, 0.6 * (1 - age));
  }

  return { set, draw, clear: () => { group.visible = false; } };
}
