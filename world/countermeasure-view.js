// What chaff and flares look like: a flare is a fierce flickering light with a smoke trail; chaff is
// a spreading cloud of foil that glints. Sits in the world group, so it slides with the ground.
import { CM } from '../config/countermeasures.js';
import { createBillboards } from './billboards.js';

const PUFFS = 1200, SMOKE_LIFE = 2.5;

export function createCountermeasureView(world) {
  const glow = createBillboards({ most: 64, additive: true, lumpy: false, minAngle: 0.006 });
  const smoke = createBillboards({ most: PUFFS });
  const foil = createBillboards({ most: 24 * CM.chaff.bits, lumpy: false, minAngle: 0.0015 });
  world.add(smoke.mesh, foil.mesh, glow.mesh);
  const puffs = [];
  const scatter = new WeakMap(); // chaff item -> where its bits lie in the cloud

  // items: [{ type, p, v, age }] in flight.
  function update(dt, items) {
    glow.begin();
    foil.begin();
    for (const item of items) {
      const [n, e, u] = item.p;
      const flicker = 0.75 + Math.random() * 0.25;
      if (item.type === 'flare') {
        const F = CM.flare, fade = Math.min(1, (F.life - item.age) / 1);
        glow.add(e, u, -n, F.size * flicker, ...F.colour, fade);
        glow.add(e, u, -n, F.size * 0.3, 1, 1, 1, fade);
        // Puffs along the way it came, evenly spaced however fast it is going.
        const last = item.puffed ??= [n, e, u];
        const gap = Math.hypot(n - last[0], e - last[1], u - last[2]);
        for (let k = 1; k * F.smoke <= gap; k++) {
          const s = k * F.smoke / gap;
          if (puffs.length >= PUFFS) puffs.shift();
          puffs.push({ x: last[1] + (e - last[1]) * s, y: last[2] + (u - last[2]) * s, z: -(last[0] + (n - last[0]) * s), age: 0 });
        }
        if (gap >= F.smoke) item.puffed = [n, e, u];
      } else {
        const C = CM.chaff, t = item.age / C.life;
        let bits = scatter.get(item);
        if (!bits) scatter.set(item, bits = Array.from({ length: C.bits }, () => [Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5]));
        const wide = 0.5 + C.spread * Math.sqrt(t);
        for (const [x, y, z] of bits) {
          const glint = Math.random() < 0.15 ? 1.8 : 0.8; // a strip catching the light
          foil.add(e + x * wide, u + y * wide, -n + z * wide, C.size * glint, ...C.colour, Math.min(1, glint * (1 - t)));
        }
      }
    }
    glow.end();
    foil.end();

    smoke.begin();
    for (let i = puffs.length - 1; i >= 0; i--) if ((puffs[i].age += dt) > SMOKE_LIFE) puffs.splice(i, 1);
    for (const p of puffs) {
      const t = p.age / SMOKE_LIFE;
      smoke.add(p.x, p.y, p.z, 2 + 3 * Math.sqrt(t), 0.75, 0.75, 0.74, 0.5 * (1 - t));
    }
    smoke.end();
  }

  function clear() {
    puffs.length = 0;
    for (const b of [glow, foil, smoke]) { b.begin(); b.end(); }
  }

  return { update, clear };
}
