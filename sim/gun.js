// The cannon: rounds leaving the muzzle, flying under drag and gravity, and striking jets (sim/sky.js
// says which) and the vehicles on the ground. Positions are north, east, up in metres. No graphics code.
import { GUN } from '../config/gun.js';
import { HITBOX } from '../config/hitbox.js';
import { turn } from './hitbox.js';
import { heightAt } from './terrain.js';
import { sky } from './sky.js';

const G = 9.80665;

// Does the straight run from a to b (north, east, down) pass within r of the point c?
export function passes(a, b, c, r) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const length2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
  const t = length2 > 0 ? Math.min(1, Math.max(0, ((c[0] - a[0]) * d[0] + (c[1] - a[1]) * d[1] + (c[2] - a[2]) * d[2]) / length2)) : 0;
  return Math.hypot(a[0] + d[0] * t - c[0], a[1] + d[1] * t - c[1], a[2] + d[2] * t - c[2]) < r;
}

// How long the glowing streak behind a round is, in metres. It lies along b.aim (the way the barrel
// pointed, north, east, up) and never reaches back past the gun: a longer one, or one along the
// round's path over the ground, ran back into the cockpit when the jet was pulling g.
export const streakLength = (b) => Math.min(Math.hypot(b.vn, b.ve, b.vu) * GUN.tracer.streak, GUN.muzzleSpeed * b.age);

// targets: who can be hit, as sim/sky.js (the enemy's gun is given only you).
// spec(): the gun's numbers, as config/gun.js (an enemy's gun may differ from yours).
export function createGun(targets = sky, spec = () => GUN) {
  let rounds = spec().rounds;
  let owed = 0;   // rounds due but not yet fired
  let count = 0;  // rounds fired this flight, to pick the tracers
  let firing = false;
  const bullets = []; // { n, e, u, vn, ve, vu, aim, age, tracer }
  let struck = [];    // where rounds struck since last asked, for the crash replay

  // own: { q, north, east, up, vn, ve, vu } of the jet's centre of gravity, velocity over the ground.
  function emit(dt, own) {
    const N = spec();
    const [mn, me, md] = turn(own.q, N.muzzle);
    const nose = turn(own.q, [1, 0, 0]), right = turn(own.q, [0, 1, 0]), down = turn(own.q, [0, 0, 1]);
    const due = Math.floor(owed);
    for (let j = 0; j < due && rounds > 0; j++) {
      const age = dt * (1 - (j + 0.5) / due); // fired this long ago, within this step
      const a = (Math.random() * 2 - 1) * N.spread, b = (Math.random() * 2 - 1) * N.spread;
      const way = nose.map((x, k) => x + right[k] * a + down[k] * b);
      const length = Math.hypot(...way);
      const out = way.map((x) => (x / length) * N.muzzleSpeed);
      bullets.push({
        n: own.north + mn + out[0] * age, e: own.east + me + out[1] * age, u: own.up - md - out[2] * age,
        vn: own.vn + out[0], ve: own.ve + out[1], vu: own.vu - out[2],
        aim: [out[0] / N.muzzleSpeed, out[1] / N.muzzleSpeed, -out[2] / N.muzzleSpeed],
        age, tracer: count % N.tracerEvery === 0,
      });
      count++;
      rounds--;
      owed--;
    }
    if (rounds <= 0) owed = 0;
  }

  // Moves every round on by dt. Returns { hits: [{ jet or ground, at }], downed: [{ jet, at }] }, at as [north, east, up].
  function fly(dt, seconds) {
    const result = { hits: [], downed: [] };
    if (!bullets.length) return result;
    const N = spec();
    const live = targets.list(seconds);
    for (let k = bullets.length - 1; k >= 0; k--) {
      const b = bullets[k];
      const slow = N.drag * Math.hypot(b.vn, b.ve, b.vu) * dt;
      b.vn -= b.vn * slow;
      b.ve -= b.ve * slow;
      b.vu -= b.vu * slow + G * dt;
      const from = [b.n, b.e, -b.u];
      b.n += b.vn * dt; b.e += b.ve * dt; b.u += b.vu * dt;
      b.age += dt;
      const to = [b.n, b.e, -b.u];
      // Vehicles first: a round crosses one and is in the ground within the same step.
      const vehicle = targets.ground?.strike([from[0], from[1], -from[2]], [b.n, b.e, b.u], N.damage, seconds);
      if (vehicle) result.hits.push({ ground: vehicle.id, at: vehicle.at });
      let spent = !!vehicle || b.age > N.life || b.u < heightAt(b.n, b.e);
      for (const target of spent ? [] : live) {
        if (Math.hypot(target.at.north - b.n, target.at.east - b.e, target.at.altitude - b.u) > HITBOX.reach + 10) continue;
        if (!target.balls.some((c) => passes(from, to, c, c[3] + N.roundRadius))) continue;
        const at = [b.n, b.e, b.u];
        result.hits.push({ jet: target.i, at });
        if (targets.hit(target.i, seconds, N.damage)) {
          result.downed.push({ jet: target.i, at: [target.at.north, target.at.east, target.at.altitude] });
          live.splice(live.indexOf(target), 1);
        }
        spent = true;
        break;
      }
      if (spent) bullets.splice(k, 1);
    }
    return result;
  }

  // dt seconds; trigger: held; own: see emit; seconds: the circling jets' clock.
  function step(dt, trigger, own, seconds) {
    firing = trigger && rounds > 0;
    if (firing) { owed += spec().rate * dt; emit(dt, own); } else owed = 0;
    const out = fly(dt, seconds);
    for (const h of out.hits) if (struck.length < 64) struck.push(h.at);
    return out;
  }

  return {
    step,
    bullets: () => bullets,
    spec,
    takeStruck() { const was = struck; if (was.length) struck = []; return was; },
    rounds: () => rounds,
    firing: () => firing,
    reset() { rounds = spec().rounds; owed = 0; count = 0; firing = false; bullets.length = 0; struck = []; targets.onReset?.(); },
  };
}
