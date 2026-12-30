// What the crash replay records of every missile in the air: where it was, when it left and when it
// ended, whether it burst, and where along its path it left smoke. Read back at any time, in any
// order. No graphics code.
import { MISSILES } from '../config/missile.js';

const KEYS = ['n', 'e', 'u', 'vn', 've', 'vu', 'age'];
const S = MISSILES.smoke;
// A repeatable scatter from -1 to 1, so a puff is in the same place each time it is drawn.
export const scatter = (i) => { const x = Math.sin(i * 12.9898) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };

// seconds: how much of the past the recording keeps.
export function createMissileLog(timeline, seconds) {
  const pool = [];          // every record ever made, reused once it is older than the recording
  let flying = new Map();   // missile id -> its record, while it is in the air
  const row = new Float64Array(KEYS.length);

  const stale = (r) => r.id === null || (r.died !== null && r.died < timeline.now() - seconds - S.life);

  function start(m) {
    let r = pool.find(stale);
    if (!r) pool.push(r = { id: null, track: timeline.track({ size: KEYS.length }), puffs: [] });
    Object.assign(r, { id: m.id, type: m.type, born: timeline.now(), died: null, burst: false, m, last: null, puffs: [] });
    flying.set(m.id, r);
    return r;
  }

  function write(r) {
    const m = r.m;
    KEYS.forEach((key, k) => { row[k] = m[key]; });
    r.track.write(row);
  }

  // Puffs every S.spacing metres while the motor burns, starting behind the flame.
  function smoke(r) {
    const m = r.m, M = MISSILES[m.type];
    const drop = M.drop ?? MISSILES.drop;
    const speed = Math.hypot(m.vn, m.ve, m.vu) || 1;
    const back = M.length / 2 + (M.plume?.flame.length ?? 0);
    const at = [m.n - (m.vn / speed) * back, m.e - (m.ve / speed) * back, m.u - (m.vu / speed) * back];
    const lit = m.age > drop && m.age - drop < M.burn;
    if (!lit) { r.last = null; return; }
    const now = timeline.now();
    if (!r.last) { r.last = { at, t: now }; return; }
    const from = r.last.at, gap = Math.hypot(at[0] - from[0], at[1] - from[1], at[2] - from[2]);
    const steps = Math.floor(gap / S.spacing);
    if (!steps) return;
    const when = r.last.t;
    let point = from, t = when;
    for (let k = 1; k <= steps; k++) {
      const f = (k * S.spacing) / gap;
      point = from.map((x, j) => x + (at[j] - x) * f);
      t = when + (now - when) * f;
      r.puffs.push({ t, n: point[0], e: point[1], u: point[2] });
    }
    r.last = { at: point, t };
  }

  return {
    // After each physics step of flight. list: every missile in the air, as sim/missile.js has them.
    step(list) {
      const still = new Map();
      for (const m of list) {
        const r = flying.get(m.id) ?? start(m);
        r.m = m;
        write(r);
        smoke(r);
        still.set(m.id, r);
      }
      // Gone since the last step. The missile itself still holds where it ended.
      for (const [id, r] of flying) {
        if (still.has(id)) continue;
        const m = r.m;
        write(r);
        r.died = timeline.now();
        r.end = [m.n, m.e, m.u];
        r.burst = !(m.decoyed && (m.target === null || m.lure)); // as sim/missile.js: one drawn off never bursts
        r.m = null;
      }
      flying = still;
    },
    list: () => pool.filter((r) => r.id !== null),
    byId: (id) => pool.find((r) => r.id === id) ?? null,
    // Where record r's missile was at time t ({ type, n, e, u, vn, ve, vu, age }), or null if it was
    // not in the air then.
    read(r, t) {
      if (t < r.born - 1e-9 || (r.died !== null && t >= r.died - 1e-9) || !r.track.read(t, row)) return null;
      const out = { type: r.type };
      KEYS.forEach((key, k) => { out[key] = row[k]; });
      return out;
    },
    // Where it was, or the nearest it ever was: for the camera, before it left and after it ended.
    place(r, t) {
      const within = Math.min(r.died ?? timeline.now(), Math.max(r.born, t));
      if (!r.track.read(within, row)) return r.end ?? [0, 0, 0, 0, 0];
      return [row[0], row[1], row[2], row[3], row[4]];
    },
    reset() {
      flying = new Map();
      for (const r of pool) { r.id = null; r.puffs = []; r.m = null; }
    },
  };
}
