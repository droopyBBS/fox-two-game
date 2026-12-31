import { isMission } from './mission.js';

// What each kind of start means for the systems around the jet. No graphics code.
//   cold: engine off, systems dark, canopy open (the start list must be done by hand)
//   onGround: the tower treats the jet as parked
//   cleared: a clearance the tower already holds
// where: 'hangar', a mission (config/missions.js), 'runway', 'challenge', 'carrier', 'trap', 'bombing', 'refuel', 'enemy', or an altitude for level flight.
export const inHangar = (where) => where === 'hangar' || isMission(where); // parked in your hangar
export function startInfo(where) {
  if (inHangar(where) || where === 'runway') return { cold: true, onGround: true, cleared: null };
  if (where === 'carrier') return { cold: false, onGround: true, cleared: 'takeoff' }; // hot, on the catapult
  return { cold: false, onGround: false, cleared: where === 'challenge' || where === 'trap' ? 'landing' : null };
}
