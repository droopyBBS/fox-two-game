// Blacking out takes your hearing with your sight, and it comes back slowly. Everything the game
// plays goes through this one volume on its way to the speakers.
import { AUDIO } from '../config/audio.js';

export function createHearing(context) {
  const node = context.createGain();
  node.connect(context.destination);
  let level = 1;  // 1 hears everything, 0 nothing
  let last = context.currentTime;

  // vision: from sim/g-load.js, or null. quiet: the flight is not running, so the menu is heard.
  function update(vision, quiet) {
    const now = context.currentTime;
    const dt = now - last;
    last = now;
    if (quiet) { node.gain.setTargetAtTime(1, now, 0.05); return; }
    // Goes as fast as the view closes in; returns no faster than AUDIO.hearing.back.
    level = Math.min(1 - (vision?.tunnel ?? 0), level + dt / AUDIO.hearing.back);
    node.gain.setTargetAtTime(level * level, now, 0.05);
  }

  return { input: node, update };
}
