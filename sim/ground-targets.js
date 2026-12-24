// The vehicles on the ground: where each one is, how much it has taken, and whether it is alive.
// Cannon rounds (strike) and blasts (blast) both end up in damage(). Positions are north, east, up
// in metres; times are the traffic clock (sim/traffic.js). No graphics code.
import { GROUND_TARGETS as T } from '../config/ground-targets.js';
import { heightAt } from './terrain.js';

const RAD = Math.PI / 180;

function create() {
  const all = T.column.map((spot, id) => {
    const north = T.north + spot.north, east = T.east + spot.east;
    const { length, width, height, health } = T.kinds[spot.kind];
    const heading = spot.heading * RAD;
    return {
      id, kind: spot.kind, north, east, base: heightAt(north, east), heading,
      cos: Math.cos(heading), sin: Math.sin(heading),
      size: { length, width, height }, full: health, health, diedAt: null,
    };
  });
  // Everything is within this far of the middle: a round farther off is not looked at.
  const reach = Math.max(...all.map((t) => Math.hypot(t.north - T.north, t.east - T.east) + t.size.length));

  // A destroyed vehicle comes back whole after T.respawn seconds.
  function alive(t, seconds) {
    if (t.diedAt === null) return true;
    if (seconds >= t.diedAt && seconds - t.diedAt < T.respawn) return false;
    t.diedAt = null;
    t.health = t.full;
    return true;
  }

  // A point in this vehicle's own axes: [forward, right, up from its middle height].
  function local(t, [north, east, up]) {
    const n = north - t.north, e = east - t.east;
    return [n * t.cos + e * t.sin, e * t.cos - n * t.sin, up - t.base - t.size.height / 2];
  }
  const halves = (t) => [t.size.length / 2, t.size.width / 2, t.size.height / 2];

  // How far along the straight run from a to b (0..1) it first enters the vehicle's box, or null.
  function enters(t, a, b) {
    const from = local(t, a), to = local(t, b), half = halves(t);
    let near = 0, far = 1;
    for (let k = 0; k < 3; k++) {
      const d = to[k] - from[k];
      if (Math.abs(d) < 1e-9) {
        if (Math.abs(from[k]) > half[k]) return null;
        continue;
      }
      const one = (-half[k] - from[k]) / d, two = (half[k] - from[k]) / d;
      near = Math.max(near, Math.min(one, two));
      far = Math.min(far, Math.max(one, two));
      if (near > far) return null;
    }
    return near;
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
      if (Math.min(a[2], b[2]) > 50 || Math.hypot(b[0] - T.north, b[1] - T.east) > reach + 100) return null;
      let first = null, along = 2;
      for (const t of all) {
        const s = enters(t, a, b);
        if (s !== null && s < along) { along = s; first = t; }
      }
      if (!first) return null;
      const at = a.map((v, k) => v + (b[k] - v) * along);
      return { id: first.id, at, destroyed: damage(first.id, amount, seconds) };
    },
    // An explosion at { north, east, up }. Every vehicle within radius metres (measured to its box, not
    // its middle) takes strength x (1 - distance / radius). Returns the ids it destroyed.
    blast({ north, east, up }, radius, strength, seconds) {
      const destroyed = [];
      for (const t of all) {
        const p = local(t, [north, east, up]), half = halves(t);
        const away = Math.hypot(...p.map((v, k) => Math.max(0, Math.abs(v) - half[k])));
        if (away < radius && damage(t.id, strength * (1 - away / radius), seconds)) destroyed.push(t.id);
      }
      return destroyed;
    },
    // Every vehicle, for a sight to lock or a bomb to aim at. up is the middle of its box.
    list: (seconds) => all.map((t) => ({
      id: t.id, kind: t.kind, north: t.north, east: t.east, up: t.base + t.size.height / 2,
      heading: t.heading, size: { ...t.size }, alive: alive(t, seconds), health: t.health,
    })),
    // The traffic clock time vehicle id was destroyed, or null if it is whole. For the drawing.
    diedAt: (id, seconds) => (alive(all[id], seconds) ? null : all[id].diedAt),
    reset() { for (const t of all) { t.health = t.full; t.diedAt = null; } },
  };
}

export const groundTargets = create();
