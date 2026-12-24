// A shot-down jet hitting, heard from far off: a muffled boom and a rolling rumble with the highs
// gone. The sea gives a softer, duller thud. How late and how loud comes from sim/wreck-boom.js;
// level is the volume setting (config/audio.js, volume.wreckBoom).
import { WRECK } from '../config/wreck.js';

export function createWreckBoomSound(context, master, noise, level) {
  // thud: { level 0..1, water } on the frame it arrives, else null.
  function update(thud) {
    if (!thud) return;
    const now = context.currentTime;
    const shape = thud.water ? WRECK.boom.sea : WRECK.boom.land;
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
