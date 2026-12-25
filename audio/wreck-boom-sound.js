// An explosion heard from far off (a shot-down jet hitting, a missile, a bomb): a muffled boom and a
// rolling rumble with the highs gone. The sea gives a softer, duller thud. How late and how loud comes
// from sim/booms.js; level is the volume setting (config/audio.js, volume.wreckBoom).
import { BOOM } from '../config/booms.js';

export function createWreckBoomSound(context, master, noise, level) {
  // thud: { level, water } on the frame it arrives, else null.
  function update(thud) {
    if (!thud) return;
    const now = context.currentTime;
    const shape = thud.water ? BOOM.sea : BOOM.land;
    const loud = level * thud.level;

    // A soft start (distance smears the crack), then it dies away.
    function envelope(gain, seconds) {
      const out = context.createGain();
      out.gain.setValueAtTime(0.001, now);
      out.gain.exponentialRampToValueAtTime(loud * gain, now + 0.08);
      out.gain.exponentialRampToValueAtTime(0.001, now + seconds);
      out.connect(master);
      return out;
    }

    const source = noise();
    const low = context.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.setValueAtTime(shape.muffle, now);
    low.frequency.exponentialRampToValueAtTime(90, now + shape.seconds);
    source.connect(low).connect(envelope(shape.rumble, shape.seconds));
    source.stop(now + shape.seconds + 0.05);

    if (shape.thump) {
      const body = context.createOscillator();
      body.frequency.setValueAtTime(75, now);
      body.frequency.exponentialRampToValueAtTime(30, now + 1);
      body.connect(envelope(shape.thump, 1.3));
      body.start(now);
      body.stop(now + 1.35);
    }
  }
  return { update };
}
