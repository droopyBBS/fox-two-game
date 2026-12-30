// One ZSU-23-4: where its four barrels point, when it fires a burst, and its rounds in the air. Its hits
// go to your jet the same way an enemy jet's cannon does (sim/your-jet.js). North, east, up in metres.
// No graphics code.
import { DEFENCES } from '../config/defences.js';
import { HITBOX } from '../config/hitbox.js';
import { passes } from './gun.js';
import { heightAt } from './terrain.js';

const G = 9.80665;
const A = DEFENCES.aaa;
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const angle = (a, b) => Math.acos(Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));

// The direction to fire in to meet something at p moving at v, allowing for drag and drop.
export function lead(muzzle, p, v) {
  let t = 0, aim = p;
  for (let k = 0; k < 5; k++) {
    aim = [p[0] + v[0] * t, p[1] + v[1] * t, p[2] + v[2] * t];
    const far = Math.hypot(aim[0] - muzzle[0], aim[1] - muzzle[1], aim[2] - muzzle[2]);
    t = (Math.exp(A.drag * far) - 1) / (A.drag * A.speed);
  }
  return unit([aim[0] - muzzle[0], aim[1] - muzzle[1], aim[2] + 0.45 * G * t * t - muzzle[2]]);
}

export function createDefenceGun(muzzle, random = Math.random) {
  const rounds = []; // { n, e, u, vn, ve, vu, age, tracer }
  let aim = [-1, 0, 0]; // where the barrels point: south, to begin with
  let track = null;     // your speed as the radar has it
  let burst = 0, rest = 0, owed = 0, count = 0, spent = 0;
  let error = [0, 0, 0];
  const between = ([least, most]) => least + random() * (most - least);
  const off = (size) => (random() * 2 - 1) * size;

  // Turns the barrels and fires. me: your body (sim/bandit.js) while the radar holds you, else null.
  // ready: the crew may fire.
  function lay(dt, me, ready) {
    let wanted = null;
    if (me) {
      const v = [me.vn, me.ve, me.vu];
      track = track ? track.map((x, k) => x + (v[k] - x) * Math.min(1, dt / A.lag)) : v;
      wanted = lead(muzzle, [me.north, me.east, me.altitude], track);
      const away = angle(aim, wanted), turn = Math.min(1, (A.slew * dt) / (away || 1));
      aim = unit(aim.map((x, k) => x + (wanted[k] - x) * turn));
    } else track = null;
    rest -= dt;
    if (burst <= 0 && rest <= 0 && ready && wanted && angle(aim, wanted) < A.onTarget) {
      burst = between(A.burst);
      error = [off(A.error), off(A.error), off(A.error)];
    }
    if (burst <= 0) { owed = 0; return; }
    burst -= dt;
    if (burst <= 0) rest = between(A.rest);
    owed += A.rate * dt;
    while (owed >= 1) {
      owed--;
      const way = unit(aim.map((x, k) => x + error[k] + off(A.spread)));
      rounds.push({ aim: way, n: muzzle[0], e: muzzle[1], u: muzzle[2], vn: way[0] * A.speed, ve: way[1] * A.speed, vu: way[2] * A.speed, age: 0, tick: 0, tracer: count++ % A.tracerEvery === 0 });
    }
  }

  // Moves the rounds on. you: createYourJet's view, or null when nothing of yours can be hit.
  // puffs: where rounds burst themselves are added to it.
  function fly(dt, you, seconds, puffs) {
    if (!rounds.length) return;
    let target = you?.list()[0] ?? null;
    for (let k = rounds.length - 1; k >= 0; k--) {
      const r = rounds[k];
      const slow = A.drag * Math.hypot(r.vn, r.ve, r.vu) * dt;
      r.vn -= r.vn * slow;
      r.ve -= r.ve * slow;
      r.vu -= r.vu * slow + G * dt;
      const n = r.n, e = r.e, u = r.u;
      r.n += r.vn * dt; r.e += r.ve * dt; r.u += r.vu * dt;
      r.age += dt;
      let done = r.age > A.selfDestruct;
      if (done && spent++ % A.puffEvery === 0) puffs.push([r.n, r.e, r.u]);
      // The land is costly to ask about: a falling round looks only now and then.
      if (!done && r.vu < 0 && ++r.tick % 8 === 0) done = r.u < heightAt(r.n, r.e);
      if (!done && target) {
        const me = target.at;
        if (Math.abs(me.north - r.n) < HITBOX.reach + 20 && Math.abs(me.east - r.e) < HITBOX.reach + 20 && Math.abs(me.altitude - r.u) < HITBOX.reach + 20) {
          // Where the round started, as your jet saw it: you moved during the step too.
          const from = [n + me.vn * dt, e + me.ve * dt, -(u + me.vu * dt)], to = [r.n, r.e, -r.u];
          if (target.balls.some((c) => passes(from, to, c, c[3]))) {
            done = true;
            if (random() < A.bite && you.hit(0, seconds, 1)) target = null;
          }
        }
      }
      if (done) rounds.splice(k, 1);
    }
  }

  return {
    lay, fly,
    // Nothing to shoot at, or knocked out: the burst ends here. Rounds already out fly on.
    stop() { burst = owed = 0; track = null; },
    muzzle,
    rounds: () => rounds,
    firing: () => burst > 0,
    reset() { rounds.length = 0; burst = rest = owed = count = spent = 0; track = null; aim = [-1, 0, 0]; },
  };
}
