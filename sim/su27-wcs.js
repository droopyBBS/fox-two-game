// The Su-27's weapon control: what the picked missile's seeker or the radar has, how far it may be
// launched and whether the launch is allowed (ПР). The HUD, the radar page, the helmet ring and the
// sounds read info(). The helmet ring says where you look (setLook), the radar page what it has
// (setScope). No graphics code.
import { MISSILES } from '../config/missile.js';
import { SU27_WCS as W } from '../config/su27-weapons.js';
import { sky } from './sky.js';
import { SEARCHES } from './launch-zone.js';
import { turn } from './hitbox.js';
import { armament } from './arming.js';

const DEG = 180 / Math.PI;
const DT = 0.05;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const angle = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(a, b)))) * DEG; // between unit vectors

function create() {
  let look = null, scope = null; // where the helmet looks [forward, right, down], and the radar's picture
  let held = null, resting = null, rested = 0; // the R-73's helmet lock, and the jet the ring is resting on
  let info = empty();
  let reach = null; // the launch ranges worked out last: { id, weapon, rpi, rtr, wait, turn }

  // How far the picked missile reaches on this jet (sim/launch-zone.js, the same flight as the missile
  // flies): one of the two searches at a time, every W.every seconds. A seeker sees no farther than
  // its own range, whatever the missile could fly.
  function ranges(dt, M, weapon, seen) {
    if (reach?.id !== seen.id || reach.weapon !== weapon) reach = { id: seen.id, weapon, rpi: SEARCHES.rpi(M, seen.shot), rtr: SEARCHES.rtr(M, seen.shot), wait: W.every, turn: 0 };
    else if ((reach.wait -= dt) <= 0) {
      const name = reach.turn++ % 2 ? 'rtr' : 'rpi';
      reach[name] = SEARCHES[name](M, seen.shot);
      reach.wait += W.every;
    }
    const share = (seen.aspect + 1) / 2; // 0 head on, 1 tail on
    const cap = M.semiActive ? Infinity : M.head + (M.rear - M.head) * share;
    return { rmax: Math.min(reach.rpi, cap), rtr: Math.min(reach.rtr, cap) };
  }

  function empty() {
    return { combat: false, weapon: 'gun', mode: 'scan', target: null, dir: null, range: 0, closure: 0, rmax: 0, rtr: 0, rmin: 0, shoot: false, limit: false, helmet: false, guiding: false, beep: null };
  }

  // Jet i from the aircraft: unit vector in body axes, distance, how fast it closes, and its aspect
  // (-1 coming at us, +1 flying away). Null if it is down.
  function sight(i, own, seconds) {
    if (i === null || i === undefined || i >= sky.count() || sky.isDown(i, seconds)) return null;
    const a = sky.at(i, seconds), b = sky.at(i, seconds + DT);
    if (a.sheltered) return null; // no seeker sees into a standing shelter
    const to = [a.north - own.north, a.east - own.east, -(a.altitude - own.up)]; // north, east, down
    const range = Math.max(1, Math.hypot(...to));
    const los = to.map((x) => x / range);
    const v = [(b.north - a.north) / DT, (b.east - a.east) / DT, -(b.altitude - a.altitude) / DT];
    const speed = Math.max(1, Math.hypot(...v));
    const [q0, q1, q2, q3] = own.q;
    return {
      id: i, range, dir: turn([q0, -q1, -q2, -q3], los),
      closure: -dot([v[0] - own.vn, v[1] - own.ve, v[2] + own.vu], los),
      aspect: dot(v, los) / speed,
      // The shot as the launch-range search wants it.
      shot: { range, speed: Math.hypot(own.vn, own.ve, own.vu), altitude: own.up, targetAltitude: a.altitude, targetSpeed: Math.hypot(v[0], v[1]), angle: Math.acos(Math.max(-1, Math.min(1, -dot(v, los) / speed))) },
    };
  }

  // The jet nearest a direction, within a cone, inside the seeker's reach.
  function nearest(direction, cone, own, seconds) {
    let best = null, least = cone;
    for (let i = 0; i < sky.count(); i++) {
      const s = sight(i, own, seconds);
      if (!s || s.range > MISSILES.r73.head) continue;
      const off = angle(s.dir, direction);
      if (off < least) [best, least] = [s, off];
    }
    return best;
  }

  // The helmet: rest the ring on a jet and the seeker takes it; it keeps it while it can follow.
  function helmet(dt, own, seconds) {
    const on = look ? nearest(look, W.helmetCone, own, seconds) : null;
    const reach = on && angle(on.dir, [1, 0, 0]) <= W.helmetAngle;
    rested = reach && on.id === resting ? rested + dt : 0;
    resting = reach ? on.id : null;
    if (reach && rested >= W.helmetDwell) held = on.id;
    let kept = sight(held, own, seconds);
    if (!kept || kept.range > MISSILES.r73.head || angle(kept.dir, [1, 0, 0]) > W.holdAngle) { held = null; kept = null; }
    return { kept, limit: !!on && !reach };
  }

  // One physics step. weapon: the picked one; lock: the radar's jet or null; free: the pilot can act.
  // Returns the jet a launch would go for, or null when none is allowed.
  function step(dt, { weapon, own, lock, seconds, free, left }) {
    const combat = armament.master() === 'arm';
    const next = empty();
    Object.assign(next, { combat, weapon, guiding: info.guiding });
    info = next;
    if (!combat || weapon !== 'r73') held = resting = null;
    if (!combat || !free) return null;

    const radar = sight(lock, own, seconds);
    let seen = radar;
    if (weapon === 'r73') {
      const { kept, limit } = helmet(dt, own, seconds);
      next.helmet = !!look;
      next.limit = limit && !kept;
      // The helmet's choice first, then the radar's lock, then whatever is dead ahead.
      seen = kept ?? (radar && angle(radar.dir, [1, 0, 0]) <= W.helmetAngle ? radar : null)
        ?? nearest([1, 0, 0], W.boresightCone, own, seconds);
      next.mode = kept || (look && !radar) ? 'helmet' : radar ? 'stt' : 'scan';
    } else next.mode = weapon === 'gun' ? 'gun' : radar ? 'stt' : 'scan';
    if (!seen) return null;

    Object.assign(next, { target: seen.id, dir: seen.dir, range: seen.range, closure: seen.closure });
    const M = MISSILES[weapon];
    if (!M) return null; // the gun
    Object.assign(next, ranges(dt, M, weapon, seen));
    next.rmin = M.minRange;
    const off = angle(seen.dir, [1, 0, 0]);
    const inZone = seen.range <= next.rmax && seen.range >= next.rmin && off <= (weapon === 'r73' ? W.holdAngle : M.gimbal);
    next.shoot = inZone && left > 0;
    next.beep = left > 0 ? (next.shoot ? 'launch' : 'lock') : null;
    return next.shoot ? seen.id : null;
  }

  return {
    step,
    info: () => info,
    setLook(direction) { look = direction; },
    setScope(s) { scope = s; },
    scope: () => scope,
    // flying: the missiles in the air, to flash the attack mark while a semi-active one needs the lock.
    watch(flying, lock) { info.guiding = flying.some((m) => MISSILES[m.type].semiActive && m.target !== null && m.target === lock); },
    reset() { held = resting = reach = null; rested = 0; info = empty(); },
  };
}

export const su27Wcs = create();
