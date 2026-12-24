// The cannon fires so fast that it is not heard as shots but as one ripping buzz, "BRRRRT": the
// M61 at 100 shots a second, the A-10's GAU-8 slower and deeper at 65. It winds up over a moment when
// the trigger is pressed and winds down, lower and slower, when let go. Heard through the airframe,
// past the canopy filter. Its numbers are the picked jet's (GUN.rate and GUN.sound, config/gun.js).
import { GUN } from '../config/gun.js';

export function createGunSound(context, bang, noise, level) {
  // The thud of the breech: a low buzz at the firing rate, rich in harmonics.
  const body = context.createOscillator();
  body.type = 'sawtooth';
  body.frequency.value = GUN.sound.idle;
  const bodyLow = context.createBiquadFilter();
  bodyLow.type = 'lowpass';
  const bodyGain = context.createGain();
  body.connect(bodyLow).connect(bodyGain);
  // A second buzz an octave up, so a slow gun still sounds big on small speakers.
  const growl = context.createOscillator();
  growl.type = 'sawtooth';
  growl.frequency.value = GUN.sound.idle * 2;
  const growlGain = context.createGain();
  growl.connect(growlGain).connect(bodyLow);

  // The crackle: noise chopped at the same rate, so every shot is a tiny bang.
  const crack = noise();
  const crackBand = context.createBiquadFilter();
  crackBand.type = 'bandpass';
  const chop = context.createGain();
  chop.gain.value = 0.5;
  const pulse = context.createOscillator();
  pulse.type = 'square';
  pulse.frequency.value = GUN.sound.idle;
  const depth = context.createGain();
  depth.gain.value = 0.5; // the chop swings between 0 and 1
  pulse.connect(depth).connect(chop.gain);
  crack.connect(crackBand).connect(chop);
  const crackGain = context.createGain();
  chop.connect(crackGain);

  const out = context.createGain();
  out.gain.value = 0;
  bodyGain.connect(out);
  crackGain.connect(out);
  const top = context.createBiquadFilter(); // the cockpit does not hear the very highest sizzle
  top.type = 'lowpass';
  out.connect(top).connect(bang);
  body.start();
  growl.start();
  pulse.start();

  // The filters and levels of the picked jet's gun; set again only when the jet changes.
  let tuned = null;
  function tune() {
    const S = GUN.sound;
    if (tuned === GUN.rate) return;
    tuned = GUN.rate;
    bodyLow.frequency.value = S.bodyLow;
    bodyGain.gain.value = S.body;
    growlGain.gain.value = -S.growl; // turned over: a sawtooth's second harmonic is, and they must add, not cancel
    crackBand.frequency.value = S.crackBand;
    crackBand.Q.value = S.crackQ;
    crackGain.gain.value = S.crack;
    top.frequency.value = S.top;
  }
  tune();

  // firing: the trigger is down and there are rounds. Call every frame.
  function update(firing) {
    tune();
    const now = context.currentTime;
    const rate = firing ? GUN.rate : GUN.sound.idle;
    const wind = firing ? 0.07 : 0.3; // spins up quickly, down slowly
    body.frequency.setTargetAtTime(rate, now, wind);
    growl.frequency.setTargetAtTime(rate * 2, now, wind);
    pulse.frequency.setTargetAtTime(rate, now, wind);
    out.gain.setTargetAtTime(firing ? level * GUN.sound.loud : 0, now, firing ? 0.03 : 0.25);
  }

  return { update };
}
