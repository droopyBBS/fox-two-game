// When to warn. No sound or graphics code, so it can be tested on its own.
import { AUDIO } from '../config/audio.js';

export function stallWarning({ alpha, knots, pitch }) {
  const s = AUDIO.stall;
  return knots < s.slowKnots
    || (alpha >= s.alpha && knots < s.alphaKnots)
    || (pitch > s.steepPitch && knots < s.steepKnots);
}

// Height that would be lost if the pilot started recovering now, in metres.
export function heightToRecover({ speed, climb, bank }) {
  const p = AUDIO.pullUp;
  const sink = Math.max(0, -climb);
  const dive = Math.asin(Math.min(1, sink / Math.max(speed, 1)));
  const radius = (speed * speed) / (9.80665 * (p.loadFactor - 1));
  const delay = p.reaction + Math.abs(bank) / p.rollRate;
  return sink * delay + radius * (1 - Math.cos(dive));
}

// Rising ground along the flight path. data: { north, east, altitude, climb, track, gear };
// ground(north, east) gives its height. Looks ahead far enough to pull over it.
export function terrainAhead(data, ground) {
  if (data.gear === 1) return false; // landing
  const [north, east] = data.track;
  const t = AUDIO.pullUp;
  for (let s = 1; s <= t.lookAhead; s += 0.5) {
    // The pull lifts the path: nothing until the pilot reacts, then an upward acceleration.
    const pulling = Math.max(0, s - t.reaction);
    const path = data.altitude + data.climb * s + 0.5 * t.climbAccel * pulling * pulling;
    if (path - t.margin < ground(data.north + north * s, data.east + east * s)) return true;
  }
  return false;
}

// height: metres above the point where the jet crashes.
export function pullUpWarning(data, height) {
  if (-data.climb < AUDIO.pullUp.minSink) return false;
  if (data.gear === 1 && -data.climb < AUDIO.pullUp.landingSink) return false;
  return height < heightToRecover(data) + AUDIO.pullUp.margin;
}
