// What the ground targets look like: the parked vehicles on their dirt track, the enemy base's
// defences (its shelters and runway are in enemy-base-view.js), and the fire and smoke of the destroyed. Sits in the world group, so it slides with the ground. It only watches
// sim/ground-targets.js, so anything that destroys a vehicle there gets the fire without more wiring.
import * as THREE from 'three';
import { GROUND_TARGETS as T } from '../config/ground-targets.js';
import { ENEMY_BASE as E } from '../config/enemy-base.js';
import { groundTargets } from '../sim/ground-targets.js';
import { buildVehicle } from './ground-target-models.js';
import { buildDefence } from './enemy-defence-models.js';
import { createEnemyBaseView } from './enemy-base-view.js';
import { createBillboards } from './billboards.js';

const random = () => Math.random() * 2 - 1;

// The dirt track under the column, with two wheel ruts. Flat on the floor, so like the floor it is
// drawn early and writes no depth.
function track() {
  const { width, before, after, colour, rut } = T.track;
  const from = Math.min(...T.column.map((v) => v.north)) - before, to = Math.max(...T.column.map((v) => v.north)) + after;
  const position = [], colours = [];
  const steps = 24;
  const ragged = (i, k) => Math.sin(i * 12.9 + k * 4.7) * 0.9 + Math.sin(i * 3.1 + k) * 0.5;
  for (const [offset, half, hex, edge] of [[0, width / 2, colour, 1], [-1, 0.35, rut, 0], [1, 0.35, rut, 0]]) {
    const c = new THREE.Color(hex);
    for (let i = 0; i < steps; i++) {
      const corner = (j, s) => {
        const end = j === 0 || j === steps ? 0.45 : 1; // narrower at both ends
        return [T.east + offset + s * (half * end + edge * ragged(j, s)), 0, -(T.north + from + ((to - from) * j) / steps)];
      };
      const a = corner(i, -1), b = corner(i, 1), d = corner(i + 1, 1), e = corner(i + 1, -1);
      for (const p of [a, b, d, a, d, e]) { position.push(...p); colours.push(c.r, c.g, c.b); }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ vertexColors: true, depthWrite: false }));
  mesh.renderOrder = -0.9;
  return mesh;
}

