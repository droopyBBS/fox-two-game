// Can one point see another, or is there a hill between? Points are [north, east, up]. No graphics code.
import { heightAt, PEAK } from './terrain.js';

export function inSight(from, to, step = 150) {
  const north = to[0] - from[0], east = to[1] - from[1], up = to[2] - from[2];
  const n = Math.ceil(Math.hypot(north, east) / step);
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const height = from[2] + up * t;
    if (height < PEAK && heightAt(from[0] + north * t, from[1] + east * t) > height) return false; // no need above the peaks
  }
  return true;
}
