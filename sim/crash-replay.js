// Which part of a crash is on. The recording is in replay-timeline.js. No graphics code.
import { CRASH } from '../config/crash.js';

// time: seconds since the crash. head: how far the replay has got, of `length` seconds.
// 'hold' is the end of the replay, which stays until the button is pressed.
export function phaseAt(time, head, length) {
  const { fire, black } = CRASH;
  if (time < fire) return 'fire';
  if (time < fire + black) return 'black';
  return head < length ? 'replay' : 'hold';
}