export function createGroundTargetView(world) {
  world.add(track());
  const enemy = createEnemyBaseView(world);
  const vehicles = groundTargets.list(0);
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  const whole = new THREE.Color(0xffffff), charred = new THREE.Color(T.burn.charred);

  // One instanced mesh for each kind of vehicle: two draw calls for the column, three for the defences.
  const slot = [];
  const matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), upAxis = new THREE.Vector3(0, 1, 0);
  const at = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  for (const [kind, build] of Object.entries({ ...buildVehicle, ...buildDefence })) {
    const these = vehicles.filter((v) => v.kind === kind);
    const mesh = new THREE.InstancedMesh(build(), material, these.length);
    these.forEach((v, i) => {
      turn.setFromAxisAngle(upAxis, -v.heading);
      at.set(v.east, v.up - v.size.height / 2, -v.north);
      mesh.setMatrixAt(i, matrix.compose(at, turn, one));
      mesh.setColorAt(i, whole);
      slot[v.id] = { mesh, i };
    });
    mesh.userData.hot = true; // white-hot on the targeting pod (world/pod-view.js)
    mesh.computeBoundingSphere(); // so it is not drawn when you look elsewhere
    world.add(mesh);
  }

  const B = T.burn;
  const smoke = createBillboards({ most: B.most.smoke });
  const fire = createBillboards({ most: B.most.fire });
  const glow = createBillboards({ most: vehicles.length, additive: true, lumpy: false, minAngle: B.glow.minAngle });
  fire.mesh.renderOrder = 6;
  glow.mesh.renderOrder = 7;
  for (const s of [smoke, fire, glow]) { s.mesh.visible = false; world.add(s.mesh); }

  const smokes = [], flames = [];
  let past = null; // { diedAt(id), craters() } while the crash replay shows an earlier moment
  const burnt = vehicles.map(() => false); // which are painted charred
  const seen = vehicles.map(() => null); // the death each vehicle is drawn for
  const timers = vehicles.map(() => ({ flame: 0, smoke: 0 }));
  let last = null;

  function puff(pool, most, p) {
    if (pool.length >= most) pool.shift();
    pool.push({ age: 0, vx: 0, vy: 0, vz: 0, ...p });
  }

  function char(id, burnt_) {
    if (!slot[id] || burnt[id] === burnt_) return; // a shelter: enemy-base-view.js swaps it for rubble
    burnt[id] = burnt_;
    const { mesh, i } = slot[id];
    mesh.setColorAt(i, burnt_ ? charred : whole);
    mesh.instanceColor.needsUpdate = true;
  }

  function draw(pool, sprites, dt) {
    for (let i = pool.length - 1; i >= 0; i--) if ((pool[i].age += dt) > pool[i].life) pool.splice(i, 1);
    sprites.begin();
    for (const p of pool) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const t = p.age / p.life;
      const [r, g, b] = p.colour.map((c, k) => c + (p.end[k] - c) * Math.min(1, t * 2));
      sprites.add(p.x, p.y, p.z, p.from + (p.to - p.from) * Math.sqrt(t), r, g, b, p.alpha * Math.min(1, p.age * 12) * (1 - t * t));
    }
    sprites.end();
    sprites.mesh.visible = pool.length > 0;
  }

  const FIRE = { colour: [1, 0.62, 0.14], end: [0.75, 0.16, 0.02] };
  const BLACK = { colour: [0.03, 0.025, 0.02], end: [0.22, 0.21, 0.2] };

  // seconds: the traffic clock, so everything stops while the game is paused.
  function update(seconds) {
    const dt = last === null ? 0 : Math.min(0.1, Math.max(0, seconds - last));
    last = seconds;
    glow.begin();
    let glowing = 0;
    for (const v of vehicles) {
      const died = groundTargets.diedAt(v.id, seconds);
      const x = v.east, y = v.up, z = -v.north;
      if (died !== seen[v.id]) {
        seen[v.id] = died;
        char(v.id, died !== null);
        for (let k = 0; died !== null && k < B.burst.puffs; k++) {
          const speed = B.burst.speed * Math.random();
          puff(flames, B.most.fire, { x, y, z, vx: random() * speed, vy: Math.random() * speed, vz: random() * speed, life: B.burst.life * (0.5 + Math.random() / 2), from: B.burst.size * 0.5, to: B.burst.size, alpha: 0.95, ...FIRE });
        }
      }
      if (died === null) continue;
      // The base's things burn longer, and bigger or smaller by what they are.
      const big = E.kinds[v.kind]?.fire ?? 1, burn = E.kinds[v.kind] ? E.burn : B;
      const strength = Math.min(1, (burn.time - (seconds - died)) / burn.fade);
      if (strength <= 0) continue; // burnt out: the black hulk stays
      const clock = timers[v.id];
      clock.flame -= dt;
      clock.smoke -= dt;
      // The fire moves about the hull, along the vehicle's length.
      while (clock.flame <= 0) {
        clock.flame += B.flame.every;
        const along = random() * v.size.length * 0.3, size = B.flame.size * big * strength * (0.6 + Math.random() * 0.8);
        puff(flames, B.most.fire, { x: x + Math.sin(v.heading) * along + random(), y: y + 1, z: z - Math.cos(v.heading) * along + random(), vy: B.flame.rise * (0.6 + Math.random()), life: B.flame.life, from: size, to: size * 0.35, alpha: 0.9, ...FIRE });
      }
      while (clock.smoke <= 0) {
        clock.smoke += B.smoke.every;
        const S = B.smoke;
        puff(smokes, B.most.smoke, { x: x + random(), y: y + 2, z: z + random(), vx: S.drift + random() * 0.6, vy: S.rise + random(), vz: random() * 0.6, life: S.life, from: S.from * big, to: S.to * Math.sqrt(big) * (0.8 + Math.random() * 0.4), alpha: S.opacity * strength, ...BLACK });
      }
      glow.add(x, y + 1, z, B.glow.size * big * (0.8 + Math.random() * 0.3), 1, 0.45, 0.08, 0.6 * strength);
      glowing++;
    }
    enemy.update();
    glow.end();
    glow.mesh.visible = glowing > 0;
    draw(smokes, smoke, dt);
    draw(flames, fire, dt);
    if (past) showPast();
  }

  // As it was then: the hulks, shelters and craters. The replay draws its own fire and smoke.
  function showPast() {
    for (const v of vehicles) char(v.id, past.diedAt(v.id) !== null);
    enemy.update(past);
    for (const s of [smoke, fire, glow]) s.mesh.visible = false;
  }

  // then: what to show instead of now, or null to go back to now.
  function replay(then) {
    const was = past;
    past = then;
    if (past) return showPast();
    if (!was) return;
    for (const v of vehicles) char(v.id, seen[v.id] !== null);
    enemy.update();
  }

  function clear() {
    enemy.update();
    smokes.length = flames.length = 0;
    last = null;
    for (const v of vehicles) { seen[v.id] = null; char(v.id, false); timers[v.id].flame = timers[v.id].smoke = 0; }
    for (const s of [smoke, fire, glow]) { s.begin(); s.end(); s.mesh.visible = false; }
  }

  return { update, clear, replay };
}
