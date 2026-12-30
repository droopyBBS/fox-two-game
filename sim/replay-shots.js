// What the crash replay records of all cannon fire: every tracer round (yours and the enemy's) and
// every place a round struck. Read back at any time, in any order. No graphics code.
import { createRing } from './replay-ring.js';
import { heightAt } from './terrain.js';
import { CRASH } from '../config/crash.js';

const G = 9.80665;
// A tracer's row: when first seen, its place and speed then, the way the barrel pointed, when last
// seen, its age when first seen, and its gun's drag, muzzle speed and life.
const [T0, PN, PE, PU, VN, VE, VU, AN, AE, AU, LAST, AGE0, DRAG, MUZZLE, LIFE] = Array.from({ length: 15 }, (_, i) => i);

export function createShotLog(timeline) {
  const ring = createRing(CRASH.shots.tracers, 15);
  const struck = createRing(CRASH.shots.strikes, 4); // t, n, e, u
  const mark = {};
  const out = { n: 0, e: 0, u: 0, dn: 0, de: 0, du: 0, age: 0, speed: 0, muzzle: 0 };

  return {
    // After each physics step of flight. guns: every gun (sim/gun.js).
    step(guns) {
      const now = timeline.now(), d = ring.data;
      for (const gun of guns) {
        for (const at of gun.takeStruck()) {
          const k = struck.add(mark);
          struck.data[k] = now; struck.data[k + 1] = at[0]; struck.data[k + 2] = at[1]; struck.data[k + 3] = at[2];
        }
        const bullets = gun.bullets();
        if (!bullets.length) continue;
        const spec = gun.spec();
        for (const b of bullets) {
          if (!b.tracer) continue;
          let k = ring.find(b);
          if (k < 0) {
            k = ring.add(b);
            d[k + T0] = now; d[k + PN] = b.n; d[k + PE] = b.e; d[k + PU] = b.u;
            d[k + VN] = b.vn; d[k + VE] = b.ve; d[k + VU] = b.vu;
            d[k + AN] = b.aim[0]; d[k + AE] = b.aim[1]; d[k + AU] = b.aim[2];
            d[k + AGE0] = b.age; d[k + DRAG] = spec.drag; d[k + MUZZLE] = spec.muzzleSpeed; d[k + LIFE] = spec.life;
          }
          d[k + LAST] = now;
        }
      }
    },
    // Calls draw(round) for each tracer in the air at time t; held: seconds past the end of the
    // recording, for rounds still flying when it stopped. The round object is reused.
    tracers(t, held, draw) {
      const d = ring.data, end = timeline.now();
      for (let i = 0; i < ring.count(); i++) {
        const k = i * ring.size;
        const flying = held > 0 && d[k + LAST] >= end - 0.02; // still going when the recording stopped
        if (t > d[k + LAST] + 0.01 && !flying) continue;
        const since = t + (flying ? held : 0) - d[k + T0];
        const age = d[k + AGE0] + since;
        if (age < 0 || age > d[k + LIFE]) continue;
        const speed = Math.hypot(d[k + VN], d[k + VE], d[k + VU]) || 1;
        const slow = 1 + d[k + DRAG] * speed * Math.max(0, since);
        // Along its first line as far as drag lets it get, then down under gravity.
        const along = since > 0 ? Math.log(slow) / d[k + DRAG] / speed : since;
        out.n = d[k + PN] + d[k + VN] * along;
        out.e = d[k + PE] + d[k + VE] * along;
        out.u = d[k + PU] + d[k + VU] * along - (since > 0 ? 0.5 * G * since * since : 0);
        if (flying && out.u < heightAt(out.n, out.e)) continue;
        out.dn = d[k + AN]; out.de = d[k + AE]; out.du = d[k + AU];
        out.age = age; out.speed = speed / slow; out.muzzle = d[k + MUZZLE];
        draw(out);
      }
    },
    // draw(n, e, u, age) for each strike whose flash, `life` seconds long, shows at time t.
    strikes(t, life, draw) {
      const d = struck.data;
      for (let i = 0; i < struck.count(); i++) {
        const k = i * 4, age = t - d[k];
        if (age >= 0 && age < life) draw(d[k + 1], d[k + 2], d[k + 3], age);
      }
    },
    reset() { ring.clear(); struck.clear(); },
  };
}
