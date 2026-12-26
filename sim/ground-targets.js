// The things on the ground that can be destroyed: the parked column, and the enemy base's shelters and
// defences (which stay destroyed until the flight restarts). Where each one is, how much it has taken,
// and whether it is alive. Cannon rounds (strike) and blasts (blast) both end up in damage(). Positions are north, east, up
// in metres; times are the traffic clock (sim/traffic.js). No graphics code.
import { GROUND_TARGETS as T } from '../config/ground-targets.js';
import { ENEMY_BASE as E } from '../config/enemy-base.js';
import { heightAt } from './terrain.js';
import { enemyRunway } from './enemy-runway.js';

const RAD = Math.PI / 180;

function create() {
  // parts: the boxes a round or blast has to reach, [back, front, left, right, bottom, top].
  function make(id, kind, north, east, degrees, { length, width, height, health }, extra) {
    const heading = degrees * RAD;
    return {
      id, kind, north, east, base: heightAt(north, east), heading,
      cos: Math.cos(heading), sin: Math.sin(heading),
      size: { length, width, height }, full: health, health, diedAt: null, stays: false,
      parts: [[-length / 2, length / 2, -width / 2, width / 2, 0, height]], ...extra,
    };
  }
  const column = T.column.map((spot, id) => make(id, spot.kind, T.north + spot.north, T.east + spot.east, spot.heading, T.kinds[spot.kind]));
  const spots = [...E.hangars.map((h) => ({ kind: 'shelter', ...h })), ...E.defences.map((d) => ({ heading: E.defenceHeading, ...d }))];
  const base = spots.map((s, k) => make(column.length + k, s.kind, s.north, s.east, s.heading, E.kinds[s.kind],
    { stays: true, ...(s.kind === 'shelter' ? { parts: E.shelterParts, rubble: E.rubbleParts } : {}) }));
  const all = [...column, ...base];
  // Each group is within this far of its middle: a round farther off is not looked at.
  const groups = [[column, T], [base, E]].map(([members, at]) => ({
    members, north: at.north, east: at.east,
    reach: Math.max(...members.map((t) => Math.hypot(t.north - at.north, t.east - at.east) + t.size.length)),
  }));

  // A destroyed vehicle comes back whole after T.respawn seconds. The base's things do not.
  function alive(t, seconds) {
    if (t.diedAt === null) return true;
    if (t.stays || (seconds >= t.diedAt && seconds - t.diedAt < T.respawn)) return false;
    t.diedAt = null;
    t.health = t.full;
    return true;
  }

  // A point in this thing's own axes: [forward, right, up from its foot].
  function local(t, [north, east, up]) {
    const n = north - t.north, e = east - t.east;
    return [n * t.cos + e * t.sin, e * t.cos - n * t.sin, up - t.base];
  }
  // What is solid of it now: a destroyed shelter is only a low heap.
  const boxes = (t) => (t.health <= 0 && t.rubble) || t.parts;

  // How far along the straight run from a to b (0..1) it first enters one of its boxes, or null.
  function enters(t, a, b) {
    const from = local(t, a), to = local(t, b);
    let first = null;
    for (const box of boxes(t)) {
      let near = 0, far = 1;
      for (let k = 0; k < 3 && near <= far; k++) {
        const low = box[2 * k], high = box[2 * k + 1], d = to[k] - from[k];
        if (Math.abs(d) < 1e-9) {
          if (from[k] < low || from[k] > high) far = -1;
          continue;
        }
        const one = (low - from[k]) / d, two = (high - from[k]) / d;
        near = Math.max(near, Math.min(one, two));
        far = Math.min(far, Math.max(one, two));
      }
      if (near <= far && (first === null || near < first)) first = near;
    }
    return first;
  }

  // The one way anything gets hurt. True if this destroyed it.
  function damage(id, amount, seconds) {
    const t = all[id];
    if (!t || !alive(t, seconds) || !(amount > 0)) return false;
    t.health -= amount;
    if (t.health > 0) return false;
    t.health = 0;
    t.diedAt = seconds;
    return true;
  }

  return {
    damage,
    // A round's run from a to b ([north, east, up]) in one step. Returns { id, at, destroyed } for the
    // first vehicle it enters, at = the point where it went in, or null. A burnt hulk still stops rounds.
    strike(a, b, amount, seconds) {
      if (Math.min(a[2], b[2]) > 50) return null;
      const group = groups.find((g) => Math.hypot(b[0] - g.north, b[1] - g.east) <= g.reach + 100);
      if (!group) return null;
      let first = null, along = 2;
      for (const t of group.members) {
        const s = enters(t, a, b);
        if (s !== null && s < along) { along = s; first = t; }
      }
      if (!first) return null;
      const at = a.map((v, k) => v + (b[k] - v) * along);
      return { id: first.id, at, destroyed: damage(first.id, amount, seconds) };
    },
    // An explosion at { north, east, up }. Everything within radius metres (measured to its boxes, not
    // its middle) takes strength x (1 - distance / radius). Returns the ids it destroyed. On the enemy
    // runway it also leaves a crater.
    blast({ north, east, up }, radius, strength, seconds) {
      const destroyed = [];
      enemyRunway.blast({ north, east, up });
      for (const t of all) {
        const p = local(t, [north, east, up]);
        // To the whole of its footprint, so a bomb going off inside a shelter counts.
        const half = [t.size.length / 2, t.size.width / 2, t.size.height / 2];
        const away = Math.hypot(...[p[0], p[1], p[2] - half[2]].map((v, k) => Math.max(0, Math.abs(v) - half[k])));
        if (away < radius && damage(t.id, strength * (1 - away / radius), seconds)) destroyed.push(t.id);
      }
      return destroyed;
    },
    // Every one, for a sight to lock or a bomb to aim at. up is the middle of its box.
    list: (seconds) => all.map((t) => ({
      id: t.id, kind: t.kind, north: t.north, east: t.east, up: t.base + t.size.height / 2,
      heading: t.heading, size: { ...t.size }, alive: alive(t, seconds), health: t.health,
    })),
    // The traffic clock time vehicle id was destroyed, or null if it is whole. For the drawing.
    diedAt: (id, seconds) => (alive(all[id], seconds) ? null : all[id].diedAt),
    // The enemy base's shelters and defences (sim/enemy-base.js).
    base: () => base,
    resetBase() { for (const t of base) { t.health = t.full; t.diedAt = null; } },
    reset() { for (const t of all) { t.health = t.full; t.diedAt = null; } enemyRunway.reset(); },
  };
}

export const groundTargets = create();
