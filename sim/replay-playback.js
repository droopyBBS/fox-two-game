// Playing the replay: running, paused, slowed or backwards, and how that moves through it. The place
// in it is head (seconds into the recording) and, once head is at the end, after (seconds the
// replay has stood there, in which the explosion and the fires go on). Changes of speed are eased.
// No graphics code.

const turnTo = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle)); // the short way round

// C: CRASH.playback.
export function createPlayback(C) {
  let paused = false, back = false, slow = false;
  let speed = 1; // seconds of replay per second, now; negative: backwards

  const wanted = () => (paused ? 0 : (back ? -C.rewind : 1) * (slow ? C.slow : 1));

  return {
    reset() { paused = back = slow = false; speed = 1; },
    // A button: 'pause' (and play), 'rewind' (and forwards again) or 'slow' (and normal speed).
    press(id) {
      if (id === 'pause') {
        paused = !paused;
        back = false;
      } else if (id === 'rewind') {
        back = !back;
        paused = false;
      } else if (id === 'slow') slow = !slow;
      else return false;
      return true;
    },
    // dt: real seconds. heading(head): which way the camera looks there, radians. turn: the most it
    // may turn, radians a second, so that rewinding never swings the view faster than playing does.
    // Returns the new { head, after }. Rewinding to the very start stops there, paused.
    step(dt, head, after, length, heading, turn) {
      const most = dt / C.ease;
      speed += Math.min(most, Math.max(-most, wanted() - speed));
      let move = speed * dt;
      // A long wait at the end is run back quickly, but smoothly, down to its last few seconds.
      if (back && move < 0 && after > C.tail) move *= Math.max(1, ((after - C.tail) * C.collapse) / C.rewind);
      const now = head + after;
      let next = Math.max(0, now + move);
      if (heading) {
        const swing = Math.abs(turnTo(heading(Math.min(length, next)) - heading(head)));
        const allowed = turn * dt;
        if (swing > allowed) next = now + (next - now) * (allowed / swing);
      }
      if (back && next <= 1e-9) {
        next = speed = 0;
        back = false;
        paused = true;
      }
      return { head: Math.min(length, next), after: Math.max(0, next - length) };
    },
    speed: () => speed,
    paused: () => paused,
    back: () => back,
    slow: () => slow,
    // In words. atEnd: the replay has reached the crash.
    label(atEnd) {
      if (paused) return atEnd ? 'PAUSED (END)' : 'PAUSED';
      if (back) return slow ? 'SLOW REWIND' : 'REWIND';
      if (slow) return atEnd ? 'END (SLOW)' : 'SLOW';
      return atEnd ? 'THE END' : 'PLAYING';
    },
  };
}
