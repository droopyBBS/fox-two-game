// Bombs, their explosions and the fires of destroyed ground targets in the crash replay, drawn as
// they were at any moment. Each is worked out from its age alone, so any time can be drawn.
import * as THREE from 'three';
import { GBU12 as B } from '../config/gbu12.js';
import { GROUND_TARGETS as T } from '../config/ground-targets.js';
import { ENEMY_BASE as E } from '../config/enemy-base.js';
import { CRASH } from '../config/crash.js';
import { scatter } from '../sim/replay-missiles.js';
import { groundTargets } from '../sim/ground-targets.js';
import { clock } from '../sim/traffic.js';
import { buildBomb } from './bomb-model.js';
import { createBillboards } from './billboards.js';

const X = B.explosion, RINGS = 4, MARKS = 16;
const unit = (i) => (scatter(i) + 1) / 2; // 0 to 1

export function createReplayBlasts(layer) {
  const nose = new THREE.Vector3(0, 0, -1), dir = new THREE.Vector3();
  const bodies = []; // built as they are first needed
  const rings = Array.from({ length: RINGS }, () => {
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 48).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    mesh.visible = false;
    layer.add(mesh);
    return mesh;
  });
  const scorch = new THREE.MeshBasicMaterial({ color: 0x0a0806, transparent: true, opacity: 0.75, depthWrite: false });
  const disc = new THREE.CircleGeometry(9, 20).rotateX(-Math.PI / 2);
  const marks = Array.from({ length: MARKS }, () => {
    const mesh = new THREE.Mesh(disc, scorch);
    mesh.visible = false;
    layer.add(mesh);
    return mesh;
  });
  const smoke = createBillboards({ most: CRASH.shots.blastSmoke });
  const fire = createBillboards({ most: 500 });
  const glow = createBillboards({ most: 64, additive: true, lumpy: false, minAngle: T.burn.glow.minAngle });
  fire.mesh.renderOrder = 6;
  glow.mesh.renderOrder = 7;
  layer.add(smoke.mesh, fire.mesh, glow.mesh);
  let things = null; // the ground targets' places
  let ringsUsed = 0, marksUsed = 0;

  // One bomb going off at (n, e, u), `age` seconds ago; seed makes each look its own.
  function burst([n, e, u], age, seed) {
    const x = e, y = u, z = -n;
    if (age < 0.3) glow.add(x, y + 6, z, X.flash * (0.6 + age * 1.3), 1, 0.9, 0.65, 1 - age / 0.3);
    const gone = (1 - Math.exp(-age * 1.2)) / 1.2; // thrown out fast, then hanging
    for (let k = 0; k < 24; k++) {
      const i = seed + k * 7, life = 0.6 + unit(i);
      if (age >= life) continue;
      const t = age / life, size = X.fire * (0.3 + (0.2 + unit(i + 1) / 2) * Math.sqrt(t));
      fire.add(x + scatter(i + 2) * (3 + 14 * gone), y + 2 + (4 + unit(i + 3) * 18) * gone, z + scatter(i + 4) * (3 + 14 * gone), size, 1, 0.45, 0.08, 0.8 * (1 - t * t));
    }
    for (let k = 0; k < 40; k++) { // earth thrown out low and wide
      const i = seed + 200 + k * 7, life = 5 + unit(i) * 5;
      if (age >= life) continue;
      const t = age / life, a = unit(i + 1) * Math.PI * 2, out = (8 + unit(i + 2) * 22) * gone;
      smoke.add(x + Math.cos(a) * out, y + 2 + (2 + unit(i + 3) * 6) * gone, z + Math.sin(a) * out, 5 + (X.smoke * 0.6 - 5) * Math.sqrt(t), 0.3, 0.24, 0.17, 0.75 * (1 - t * t));
    }
    for (let k = 0; k < 40; k++) { // and the dark column that stands over it
      const i = seed + 500 + k * 7, life = X.life * (0.6 + unit(i) * 0.4), rise = (k / 40) * X.column;
      if (age >= life) continue;
      const t = age / life;
      smoke.add(x + scatter(i + 1) * (5 + 2 * gone), y + 3 + rise * (0.4 + 0.35 * gone), z + scatter(i + 2) * (5 + 2 * gone),
        8 + (X.smoke * (0.6 + unit(i + 3) * 0.5) - 8) * Math.sqrt(t), 0.13, 0.12, 0.11, 0.7 * (1 - t * t));
    }
    if (age < 0.7 && ringsUsed < RINGS) {
      const ring = rings[ringsUsed++];
      ring.visible = true;
      ring.position.set(x, y + 1, z);
      ring.scale.setScalar(4 + X.ring * Math.sqrt(age / 0.7));
      ring.material.opacity = 0.7 * (1 - age / 0.7);
    }
    if (marksUsed < MARKS) {
      const mark = marks[marksUsed++];
      mark.visible = true;
      mark.position.set(x, y + 0.2, z);
    }
  }

  // A destroyed ground target, `age` seconds after: the burst, then flames and a smoke column.
  function burning(v, age) {
    const x = v.east, y = v.up, z = -v.north;
    const big = E.kinds[v.kind]?.fire ?? 1, burn = E.kinds[v.kind] ? E.burn : T.burn;
    const F = T.burn.flame, S = T.burn.smoke, P = T.burn.burst, seed = v.id * 1009;
    for (let k = 0; k < P.puffs; k++) {
      const i = seed + k * 5, life = P.life * (0.5 + unit(i) / 2);
      if (age >= life) continue;
      const t = age / life, out = P.speed * age;
      fire.add(x + scatter(i + 1) * out, y + unit(i + 2) * out, z + scatter(i + 3) * out, P.size * (0.5 + 0.5 * Math.sqrt(t)), 1, 0.62 - 0.46 * t, 0.14 - 0.12 * t, 0.95 * (1 - t * t));
    }
    const strength = Math.min(1, (burn.time - age) / burn.fade);
    if (strength <= 0) return;
    for (let k = Math.floor(age / F.every); k >= 0 && age - k * F.every < F.life; k--) {
      const old = age - k * F.every, t = old / F.life, i = seed + (k % 997) * 3;
      const along = scatter(i) * v.size.length * 0.3, size = F.size * big * strength * (0.6 + unit(i + 1) * 0.8);
      fire.add(x + Math.sin(v.heading) * along + scatter(i + 2), y + 1 + F.rise * (0.6 + unit(i + 1)) * old, z - Math.cos(v.heading) * along + scatter(i + 2),
        size * (1 - 0.65 * Math.sqrt(t)), 1, 0.62 - 0.46 * t, 0.14 - 0.12 * t, 0.9 * (1 - t * t));
    }
    const every = S.every * 2; // half the live puffs, each a little thicker
    for (let k = Math.floor(age / every); k >= 0 && age - k * every < S.life; k--) {
      const old = age - k * every, t = old / S.life, i = seed + (k % 991) * 4, g = 0.03 + 0.19 * Math.min(1, t * 2);
      smoke.add(x + scatter(i) + S.drift * old, y + 2 + (S.rise + scatter(i + 1)) * old, z + scatter(i + 2),
        S.from * big + (S.to * Math.sqrt(big) - S.from * big) * Math.sqrt(t), g, g, g * 0.95, Math.min(0.9, S.opacity * 1.25) * strength * Math.min(1, old * 12) * (1 - t * t));
    }
    glow.add(x, y + 1, z, T.burn.glow.size * big, 1, 0.45, 0.08, 0.6 * strength);
  }

  return {
    // bombs: sim/replay-bombs.js. state: sim/replay-state.js. t: the recording's time.
    // held: seconds the replay has stood at its end.
    draw(bombs, state, t, held) {
      things ??= groundTargets.list(clock.seconds); // only their places; at the live clock, so none comes back early
      smoke.begin(); fire.begin(); glow.begin();
      ringsUsed = marksUsed = 0;
      for (let i = 0; i < bombs.slots; i++) {
        const b = bombs.read(i, t);
        if (!b) { if (bodies[i]) bodies[i].holder.visible = false; continue; }
        if (!bodies[i]) {
          const holder = new THREE.Group(), folded = buildBomb(false), open = buildBomb(true);
          holder.add(folded, open);
          layer.add(holder);
          bodies[i] = { holder, folded, open };
        }
        const body = bodies[i];
        body.holder.visible = true;
        body.holder.position.set(b[1], b[2], -b[0]);
        body.holder.quaternion.setFromUnitVectors(nose, dir.set(b[4], b[5], -b[3]).normalize());
        body.open.visible = b[6] > 0.5;
        body.folded.visible = !body.open.visible;
      }
      const bursts = bombs.bursts();
      for (let k = 0; k < bursts.length; k++) if (bursts[k].t <= t) burst(bursts[k].at, t + held - bursts[k].t, k * 1301 + 17);
      const seconds = state.clockAt(t) + held;
      for (let i = 0; i < things.length; i++) {
        const died = state.targetDied(things[i].id, t);
        if (died !== null) burning(things[i], Math.max(0, seconds - died));
      }
      for (let i = ringsUsed; i < RINGS; i++) rings[i].visible = false;
      for (let i = marksUsed; i < MARKS; i++) marks[i].visible = false;
      smoke.end(); fire.end(); glow.end();
    },
    clear() {
      for (const b of bodies) if (b) b.holder.visible = false;
      for (const m of [...rings, ...marks]) m.visible = false;
      for (const b of [smoke, fire, glow]) { b.begin(); b.end(); }
    },
  };
}
