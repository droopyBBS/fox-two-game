// The jet the enemy of the "Radar fight" flies, picked on the Fighting page (sim/enemy-kind.js).
// The first is the default. The three dogfights always use it. Every enemy flies the F-16 flight model.
// Su-27 numbers are estimates from public figures and simulator manuals. Metres, seconds, degrees.
import { BVR, SHOT } from './bvr.js';
import { GUN } from './gun.js';
import { HITBOX } from './hitbox.js';
import { SU27_FLIGHT } from './su27-flight.js';

export const ENEMY_JETS = {
  f16: {
    id: 'f16', name: 'F-16',
    radar: BVR.radar,            // its radar, and what your warning scope calls it
    shot: SHOT.skills,           // when it fires a radar missile
    radarMissile: 'aim120', heat: 'aim9',
    gun: structuredClone(GUN),   // the F-16's M61 (config/gun.js as it starts), whatever you fly
    hits: 1,                     // one of its rounds does this many of DAMAGE.round
    balls: HITBOX.balls,         // its shape, for hits
  },
  // Su-27S: R-27R (semi-active: it holds its lock to impact) and R-73. No R-77.
  su27: {
    id: 'su27', name: 'Su-27',
    radar: {                     // N001: the fields of BVR.radar
      label: '29',
      azimuth: 60, elevation: 55,
      range: 80000,              // it finds you this near: 43 nautical miles
      lockRange: 55560,          // and can lock you this near: 30 nautical miles
      memory: 4, trackMemory: 1.5,
      skills: { Rookie: { find: 7, lock: 11 }, Pilot: { find: 5, lock: 8 }, Ace: { find: 3, lock: 5 } },
    },
    // The R-27R reaches about 45 km at a jet coming straight at it at 25,000 ft, 36 km at 15,000 ft.
    shot: {
      Rookie: { range: 27780, delay: 6, gap: 25, most: 1 }, // 15 nautical miles, as the Pilot, but slower to it
      Pilot: { range: 27780, delay: 4, gap: 18, most: 1 },  // 15
      Ace: { range: 35188, delay: 2, gap: 12, most: 2 },    // 19
    },
    radarMissile: 'r27r', heat: 'r73',
    gun: { ...GUN, ...SU27_FLIGHT.gun }, // GSh-30-1: 30 mm, 150 rounds, slower
    hits: 4,                     // a 30 mm hit hurts this much more
    balls: SU27_FLIGHT.hitbox.balls,
  },
};
