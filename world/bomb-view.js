// GBU-12s on their way down, and where they burst: a flash, a fireball, a ring along the ground, a
// column of dust and smoke, and a scorch mark. Sits in the world group, so the pod sees it too.
import * as THREE from 'three';
import { GBU12 as B } from '../config/gbu12.js';
import { buildBomb } from './bomb-model.js';
import { createBillboards } from './billboards.js';

const BODIES = 8, RINGS = 8, MARKS = 8; // 8: an F-18 with twin adapters can have that many falling
const E = B.explosion;
const random = () => Math.random() * 2 - 1;

export function createBombView(world) {
  const nose = new THREE.Vector3(0, 0, -1), dir = new THREE.Vector3();
  const bodies = Array.from({ length: BODIES }, () => {
    const holder = new THREE.Group();
    const folded = buildBomb(false), open = buildBomb(true);
    holder.add(folded, open);
    holder.visible = false;
    world.add(holder);
    return { holder, folded, open };
  });
  const rings = Array.from({ length: RINGS }, () => {
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 48).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    mesh.visible = false;
    world.add(mesh);
    return { mesh, age: 99 };
  });
  const scorch = new THREE.MeshBasicMaterial({ color: 0x0a0806, transparent: true, opacity: 0.75, depthWrite: false });
  const marks = Array.from({ length: MARKS }, () => {
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(9, 20).rotateX(-Math.PI / 2), scorch);
    mesh.visible = false;
    world.add(mesh);
    return mesh;
  });
  let nextMark = 0, nextRing = 0;

  const smoke = createBillboards({ most: 220 });
  const fire = createBillboards({ most: 120, additive: true });
  smoke.mesh.visible = fire.mesh.visible = false;
  world.add(smoke.mesh, fire.mesh);
  const smokes = [], fires = []; // { x, y, z, vx, vy, vz, age, life, from, to, alpha, colour }

  function puff(pool, most, p) {
    if (pool.length >= most) pool.shift();
    pool.push({ age: 0, ...p });
  }

  function burst([n, e, u]) {
    const x = e, y = u, z = -n;
    puff(fires, 120, { x, y: y + 6, z, vx: 0, vy: 0, vz: 0, life: 0.3, from: E.flash * 0.6, to: E.flash, alpha: 1, colour: [1, 0.9, 0.65] });
    for (let k = 0; k < 24; k++) {
      puff(fires, 120, { x: x + random() * 3, y: y + 2, z: z + random() * 3, vx: random() * 14, vy: 4 + Math.random() * 18, vz: random() * 14, life: 0.6 + Math.random(), from: E.fire * 0.3, to: E.fire * (0.5 + Math.random() / 2), alpha: 0.8, colour: [1, 0.45, 0.08] });
    }
    for (let k = 0; k < 40; k++) { // earth thrown out low and wide
      const a = Math.random() * Math.PI * 2, out = 8 + Math.random() * 22;
      puff(smokes, 220, { x, y: y + 2, z, vx: Math.cos(a) * out, vy: 2 + Math.random() * 6, vz: Math.sin(a) * out, life: 5 + Math.random() * 5, from: 5, to: E.smoke * 0.6, alpha: 0.75, colour: [0.3, 0.24, 0.17] });
    }
    for (let k = 0; k < 40; k++) { // and the dark column that stands over it
      const rise = (k / 40) * E.column;
      puff(smokes, 220, { x: x + random() * 5, y: y + 3 + rise * 0.4, z: z + random() * 5, vx: random() * 2, vy: rise * 0.35, vz: random() * 2, life: E.life * (0.6 + Math.random() * 0.4), from: 8, to: E.smoke * (0.6 + Math.random() * 0.5), alpha: 0.7, colour: [0.13, 0.12, 0.11] });
    }
    const ring = rings[nextRing++ % RINGS];
    ring.age = 0;
    ring.mesh.position.set(x, y + 1, z);
    ring.mesh.visible = true;
    const mark = marks[nextMark++ % MARKS];
    mark.position.set(x, y + 0.2, z);
    mark.visible = true;
  }

  function draw(pool, sprites, dt) {
    for (let i = pool.length - 1; i >= 0; i--) if ((pool[i].age += dt) > pool[i].life) pool.splice(i, 1);
    sprites.begin();
    for (const p of pool) {
      const slow = Math.exp(-dt * 1.2); // thrown out fast, then hanging
      p.vx *= slow; p.vy *= slow; p.vz *= slow;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const t = p.age / p.life;
      sprites.add(p.x, p.y, p.z, p.from + (p.to - p.from) * Math.sqrt(t), ...p.colour, p.alpha * (1 - t * t));
    }
    sprites.end();
    sprites.mesh.visible = pool.length > 0;
  }

  // flying: the bombs from bomb-flight.js. bursts: [[n, e, u]] since the last frame.
  function update(dt, flying, bursts) {
    bodies.forEach((b, i) => {
      const bomb = flying[i];
      b.holder.visible = !!bomb;
      if (!bomb) return;
      const [n, e, u] = bomb.p;
      b.holder.position.set(e, u, -n);
      dir.set(bomb.v[1], bomb.v[2], -bomb.v[0]).normalize();
      b.holder.quaternion.setFromUnitVectors(nose, dir);
      b.open.visible = bomb.age > 0.5;
      b.folded.visible = !b.open.visible;
    });
    bursts.forEach(burst);
    for (const r of rings) {
      if (r.age >= 99) continue;
      r.age += dt;
      if (r.age > 0.7) { r.age = 99; r.mesh.visible = false; continue; }
      r.mesh.scale.setScalar(4 + E.ring * Math.sqrt(r.age / 0.7));
      r.mesh.material.opacity = 0.7 * (1 - r.age / 0.7);
    }
    draw(smokes, smoke, dt);
    draw(fires, fire, dt);
  }

  function clear() {
    smokes.length = fires.length = 0;
    for (const s of [smoke, fire]) { s.begin(); s.end(); s.mesh.visible = false; }
    for (const b of bodies) b.holder.visible = false;
    for (const r of rings) { r.age = 99; r.mesh.visible = false; }
    for (const m of marks) m.visible = false;
  }

  return { update, clear };
}
