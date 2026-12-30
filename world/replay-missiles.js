// The missiles in the crash replay, drawn as they were at any moment of the recording: body, motor
// flame and glow, smoke trail, and the flash and cloud where one burst. The recording is
// sim/replay-missiles.js; the look is shared with the live ones (missile-look.js).
import * as THREE from 'three';
import { MISSILES } from '../config/missile.js';
import { CRASH } from '../config/crash.js';
import { scatter } from '../sim/replay-missiles.js';
import { noise } from '../sim/replay-noise.js';
import { createMissileBody, drawMotorGlow, drawPuff } from './missile-look.js';
import { createBillboards } from './billboards.js';

const S = MISSILES.smoke, GLOW = MISSILES.glow;
const BODIES = 16, BLASTS = 8;
const B = CRASH.burst;

export function createReplayMissiles(layer) {
  const bodies = []; // built as they are first needed
  const smoke = createBillboards({ most: CRASH.trails.missilePuffs });
  const glow = createBillboards({ most: BODIES * 2 + BLASTS, additive: true, lumpy: false, minAngle: GLOW.minAngle });
  const fire = createBillboards({ most: BLASTS * B.puffs });
  fire.mesh.renderOrder = 6; // over the smoke
  layer.add(smoke.mesh, fire.mesh, glow.mesh);

  // A burst, age seconds old, at north n, east e, up u; i its number. Soft and small enough that
  // your jet is still seen through it.
  function burst(n, e, u, age, i) {
    const f = age / MISSILES.blast.life;
    if (age < B.flashTime) glow.add(e, u, -n, B.flash * (0.6 + age / B.flashTime), 1, 0.85, 0.55, 0.8 * (1 - age / B.flashTime));
    const out = B.spread * (1 - Math.exp(-age * 6)), size = B.puff * (0.4 + 0.6 * Math.sqrt(f));
    for (let k = 0; k < B.puffs; k++) {
      const s = i + k * 5;
      fire.add(e + scatter(s) * out, u + scatter(s + 1) * out, -n + scatter(s + 2) * out, size * (0.8 + scatter(s + 3) * 0.2),
        1 - 0.6 * f, 0.6 - 0.5 * f, 0.2 - 0.17 * f, B.opacity * (1 - f) ** 1.5);
    }
  }

  // One puff of record r, born at `born`, i its number: drifts as the live ones do.
  function puff(look, p, born, i, now, hot) {
    const age = now - born;
    if (age < 0 || age > S.life) return;
    drawPuff(smoke, { look, grow: 1.05 + scatter(i) * 0.25, hot, shade: look === S ? 1 : 0.975 + scatter(i + 1) * 0.045 },
      p.e + scatter(i + 2) * (0.25 + S.spread * age), p.u + S.rise * age + scatter(i + 3) * (0.25 + S.spread * 0.5 * age),
      -p.n + scatter(i + 4) * (0.25 + S.spread * age), age);
  }

  return {
    // log: sim/replay-missiles.js. t: the recording's time. effects: seconds the replay has held there.
    draw(log, t, effects) {
      const now = t + effects;
      let used = 0, blown = 0;
      smoke.begin(); fire.begin(); glow.begin();
      for (const r of log.list()) {
        if (r.born > now) continue;
        const look = MISSILES[r.type].plume ?? S;
        for (let k = 0; k < r.puffs.length; k++) {
          const p = r.puffs[k];
          if (p.t > t) break; // not flown yet
          puff(look, p, p.t, r.id * 977 + k, now, false);
        }
        const m = used < BODIES ? log.read(r, t) : null;
        if (m) {
          const body = bodies[used] ??= createMissileBody(layer);
          body.pose(m, (i) => noise(now, r.id * 7 + i));
          drawMotorGlow(glow, m, body);
          used++;
          const lit = m.age - (MISSILES[r.type].drop ?? MISSILES.drop);
          if (lit > 0 && lit < 0.4) glow.add(m.e, m.u, -m.n, 3 + lit * 22, 1, 0.8, 0.5, (1 - lit / 0.4) * 0.9);
        }
        if (r.died === null || !r.burst || r.died > t + 1e-9) continue;
        const age = now - r.died, [n, e, u] = r.end;
        for (let k = 0; k < 14; k++) puff(S, { n, e, u }, r.died, r.id * 613 + k, now, true);
        if (age < MISSILES.blast.life && blown++ < BLASTS) burst(n, e, u, age, r.id * 389);
      }
      for (let i = used; i < bodies.length; i++) bodies[i].mesh.visible = false;
      smoke.end(); fire.end(); glow.end();
    },
    clear() {
      for (const b of bodies) b.mesh.visible = false;
      for (const b of [smoke, fire, glow]) { b.begin(); b.end(); }
    },
  };
}
