// How far a missile fired now would reach, worked out from the way it really gains and loses speed
// (sim/missile-motion.js). The launch zone on the F-16's HUD and radar page. No graphics code.
import { MISSILES } from '../config/missile.js';
import { AMRAAM_CUES as C } from '../config/amraam-cues.js';
import { speedChange } from './missile-motion.js';

const G = 9.80665;

// One imagined shot. shot: { range (m), speed (yours), altitude (yours), targetAltitude,
// targetSpeed (over the ground), angle (radians between its flight and the line back to you:
// 0 is nose on, PI is running straight away) }. turning: it turns away as you fire.
// Returns { hit, time, active (seconds until the seeker is on, or 0), travel }.
export function predict(M, shot, minSpeed, turning = false) {
  const H = C.step, drop = M.drop ?? MISSILES.drop;
  const rate = turning ? (C.turnG * G) / Math.max(shot.targetSpeed, 100) : 0;
  let range = shot.range, speed = shot.speed, travel = 0, angle = shot.angle;
  let active = !M.active || range <= M.active ? 0 : null;
  // Gravity along the straight line up or down to it. Holding its weight across that line is the load.
  const rise = shot.targetAltitude - shot.altitude;
  const climb = Math.max(-1, Math.min(1, rise / Math.max(shot.range, 1)));
  const load = G * Math.sqrt(1 - climb * climb);
  for (let age = 0; age < M.life; age += H) {
    const done = Math.min(1, travel / Math.max(shot.range, 1));
    const altitude = shot.altitude + rise * done;
    const along = age < drop ? 0 : speedChange(M, age, altitude, speed, load) - (done < 1 ? G * climb : 0);
    speed = Math.min(M.topSpeed, Math.max(0, speed + along * H));
    if (age > drop + M.burn && speed < minSpeed) break; // out of puff
    const next = range - (speed + shot.targetSpeed * Math.cos(angle)) * H;
    if (active === null && next <= M.active) active = age + H;
    travel += speed * H;
    if (next <= M.fuze) {
      // Not Math.min(1, ...): a value that is sometimes a whole number here keeps throwing away the
      // compiled code (measured in node: the whole search five times slower).
      let part = range / Math.max(range - next, 1e-6);
      if (part > 1) part = 1;
      return { hit: true, time: age + H * part, active: active ?? age + H, travel };
    }
    range = next;
    angle = Math.min(Math.PI, angle + rate * H);
  }
  return { hit: false, time: null, active, travel };
}

// The longest range from which that shot still hits, metres.
function longest(M, shot, minSpeed, turning) {
  let near = 0, far = C.farthest;
  for (let i = 0; i < C.halvings; i++) {
    const range = (near + far) / 2;
    if (predict(M, { ...shot, range }, minSpeed, turning).hit) near = range;
    else far = range;
  }
  return near;
}

// The three searches, each on its own so they can be spread over time (sim/amraam-cues.js).
export const SEARCHES = {
  raero: (M, shot) => longest(M, shot, C.aeroSpeed, false),
  rpi: (M, shot) => longest(M, shot, C.killSpeed, false),
  rtr: (M, shot) => longest(M, shot, C.killSpeed, true),
};

// Rmin needs no search. closure: m/s the two of you are closing at now.
export const rminOf = (rpi, closure) => Math.min(rpi, Math.max(C.rminFloor, closure * C.armSeconds));

// { raero, rpi, rtr, rmin } in metres, all at once.
export function launchZone(M, shot, closure) {
  const zone = {};
  for (const [name, search] of Object.entries(SEARCHES)) zone[name] = search(M, shot);
  zone.rmin = rminOf(zone.rpi, closure);
  return zone;
}
