// The other jets in the crash replay, drawn as they were at any moment of the recording: flying,
// parked, smoking with damage, or falling and burning once shot down; your own jet's smoke, and a
// flash on it each time you were hit. Everything is worked out from the recording, so any time can
// be drawn in any order. The recording is sim/replay-others.js.
import * as THREE from 'three';
import * as sim from '../sim/flight.js';
import { turn } from '../sim/hitbox.js';
import { scatter } from '../sim/replay-missiles.js';
import { noise } from '../sim/replay-noise.js';
import { WRECK } from '../config/wreck.js';
import { CRASH } from '../config/crash.js';
import { createBanditView } from './bandit-view.js';
import { ENEMY_LOOKS } from './enemy-look.js';
import { buildEnemyJet, buildEnemyWreck, SU27_NOZZLES } from './enemy-model.js';
import { charredJet } from './wreck-view.js';
import { MOST_JETS } from '../sim/kills.js';
import { TRAFFIC } from '../config/traffic.js';
import { createBillboards } from './billboards.js';

const T = CRASH.trails;
const FIRE = [1, 0.62, 0.14], BLACK = [0.04, 0.035, 0.03];
// By damage stage (sim/damage.js): shade and size in metres, as world/bandit-view.js.
const DAMAGE = [null, [0.6, 2.5], [0.3, 3.5], [0.07, 5]];

