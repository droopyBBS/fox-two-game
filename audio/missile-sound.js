// Missile sounds, all loud: the seeker's growl and tone (AIM-9) or lock call (AIM-120) when a missile is
// ready to fire (a woman's voice saying "Lock" every few seconds), the clunk and hiss of the launch rack, the roar when the motor lights, the
// steady rocket noise while one burns near you. The HARM slides off a rail, so it has its own two sounds
// (config/harm.js sound). Explosions are not here: missile bursts and bombs are
// far-off booms (sim/booms.js). A bomb leaving the rack only clunks.
// level is the volume setting (config/audio.js, volume.missile).
import { LOCK_CALL, SEEKER_SOUND, MISSILES } from '../config/missile.js';
import { HARM } from '../config/harm.js';
import { createSu27Tone } from './su27-tone.js';

// The single bangs, also played by the crash replay (replay-sound.js).
export const BANGS = {
  launch: { gain: 2.2, low: 300, high: 3500, decay: 0.5, thump: 2.2 },  // the rack: whump and hiss
  release: { gain: 0.6, low: 120, high: 500, decay: 0.18, thump: 2 },   // a bomb: the hooks letting go
  ignite: { gain: 3.5, low: 250, high: 6000, decay: 1.8, thump: 1.8 },  // the motor lights
  harmLaunch: HARM.sound.launch, // the HARM sliding off its rail
  harmIgnite: HARM.sound.ignite,
};

// A burst of noise through a filter that sweeps, with a low thump under it. The rest of a spec is
// optional and explained in config/harm.js.
export function missileBang(context, out, noise, level, { gain, low, high, decay, thump = 0, from, attack = 0, clack, crackle }) {
  const now = context.currentTime;
  const source = noise();
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(from ?? high, now);
  if (from) filter.frequency.exponentialRampToValueAtTime(high, now + attack);
  filter.frequency.exponentialRampToValueAtTime(Math.max(low, 80), now + decay);
  const g = context.createGain();
  g.gain.setValueAtTime(gain * level * (attack ? 0.3 : 1), now);
  if (attack) g.gain.linearRampToValueAtTime(gain * level, now + attack);
  g.gain.exponentialRampToValueAtTime(0.0005, now + decay);
  source.connect(filter).connect(g);
  if (crackle) {
    const flutter = context.createGain(), beat = context.createOscillator(), depth = context.createGain();
    beat.type = 'square';
    beat.frequency.value = crackle.hz;
    depth.gain.value = crackle.depth;
    beat.connect(depth).connect(flutter.gain);
    g.connect(flutter).connect(out);
    beat.start(now);
    beat.stop(now + decay + 0.1);
  } else g.connect(out);
  if (clack) {
    const knock = context.createBiquadFilter();
    knock.type = 'bandpass';
    knock.frequency.value = clack.hz;
    knock.Q.value = 2;
    const kg = context.createGain();
    kg.gain.setValueAtTime(clack.gain * level, now);
    kg.gain.exponentialRampToValueAtTime(0.0005, now + clack.time);
    source.connect(knock).connect(kg).connect(out);
  }
  if (thump) {
    const body = context.createOscillator();
    body.frequency.setValueAtTime(110, now);
    body.frequency.exponentialRampToValueAtTime(32, now + decay * 0.7);
    const bg = context.createGain();
    bg.gain.setValueAtTime(thump * level, now);
    bg.gain.exponentialRampToValueAtTime(0.0005, now + decay * 0.8);
    body.connect(bg).connect(out);
    body.start(now);
    body.stop(now + decay + 0.1);
  }
  setTimeout(() => { try { source.stop(); source.disconnect(); } catch { /* already gone */ } }, (decay + 0.2) * 1000);
}

// The motor's noise: low rumble and a hiss. Returns its loudness, silent until set.
export function createBurnNoise(context, out, noise) {
  const burn = noise();
  const burnLow = context.createBiquadFilter();
  burnLow.type = 'lowpass';
  burnLow.frequency.value = 900;
  const burnHigh = context.createBiquadFilter();
  burnHigh.type = 'bandpass';
  burnHigh.frequency.value = 2400;
  burnHigh.Q.value = 0.4;
  const burnGain = context.createGain();
  burnGain.gain.value = 0;
  burn.connect(burnLow).connect(burnGain);
  burn.connect(burnHigh).connect(burnGain);
  burnGain.connect(out);
  return burnGain.gain;
}

export function createMissileSound(context, master, noise, level) {
  const out = context.createGain();
  out.gain.value = 1;
  out.connect(master);

  // The AIM-9 seeker: two recorded loops (audio/CREDITS.md), a growl while it searches and a tone once it
  // sees a target. Both run all the time, silent until wanted. The AIM-120's lock call is a recording too
  // (audio/lock.wav, made by tools/make-lock-clip.ps1).
  function loop(file) {
    const gain = context.createGain();
    gain.gain.value = 0;
    gain.connect(out);
    fetch(new URL(file, import.meta.url))
      .then(r => r.arrayBuffer()).then(b => context.decodeAudioData(b)).then(clip => {
        const source = context.createBufferSource();
        source.buffer = clip;
        source.loop = true;
        source.connect(gain);
        source.start();
      }).catch(() => {});
    return gain;
  }
  const growl = loop('./aim9-growl.wav'), tone = loop('./aim9-lock.wav');
  let lockClip = null, lastCall = -Infinity;
  fetch(new URL('./lock.wav', import.meta.url))
    .then(r => r.arrayBuffer()).then(b => context.decodeAudioData(b)).then(c => { lockClip = c; }).catch(() => {});
  function say() {
    if (!lockClip) return;
    const voice = context.createBufferSource();
    voice.buffer = lockClip;
    const g = context.createGain();
    g.gain.value = level * LOCK_CALL.volume;
    voice.connect(g).connect(out);
    voice.start();
  }

  const burnGain = createBurnNoise(context, out, noise); // heard as loud as the missile is near
  const bang = (spec) => missileBang(context, out, noise, level, spec);

  const su27Tone = createSu27Tone(context, out, level); // the Su-27's own lock and launch beeps

  const last = {}; // the counts as last heard
  const COUNTS = { launches: BANGS.launch, releases: BANGS.release, ignitions: BANGS.ignite, harmLaunches: BANGS.harmLaunch, harmIgnitions: BANGS.harmIgnite };
  // w: the weapon readings from weapon-flight.js status(). paused: nothing is moving.
  // powered: the engine is running, without which the seeker says nothing.
  function update(w, paused, powered = true) {
    const now = context.currentTime;
    const on = !paused && !!w?.name;
    const searching = on && powered && w.name === MISSILES.aim9.name && w.left > 0 && !w.tone;
    growl.gain.setTargetAtTime(searching ? level * SEEKER_SOUND.growl : 0, now, 0.03);
    tone.gain.setTargetAtTime(on && powered && w.tone ? level * SEEKER_SOUND.lock : 0, now, 0.03);
    su27Tone(!paused && powered ? w?.su?.beep : null);
    if (on && w.ready && !w.tone) {
      if (now - lastCall >= LOCK_CALL.every) { lastCall = now; say(); }
    } else lastCall = -Infinity;
    burnGain.setTargetAtTime(paused ? 0 : level * 2.2 * (w?.roar ?? 0), now, 0.05);
    for (const [count, spec] of Object.entries(COUNTS)) {
      if (!paused && w?.[count] > (last[count] ?? 0)) bang(spec);
      last[count] = w?.[count] ?? last[count]; // what happened while paused is not played late
    }
  }
  return { update };
}
