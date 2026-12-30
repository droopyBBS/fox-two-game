// What a shot-down jet looks like: the charred jet tumbling in a ball of fire, a long black smoke
// trail, then an explosion and a burning smoke column on land, or a great splash in the sea.
// Sits in the world group, so it slides with the ground. The fall itself is sim/wrecks.js.
import * as THREE from 'three';
import { WRECK } from '../config/wreck.js';
import { CG } from '../config/landing-gear.js';
import { TRAFFIC } from '../config/traffic.js';
import { createWrecks } from '../sim/wrecks.js';
import { booms } from '../sim/booms.js';
import { buildJet } from './traffic.js';
import { buildEnemyWreck } from './enemy-model.js';
import { MOST_JETS } from '../sim/kills.js';
import { createBillboards } from './billboards.js';
import { liveLayer } from './live-layer.js';

const G = 9.80665;
const random = () => Math.random() * 2 - 1;

// The F-16 burnt black, turning about its centre of gravity.
function buildCharredJet() {
  const model = buildJet();
  const [paint, ...glass] = model.children; // the painted solids come first, then the canopy glass
  model.remove(...glass); // it has burst
  paint.material = paint.material.clone();
  paint.material.color.set(WRECK.charred);
  model.position.set(-CG[0], -CG[1], -CG[2]); // so it tumbles about its centre of gravity
  return model;
}

// A copy of it that shares its shapes: the jet is built only once, for here and the crash replay.
let charred = null;
export const charredJet = () => (charred ??= buildCharredJet()).clone();