// most: smoke puffs at once.
export function createReplayJets(layer, most = T.most) {
  const views = new Map(); // 'number look' -> { view, gear }, for the jets seen flying
  const hulls = { f16: [], su27: [] }; // wrecks, shared out afresh each frame
  const MOST = { f16: TRAFFIC.count, su27: MOST_JETS };
  const used = { f16: 0, su27: 0 };
  let burnt = null; // the enemy's burnt-out jet, copied for each
  const smoke = createBillboards({ most });
  const fire = createBillboards({ most: most / 4 });
  const glow = createBillboards({ most: 64, additive: true, lumpy: false, minAngle: WRECK.fire.minAngle });
  fire.mesh.renderOrder = 6; // over the smoke
  glow.mesh.renderOrder = 7;
  layer.add(smoke.mesh, fire.mesh, glow.mesh);
  const state = new Float64Array(20); // a jet's pose the way world/bandit-view.js reads it

  // The model of one jet in the air, built the first time it is wanted.
  function viewFor({ id, look }) {
    const key = `${id} ${look}`;
    let made = views.get(key);
    if (made) return made;
    let view, gear = null;
    if (look === 'f16') view = createBanditView(layer);
    else if (id === 0) view = createBanditView(layer, ENEMY_LOOKS[look]()); // a fight's enemy
    else {
      const jet = buildEnemyJet();
      gear = jet.gear;
      view = createBanditView(layer, { model: jet.model, nozzles: SU27_NOZZLES });
    }
    views.set(key, made = { view, gear });
    return made;
  }

  // Wreck number n of this look, built the first time. Null past the most there can be.
  function hull(look, n) {
    const kind = look === 'f16' ? 'f16' : 'su27';
    if (n >= MOST[kind]) return null;
    if (hulls[kind][n]) return hulls[kind][n];
    const wreck = new THREE.Group();
    wreck.add(kind === 'f16' ? charredJet() : (burnt ??= buildEnemyWreck()).clone());
    wreck.rotation.order = 'YXZ';
    wreck.scale.setScalar(WRECK.side);
    wreck.visible = false;
    layer.add(wreck);
    return (hulls[kind][n] = wreck);
  }

  function puff(pool, [north, east, altitude], age, life, from, to, colour, alpha, i, rise) {
    if (age < 0 || age >= life) return;
    const t = age / life, spread = 1 + age * 1.5;
    pool.add(east + scatter(i) * spread, altitude + scatter(i + 1) * spread + rise * age, -north + scatter(i + 2) * spread,
      from + (to - from) * Math.sqrt(t), ...colour, alpha * Math.min(1, age * 12) * (1 - t ** 2));
  }

  // Puffs left every `every` seconds over the last `life`: at(time) says where and how, or null.
  function trail(now, every, life, at) {
    for (let k = Math.floor(now / every); k >= 0 && now - k * every < life; k--) at(k * every, now - k * every, k * 3);
  }

  // Your smoke, and an enemy's, while damaged.
  function damageTrail(read, now) {
    trail(now, T.damage.every, T.damage.life, (when, age, i) => {
      const at = read(when), S = at && DAMAGE[at.stage];
      if (S) puff(smoke, [at.north, at.east, at.altitude], age, T.damage.life, S[1] * 0.5, S[1] * 3.5, [S[0], S[0], S[0]], 0.6, i, 0);
    });
  }

  // age: seconds since it was hit; it goes on falling while the replay holds on its last moment.
  function drawWreck(wreck, age) {
    const now = wreck.path.at(age);
    const spot = (w) => [w.n, w.e, w.u];
    const F = WRECK.fire, S = WRECK.trail;
    if (!now.down) glow.add(now.e, now.u, -now.n, F.glow, 1, 0.45, 0.08, 0.8);
    if (age < 0.6) glow.add(now.e, now.u, -now.n, F.glow * 2 * (1 - age), 1, 0.75, 0.4, Math.max(0, 1 - age / 0.6));
    // The trail it left while falling.
    const falling = (when) => { const w = wreck.path.at(when); return w.down ? null : w; };
    trail(age, T.wreck.smokeEvery, S.life, (when, old, i) => {
      const w = falling(when);
      if (w) puff(smoke, spot(w), old, S.life, S.size[0], S.size[1], BLACK, S.opacity, i, S.rise);
    });
    trail(age, T.wreck.fireEvery, F.life, (when, old, i) => {
      const w = falling(when);
      if (w) puff(fire, spot(w), old, F.life, F.size, F.size * 0.45, FIRE, 0.9, i, 0);
    });
    if (!now.down || now.down.water) return;
    const down = now.down.age, G = WRECK.ground;
    if (down < 0.5) glow.add(now.e, now.u + 10, -now.n, WRECK.impact.flash * (0.5 + down), 1, 0.75, 0.4, 1 - down * 2);
    else glow.add(now.e, now.u + 6, -now.n, F.glow, 1, 0.4, 0.06, 0.6);
    trail(down, T.wreck.columnEvery, G.smokeLife, (when, old, i) =>
      puff(smoke, [now.n, now.e, now.u + 8], old, G.smokeLife, G.smokeSize[0], G.smokeSize[1], BLACK, G.opacity, i, G.smokeRise));
    trail(down, G.every, 0.9, (when, old, i) =>
      puff(fire, [now.n, now.e, now.u + 3], old, 0.9, G.flame, G.flame * 0.3, FIRE, 0.9, i, 12));
  }

  return {
    // Builds what a replay from `from` to `to` needs. Called while the screen is black, so that the
    // hitch is not on the frame of the crash.
    prepare(others, from, to) {
      const wrecked = { f16: 0, su27: 0 };
      for (const entry of others.list()) {
        const first = others.read(entry.id, from);
        if (first && !first.wreck) viewFor(entry);
        if (others.read(entry.id, to)?.wreck) hull(entry.look, wrecked[entry.look === 'f16' ? 'f16' : 'su27']++);
      }
    },
    // others: sim/replay-others.js. t: the recording's time. effects: seconds the replay has held there.
    draw(others, t, effects) {
      smoke.begin(); fire.begin(); glow.begin();
      used.f16 = used.su27 = 0;
      for (const entry of others.list()) {
        const at = others.read(entry.id, t);
        const { view, gear } = (at && !at.wreck ? viewFor(entry) : views.get(`${entry.id} ${entry.look}`)) ?? {};
        const flying = !!at && !at.wreck;
        if (flying) {
          state[sim.N] = at.north; state[sim.E] = at.east; state[sim.ALT] = at.altitude;
          [sim.Q0, sim.Q1, sim.Q2, sim.Q3].forEach((key, k) => { state[key] = at.q[k]; });
          gear?.(at.gear);
          // No time passes for it: its own smoke would only run forwards.
          view.update(0, { state, alive: true, burner: !!at.burner, firing: !!at.firing, stage: 0, flicker: noise(t + effects, entry.id) }, null);
        } else view?.update(0, null, null);
        view?.pose(flying, state, state, 1);
        if (at?.wreck) {
          const fallen = others.wreckOf(entry.id), w = fallen.path.at(at.age + effects);
          const wreck = hull(entry.look, used[entry.look === 'f16' ? 'f16' : 'su27']++);
          if (wreck) {
            wreck.visible = true;
            wreck.position.set(w.e, w.u, -w.n);
            wreck.rotation.set(w.pitch, -w.heading, -w.roll);
          }
          drawWreck(fallen, at.age + effects);
        }
        damageTrail((when) => {
          const then = others.read(entry.id, when);
          if (!then || then.wreck) return null;
          const [n, e, d] = turn(then.q, [-8, 0, 0]);
          return { north: then.north + n, east: then.east + e, altitude: then.altitude - d, stage: then.stage };
        }, t + effects);
      }
      for (const kind of ['f16', 'su27']) for (let n = used[kind]; n < hulls[kind].length; n++) hulls[kind][n].visible = false;
      damageTrail((when) => others.mine(when), t + effects);
      const here = others.mine(t);
      if (here) {
        for (const hit of others.hits(t - T.hit.seconds, t)) {
          const age = t - hit.t + effects;
          if (age < T.hit.seconds) glow.add(here.east, here.altitude, -here.north, T.hit.size * (0.5 + age / T.hit.seconds), 1, 0.8, 0.45, 1 - age / T.hit.seconds);
        }
      }
      smoke.end(); fire.end(); glow.end();
    },
    clear() {
      for (const { view } of views.values()) view.clear();
      for (const wreck of [...hulls.f16, ...hulls.su27]) wreck.visible = false;
      for (const b of [smoke, fire, glow]) { b.begin(); b.end(); }
    },
  };
}
