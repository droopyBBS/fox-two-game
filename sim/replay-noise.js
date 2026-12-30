// The flicker of flames, flashes and glints in the replay: a number from 0 to 1 that depends only
// on the replay's moment and which light it is, so it holds still while paused, slows with slow
// motion and runs backwards when rewinding. No graphics code.
import { CRASH } from '../config/crash.js';

// t: the replay's moment, seconds. i: which light (any whole number).
export function noise(t, i = 0) {
  const x = Math.sin(Math.floor(t * CRASH.playback.flicker) * 12.9898 + i * 78.233) * 43758.5453;
  return x - Math.floor(x);
}