export function createWreckView(world) {
  const wrecks = createWrecks();
  const live = liveLayer(world); // out of sight during the crash replay, which draws its own
  const holder = (shape) => {
    const body = new THREE.Group();
    body.add(shape);
    body.rotation.order = 'YXZ';
    body.scale.setScalar(WRECK.side);
    body.visible = false;
    live.add(body);
    return body;
  };
  // Jets numbered past the circling ones are the enemy area's Su-27s (sim/sky.js).
  const bodies = Array.from({ length: TRAFFIC.count }, () => holder(charredJet()));
  const enemies = Array.from({ length: MOST_JETS - TRAFFIC.count }, () => holder(buildEnemyWreck()));
  let su27 = null; // a fight's Su-27 enemy, built when one is first shot down

  const smoke = createBillboards({ most: WRECK.most.smoke });
  const fire = createBillboards({ most: WRECK.most.fire });
  const glow = createBillboards({ most: TRAFFIC.count * 3, additive: true, lumpy: false, minAngle: WRECK.fire.minAngle });
  fire.mesh.renderOrder = 6; // over the smoke
  glow.mesh.renderOrder = 7;
  live.add(smoke.mesh, fire.mesh, glow.mesh);

  // Puffs in the air: { x, y, z, vx, vy, vz, age, life, from, to (size), colour: [r, g, b], end, alpha, fall }
  const smokes = [], flames = [];
  let tracks = new WeakMap(); // wreck -> where its last puffs were left, and its ground fire's timers

  function puff(pool, most, p) {
    if (pool.length >= most) pool.shift();
    pool.push({ vx: 0, vy: 0, vz: 0, age: 0, fall: 0, drag: 0, ...p });
  }
  const smokePuff = (p) => puff(smokes, WRECK.most.smoke, p);
  const firePuff = (p) => puff(flames, WRECK.most.fire, p);
  const FIRE = { colour: [1, 0.62, 0.14], end: [0.75, 0.16, 0.02] };
  const BLACK = { colour: [0.025, 0.02, 0.018], end: [0.2, 0.19, 0.18] };

  // A ball of fire flying apart at (x, y, z). up: it only goes upwards from the ground.
  function burst(x, y, z, B, up, carry = [0, 0, 0]) {
    for (let k = 0; k < B.puffs; k++) {
      const speed = B.speed * Math.random();
      const d = new THREE.Vector3(random(), up ? Math.random() : random(), random()).normalize().multiplyScalar(speed);
      firePuff({ x, y, z, vx: d.x + carry[0], vy: d.y + carry[1], vz: d.z + carry[2], drag: 1.5, life: B.life * (0.5 + Math.random() * 0.5), from: B.size * 0.8, to: B.size * (1.1 + Math.random() * 0.7), alpha: 0.95, ...FIRE });
      if (k % 2 === 0) smokePuff({ x, y, z, vx: d.x * 0.7 + carry[0], vy: d.y * 0.7 + 4, vz: d.z * 0.7 + carry[2], drag: 1.2, life: B.life * 3, from: B.size * 0.6, to: B.size * 2.2, alpha: 0.8, ...BLACK });
    }
  }

  function splash(x, z) {
    const S = WRECK.splash, white = { colour: [0.85, 0.9, 0.92], end: [0.7, 0.76, 0.8] };
    for (let k = 0; k < S.puffs; k++) {
      const a = Math.random() * Math.PI * 2, out = S.speed * S.spread * Math.random();
      firePuff({ x, y: 1, z, vx: Math.cos(a) * out, vy: S.speed * (0.25 + Math.random() * 0.75), vz: Math.sin(a) * out, fall: G, life: S.life * (0.6 + Math.random() * 0.4), from: S.size * 0.5, to: S.size * 2.2, alpha: S.opacity, ...white });
    }
  }

  // The flames and smoke a falling wreck leaves along its path, spaced by distance.
  function trail(w, track) {
    const F = WRECK.fire, T = WRECK.trail;
    for (const [key, spacing, leave] of [
      ['smoke', T.spacing, (x, y, z) => smokePuff({ x: x + random() * 2, y: y + random() * 2, z: z + random() * 2, vx: random() * 2, vy: T.rise + random(), vz: random() * 2, life: T.life, from: T.size[0], to: T.size[1] * (0.7 + Math.random() * 0.6), alpha: T.opacity, ...BLACK })],
      ['fire', F.spacing, (x, y, z) => firePuff({ x: x + random() * 2.5, y: y + random() * 2.5, z: z + random() * 2.5, life: F.life * (0.6 + Math.random() * 0.8), from: F.size, to: F.size * 0.45, alpha: 0.9, ...FIRE })],
    ]) {
      const last = track[key];
      const gap = Math.hypot(w.e - last[0], w.u - last[1], -w.n - last[2]);
      const steps = Math.min(40, Math.floor(gap / spacing));
      for (let k = 1; k <= steps; k++) {
        const t = (k * spacing) / gap;
        leave(last[0] + (w.e - last[0]) * t, last[1] + (w.u - last[1]) * t, last[2] + (-w.n - last[2]) * t);
      }
      // Move on by whole spacings, so the remainder counts next frame and the gaps stay even.
      const gone = steps ? Math.min(1, (steps * spacing) / gap) : 0;
      track[key] = [last[0] + (w.e - last[0]) * gone, last[1] + (w.u - last[1]) * gone, last[2] + (-w.n - last[2]) * gone];
    }
  }

  // The fire left burning on the land, with its column of smoke.
  function burnOnGround(w, track, dt) {
    const L = WRECK.ground;
    const strength = Math.min(1, (L.burn - w.down.age) / 20); // dies down at the end
    track.flame -= dt;
    track.column -= dt;
    while (track.flame <= 0) {
      track.flame += L.every;
      const size = L.flame * strength * (0.6 + Math.random() * 0.8);
      firePuff({ x: w.e + random() * 8, y: w.u + 3, z: -w.n + random() * 8, vy: 8 + Math.random() * 8, life: 0.9, from: size, to: size * 0.3, alpha: 0.9, ...FIRE });
    }
    while (track.column <= 0) {
      track.column += L.smokeEvery;
      smokePuff({ x: w.e + random() * 4, y: w.u + 8, z: -w.n + random() * 4, vx: 2 + random(), vy: L.smokeRise + random() * 3, vz: random(), life: L.smokeLife, from: L.smokeSize[0], to: L.smokeSize[1] * (0.8 + Math.random() * 0.4), alpha: L.opacity * strength, ...BLACK });
    }
  }

  function draw(pool, sprites, dt, curve) {
    for (let i = pool.length - 1; i >= 0; i--) if ((pool[i].age += dt) > pool[i].life) pool.splice(i, 1);
    sprites.begin();
    for (const p of pool) {
      const slow = Math.max(0, 1 - p.drag * dt);
      p.vx *= slow; p.vz *= slow; p.vy = p.vy * slow - p.fall * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.fall && p.y < 0.5) p.y = 0.5; // spray does not sink below the sea
      const t = p.age / p.life, c = Math.min(1, t * 2);
      sprites.add(p.x, p.y, p.z, p.from + (p.to - p.from) * curve(t),
        p.colour[0] + (p.end[0] - p.colour[0]) * c, p.colour[1] + (p.end[1] - p.colour[1]) * c, p.colour[2] + (p.end[2] - p.colour[2]) * c,
        p.alpha * Math.min(1, p.age * 12) * (1 - t ** 2));
    }
    sprites.end();
  }

  // seconds: the circling jets' clock, so everything stops while the game is paused.
  function update(seconds) {
    const { dt, hit, struck } = wrecks.update(seconds);
    for (const w of hit) {
      tracks.set(w, { smoke: [w.e, w.u, -w.n], fire: [w.e, w.u, -w.n], flame: 0, column: 0 });
      burst(w.e, w.u, -w.n, WRECK.ignite, false, [w.ve * 0.85, 0, -w.vn * 0.85]);
    }
    const ears = [world.position.z, -world.position.x, -world.position.y]; // the pilot: the world slides, they stay put
    for (const w of struck) {
      booms.add('wreck', [w.n, w.e, w.u], ears, seconds); // heard later
      if (w.down.water) splash(w.e, -w.n);
      else burst(w.e, w.u + 4, -w.n, WRECK.impact, true);
    }

    for (const body of [...bodies, ...enemies]) body.visible = false;
    if (su27) su27.visible = false;
    let used = 0, usedEnemy = 0;
    glow.begin();
    for (const w of wrecks.list) {
      const track = tracks.get(w);
      if (!w.down || struck.includes(w)) trail(w, track); // right down to the strike
      if (!w.down) {
        const body = w.look === 'su27' ? (su27 ??= holder(buildEnemyWreck())) : w.jet < TRAFFIC.count ? bodies[used++] : enemies[usedEnemy++];
        if (body) {
          body.visible = true;
          body.position.set(w.e, w.u, -w.n);
          body.rotation.set(w.pitch, -w.heading, -w.roll);
        }
        const flicker = 0.85 + Math.random() * 0.3;
        glow.add(w.e, w.u, -w.n, WRECK.fire.glow * flicker, 1, 0.45, 0.08, 0.8);
      } else if (!w.down.water) {
        burnOnGround(w, track, dt);
        if (w.down.age < 0.5) glow.add(w.e, w.u + 10, -w.n, WRECK.impact.flash * (0.5 + w.down.age), 1, 0.75, 0.4, 1 - w.down.age * 2);
        else glow.add(w.e, w.u + 6, -w.n, WRECK.fire.glow * (0.8 + Math.random() * 0.3), 1, 0.4, 0.06, 0.6 * Math.min(1, (WRECK.ground.burn - w.down.age) / 20));
      }
    }
    glow.end();

    draw(smokes, smoke, dt, Math.sqrt);
    draw(flames, fire, dt, (t) => t);
  }

  function clear() {
    wrecks.clear();
    smokes.length = flames.length = 0;
    tracks = new WeakMap();
    for (const sprites of [smoke, fire, glow]) { sprites.begin(); sprites.end(); }
    for (const body of [...bodies, ...enemies]) body.visible = false;
    if (su27) su27.visible = false;
  }

  return { update, clear };
}
