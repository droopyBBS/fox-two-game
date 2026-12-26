// What the F-16 knows about an AIM-120 shot, for its HUD and radar page: the launch zone on the
// locked jet, where to steer, and how your missile in flight is getting on. No graphics code.
import { MISSILES } from '../config/missile.js';
import { AMRAAM_CUES as C } from '../config/amraam-cues.js';
import { SEARCHES, rminOf, predict } from './launch-zone.js';
import { turn } from './hitbox.js';
import { sky } from './sky.js';

const DEG = 180 / Math.PI;
const PARTS = Object.keys(SEARCHES);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// The geometry between you and the jet. own: { q, north, east, up, vn, ve, vu }.
// target: as sky.at() ({ north, east, altitude, vn, ve, vu }).
export function geometry(own, target) {
  const north = target.north - own.north, east = target.east - own.east, up = target.altitude - own.up;
  const range = Math.max(Math.hypot(north, east, up), 1);
  const bearing = Math.atan2(east, north);
  const course = Math.atan2(target.ve, target.vn);
  const targetSpeed = Math.hypot(target.vn, target.ve);
  const fromNose = wrap(bearing + Math.PI - course); // where you are, seen from it: + is its right
  const closure = ((own.vn - target.vn) * north + (own.ve - target.ve) * east + (own.vu - (target.vu ?? 0)) * up) / range;
  const nose = turn(own.q, [1, 0, 0]);
  return {
    range, closure, course, targetSpeed,
    azimuth: wrap(bearing - Math.atan2(nose[1], nose[0])), // radians, + to the right
    across: targetSpeed * Math.sin(course - bearing),      // its speed across your line of sight, + to the right
    angle: Math.abs(fromNose),                             // 0 nose on, PI running away
    side: fromNose < 0 ? 'L' : 'R',
    shot: { range, speed: Math.hypot(own.vn, own.ve, own.vu), altitude: own.up, targetAltitude: target.altitude, targetSpeed, angle: Math.abs(fromNose) },
  };
}

export function createAmraamCues(targets = sky) {
  const M = MISSILES.aim120;
  let shown = null;          // what info() gives
  let zone = null, zoneFor = null, wait = 0;
  let found = {}, part = 0;  // the zone's searches so far, and which is next
  let last = null;           // your newest missile as it was on the last step
  let splash = null;         // { target, left }: its time ran out
  let time = 0, scale = 37040;

  // Your newest AIM-120: { state: 'A' | 'T' | 'LOST', seconds, active, target }, or null.
  function follow(dt, flying) {
    const m = flying.findLast((x) => x.type === 'aim120') ?? null;
    if (splash && (splash.left -= dt) <= 0) splash = null;
    // It has gone, and it was about to arrive: mark the jet.
    if (last && !flying.includes(last.m) && last.toImpact !== null && last.toImpact < 1) splash = { target: last.target, left: C.splash };
    last = m && { m, toImpact: m.lost ? null : m.toImpact, target: m.target };
    if (!m) return null;
    const active = m.active;
    if (m.lost) return { state: 'LOST', seconds: null, active, target: m.target };
    if (m.toActive !== null) return { state: 'A', seconds: m.toActive, active, target: m.target };
    if (m.toImpact !== null) return { state: 'T', seconds: m.toImpact, active, target: m.target };
    return null; // nothing to tell yet, or it can no longer reach
  }

  return {
    // One physics step. on: the F-16 with the AIM-120 picked. lock: the radar's target number.
    step(dt, { on, own, lock, seconds, flying, left }) {
      time += dt;
      const shot = follow(dt, flying);
      wait -= dt;
      if (!on) { shown = zone = zoneFor = null; return; }
      const locked = lock !== null && lock !== undefined && lock < targets.count() && !targets.isDown(lock, seconds);
      let aim = null;
      if (locked && left > 0) {
        const g = geometry(own, targets.at(lock, seconds));
        if (zoneFor !== lock) { zoneFor = lock; zone = null; found = {}; part = wait = 0; }
        // One search at a time, so no single frame pays for all three. A new lock shows the zone once
        // all of them are in (a fifth of a second).
        if (wait <= 0) {
          wait = C.every / PARTS.length;
          const name = PARTS[part];
          part = (part + 1) % PARTS.length;
          found[name] = SEARCHES[name](M, g.shot);
          if (name === 'raero') {
            const now = predict(M, g.shot, C.aeroSpeed);
            found.active = now.active;
            found.speed = now.hit ? now.travel / now.time : M.topSpeed * 0.7;
          }
          if (PARTS.every((p) => p in found)) zone = { ...found, rmin: rminOf(found.rpi, g.closure) };
        }
        const lead = zone ? Math.asin(Math.max(-0.9, Math.min(0.9, g.across / Math.max(zone.speed, 1)))) : 0;
        if (zone) aim = {
          id: lock, range: g.range, closure: g.closure, raero: zone.raero, rpi: zone.rpi, rtr: zone.rtr, rmin: zone.rmin,
          activeIn: zone.active, steer: (g.azimuth + lead) * DEG,
          aspect: Math.round((180 - g.angle * DEG) / 10), side: g.side,
          heading: (g.course * DEG + 360) % 360, speed: g.targetSpeed,
          inRange: g.range >= zone.rmin && g.range <= Math.min(zone.rpi, M.lockRange),
          tooClose: g.range < zone.rmin,
        };
      } else zoneFor = null;
      shown = { aim, shot, splash: splash?.target ?? null, scale, blink: Math.floor(time * 5) % 2 === 0 };
    },
    // { aim, shot, splash, scale, blink }, or null when the symbols are off.
    info: () => shown,
    // The radar screen says how far its scope goes: the launch scale is drawn to it.
    scale(metres) { scale = metres; },
    reset() { shown = zone = zoneFor = last = splash = null; wait = time = 0; },
  };
}

export const amraamCues = createAmraamCues();
