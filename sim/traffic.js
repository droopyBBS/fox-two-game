// Where the circling jets are. They fly a fixed path, not the flight model. No graphics code.
import { TRAFFIC } from '../config/traffic.js';
import { PLAYER_HITBOX } from '../config/hitbox.js';
import { touching, levelAttitude } from './hitbox.js';
import { kills } from './kills.js';

const G = 9.80665;

// The angle of bank, in radians, that a level turn of this size and speed needs.
export const BANK = Math.atan(TRAFFIC.speed ** 2 / (G * TRAFFIC.radius));

// Jet number i after this many seconds. They turn right (clockwise seen from above).
// heading is in radians clockwise from north.
export function circling(i, seconds) {
  const around = (i / TRAFFIC.count) * Math.PI * 2 + (seconds * TRAFFIC.speed) / TRAFFIC.radius;
  return {
    north: TRAFFIC.north + Math.cos(around) * TRAFFIC.radius,
    east: TRAFFIC.east + Math.sin(around) * TRAFFIC.radius,
    altitude: TRAFFIC.altitude,
    heading: around + Math.PI / 2,
  };
}

// How long the circling jets have been flying. The drawing advances it; the flight loop reads it.
export const clock = { seconds: 0 };

// Has a jet (attitude q = [w, x, y, z], centre at north, east, up) touched one of the circling jets?
export function hitsTraffic(q, north, east, altitude, seconds = clock.seconds) {
  const me = { q, north, east, up: altitude, shape: PLAYER_HITBOX.balls };
  for (let i = 0; i < TRAFFIC.count; i++) {
    if (kills.isDown(i, seconds)) continue;
    const at = circling(i, seconds);
    if (touching(me, { q: levelAttitude(at.heading, BANK), north: at.north, east: at.east, up: at.altitude })) return true;
  }
  return false;
}
