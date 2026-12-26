import { MISSILES } from '../config/missile.js';

// Is the gap between a missile and you shrinking? me: your { north, east, altitude, vn, ve, vu }.
export const closing = (m, me) =>
  (me.north - m.n) * (m.vn - me.vn) + (me.east - m.e) * (m.ve - me.ve) + (me.altitude - m.u) * (m.vu - me.vu) > 0;

// Radar missiles: your warning scope tells of these (fight-radar.js), and nothing else does.
export const radarGuided = (type) => !!(MISSILES[type]?.active || MISSILES[type]?.semiActive);

// Is a heat missile on its way to you? One that was lured off for good, or has gone by, is not.
// flying: the enemy's missiles (sim/missile.js).
export function incoming(flying, me) {
  return flying.some((m) => m.target !== null && !radarGuided(m.type) && closing(m, me));
}
