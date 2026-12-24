// Landing: a thud when the wheels touch and a few quiet creaks of the airframe settling.
// Both go to bang (past the canopy filter): they are felt through the airframe itself.
import { AUDIO } from '../config/audio.js';

export function createLandingSound(context, bang, noise, level) {
  const L = AUDIO.landing;
  // sink: metres per second down at touchdown. A gentle one is a soft bump, a hard one a bang.
  function thud(now, strength) {
    const body = context.createOscillator();
    body.frequency.setValueAtTime(150, now);
    body.frequency.exponentialRampToValueAtTime(55, now + 0.18);
    const gain = context.createGain();
    gain.gain.setValueAtTime(level * 3 * strength, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    body.connect(gain).connect(bang);
    body.start(now);
    body.stop(now + 0.35);

    const tyre = noise();
    const low = context.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = L.slapTop;
    const slap = context.createGain();
    slap.gain.setValueAtTime(level * L.slap * strength, now);
    slap.gain.exponentialRampToValueAtTime(0.001, now + L.slapTime);
    tyre.connect(low).connect(slap).connect(bang);
    tyre.stop(now + L.slapTime + 0.02);
  }

  // Metal under load: a slow stick-and-slip rattle, passed through a narrow band that glides.
  function creak(now, strength) {
    const length = 0.35 + Math.random() * 0.4;
    const rattle = context.createOscillator();
    rattle.type = 'sawtooth';
    const rate = 38 + Math.random() * 30;
    rattle.frequency.setValueAtTime(rate, now);
    rattle.frequency.linearRampToValueAtTime(rate * (0.7 + Math.random() * 0.6), now + length);
    const band = context.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = 9;
    const pitch = 450 + Math.random() * 450;
    band.frequency.setValueAtTime(pitch, now);
    band.frequency.linearRampToValueAtTime(pitch * (0.75 + Math.random() * 0.5), now + length);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(level * L.creak * strength, now + length * 0.3);
    gain.gain.linearRampToValueAtTime(0, now + length);
    rattle.connect(band).connect(gain).connect(bang);
    rattle.start(now);
    rattle.stop(now + length + 0.05);
  }

  // sink: 0 normally, or the downward speed (m/s) on the frame the wheels touched.
  function update(sink) {
    if (!sink) return;
    const now = context.currentTime;
    const strength = Math.min(1, Math.max(0.25, sink / 5));
    thud(now, strength);
    const creaks = sink > 1.5 ? 3 : sink > 0.8 ? 2 : 1;
    for (let i = 0; i < creaks; i++) creak(now + 0.15 + i * (0.3 + Math.random() * 0.4), strength);
  }

  return { update };
}
