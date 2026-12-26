// Does a flare draw a heat seeker off, or chaff a radar missile? Each new one gets one chance with
// each missile, and a missile drawn off may find its jet again.
// Places are [north, east, up]. No graphics code.
import { DECOY } from '../config/fight.js';

// m: the missile { type, n, e, u, vn, ve, vu, seen }. target: the jet it follows { heading, heat }.
// thrown: what that jet has thrown out. notching: the jet is flying across the missile's line of sight
// (sim/notch.js), which is what chaff needs. Returns the thing it now follows, or null.
export function lured(m, target, thrown, random = Math.random, notching = false) {
  const wanted = ['aim9', 'r73', 'r27et', 'igla'].includes(m.type) ? 'flare' : 'chaff'; // the heat seekers
  for (const flare of thrown) {
    if (flare.type !== wanted || flare.age > DECOY.fresh) continue;
    m.seen ??= new Set();
    if (m.seen.has(flare)) continue;
    m.seen.add(flare);
    // Head-on or from behind: which way the missile flies against where the jet points.
    const along = (m.vn * Math.cos(target.heading) + m.ve * Math.sin(target.heading)) / Math.max(Math.hypot(m.vn, m.ve), 1);
    const aspect = along > 0.5 ? DECOY.rear : along < -0.5 ? DECOY.front : 1;
    const heat = target.heat === 'ab' ? DECOY.ab : target.heat === 'idle' ? DECOY.idle : 1;
    if (random() < (wanted === 'chaff' ? (notching ? DECOY.chaffNotch : DECOY.chaff) : DECOY.chance * aspect * heat)) return flare;
  }
  return null;
}

// The decoy is done with. Does the missile find the jet again? ahead: the jet is inside what it can see.
export const relocks = (ahead, random = Math.random) => ahead && random() < DECOY.relock;
