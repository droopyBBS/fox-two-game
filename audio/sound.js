// All sound. Engine and wind are generated; the "pull up" voice and the missile warning are recordings.
import { AUDIO } from '../config/audio.js';
import { createEngineSound } from './engine-sound.js';
import { createGearSound } from './gear-sound.js';
import { createLandingSound } from './landing-sound.js';
import { createCrashSound } from './crash-sound.js';
import { createBreakSound } from './break-sound.js';
import { createStartSound } from './start-sound.js';
import { createEjectionSound } from './ejection-sound.js';
import { createFlybySound } from './flyby-sound.js';
import { createGunSound } from './gun-sound.js';
import { createMissileSound } from './missile-sound.js';
import { createCatapultSound } from './catapult-sound.js';
import { createWreckBoomSound } from './wreck-boom-sound.js';
import { createFlakSound } from './flak-sound.js';
import { flak } from '../sim/flak-noise.js';
import { createCountermeasureSound } from './countermeasure-sound.js';
import { createRwrSound } from './rwr-sound.js';
import { createHearing } from './hearing.js';
import { createRefuelSound } from './refuel-sound.js';
import { createReplaySound } from './replay-sound.js';
import { CM } from '../config/countermeasures.js';

const V = AUDIO.volume;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function createSound() {
  let context = null;
  let parts = null;
  let voice = null;       // decoded "pull up" clip
  let voiceUntil = 0;
  let hearing = null;     // goes with a blackout
  let hornUntil = 0;
  let volume = 1;         // the player's setting, 0..1.5
  try {
    const saved = Number.parseFloat(localStorage.getItem('volume'));
    if (saved >= 0 && saved <= 1.5) volume = saved;
  } catch { /* storage can be blocked; keep the default */ }

  function noiseSource() {
    const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.start(0, Math.random());
    return source;
  }

  // source -> filter -> volume -> master
  function channel(source, type, frequency, master) {
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    const gain = context.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(master);
    return { filter, gain: gain.gain };
  }

  function build() {
    const volumeNode = context.createGain();
    volumeNode.gain.value = V.master * volume;
    hearing = createHearing(context);
    volumeNode.connect(hearing.input);
    // Everything of the live flight, the radio too, goes through this, and is shut off in a crash replay.
    const master = context.createGain();
    master.connect(volumeNode);
    // Everything from outside the cockpit passes through the canopy. Warnings do not.
    const outside = context.createBiquadFilter();
    outside.type = 'lowpass';
    outside.frequency.value = AUDIO.canopy.cutoff;
    const outsideLevel = context.createGain();
    outsideLevel.gain.value = AUDIO.canopy.level;
    outside.connect(outsideLevel).connect(master);
    parts = {
      start: createStartSound(context, master, noiseSource, V.start),
      gear: createGearSound(context, outside, master, noiseSource, V.gear),
      landing: createLandingSound(context, master, noiseSource, V.landing),
      breaking: createBreakSound(context, master, noiseSource, V.breaking),
      crash: createCrashSound(context, master, noiseSource, V.crash),
      ejection: createEjectionSound(context, master, noiseSource, V.eject),
      flyby: createFlybySound(context, master, noiseSource, V.flyby),
      gun: createGunSound(context, master, noiseSource, V.gun),
      missile: createMissileSound(context, master, noiseSource, V.missile),
      catapult: createCatapultSound(context, master, noiseSource, V.catapult),
      wreckBoom: createWreckBoomSound(context, master, noiseSource, V.wreckBoom),
      flak: createFlakSound(context, outside, noiseSource, V.flak), // enemy guns, through the canopy
      countermeasure: createCountermeasureSound(context, master, noiseSource, CM.volume),
      rwr: createRwrSound(context, master, V.rwr), // a warning: in your headset, not through the canopy
      refuel: createRefuelSound(context, master, noiseSource, V.refuel), // knocks through the airframe
      master,
      volume: volumeNode,
      replay: createReplaySound(context, volumeNode),
      engine: createEngineSound(context, master, noiseSource, V.engine, V.afterburner),
      wind: channel(noiseSource(), 'bandpass', 900, master), // the air over the canopy, not muffled with the rest
    };
    fetch(new URL('./pull-up.wav', import.meta.url))
      .then((r) => r.arrayBuffer())
      .then((data) => context.decodeAudioData(data))
      .then((clip) => { voice = clip; })
      .catch((error) => console.warn('Voice clip not loaded; using a tone instead', error.message));
  }

  // Browsers only allow sound after the player has pressed something.
  function unlock() {
    if (!context) {
      context = new AudioContext();
      build();
    }
    if (context.state === 'suspended') context.resume();
  }

  function pause() { context?.suspend(); }

  function beep(frequency, start, length, level) {
    const oscillator = context.createOscillator();
    oscillator.type = 'square';
    oscillator.frequency.value = frequency;
    const gain = context.createGain();
    gain.gain.setValueAtTime(level, start);
    gain.gain.setValueAtTime(0, start + length);
    oscillator.connect(gain).connect(parts.master);
    oscillator.start(start);
    oscillator.stop(start + length + 0.02);
  }

  // data: { replay (a crash replay's sounds, or nothing), power 0..100, knots, speedBrake, gearMoving, gearLocked, canopyMoving, canopyArrived, canopyOpen 0..1, stall, pullUp }.
  // vision: what G is doing to the pilot (sim/g-load.js), or null. Call every frame.
  function update(data, vision) {
    if (!parts || context.state !== 'running') return;
    const now = context.currentTime;
    const set = (param, value, time = 0.08) => param.setTargetAtTime(value, now, time);

    // In a crash replay only its own sounds are heard (replay-sound.js).
    set(parts.master.gain, data.replay ? 0 : 1, 0.04);
    parts.replay.update(data.replay ?? null);

    const open = data.canopyOpen ?? 0;
    // The starter's whine; with the canopy open the running engine keeps it up after the starter drops out.
    const still = !!data.missilesQuiet; // paused, crashed or ejected
    parts.start.update(still ? 0 : Math.max(data.jfs ? 1 : 0, data.lit ? open : 0), data.spool ?? 1, data.lit);
    hearing.update(vision, still);
    parts.rwr.update(!!data.missileWarning, data.rwrEvent, still);
    parts.refuel.update(still);
    if (data.touchdown) parts.engine.thump();
    parts.engine.update(data);

    const rush = clamp(data.knots / 600, 0, 1.3);
    set(parts.wind.filter.frequency, 500 + 1400 * rush + (data.speedBrake ? 300 : 0));
    const air = rush ** AUDIO.wind.curve * 1.5 + (data.speedBrake ? rush * AUDIO.wind.brake : 0);
    set(parts.wind.gain, still && !data.ejected ? 0 : V.wind * air); // after ejecting the wind is round you

    parts.ejection.update(data.ejected);
    parts.landing.update(data.touchdown);
    parts.gun.update(!!data.gunFiring);
    parts.catapult.update(data.catapult, still);
    parts.missile.update(data.weapon, still, data.lit !== false);
    parts.crash.update(data.crash);
    parts.countermeasure.update(data.dispensed);
    parts.wreckBoom.update(data.thud);
    parts.flak.update(still ? 0 : flak.level);
    parts.breaking.update(data.broke, data.onGround || data.height < 30);

    // The canopy uses the same hydraulic whine and clunk as the gear.
    parts.gear.update(data.gearMoving || data.canopyMoving, data.gearLocked || data.canopyArrived);

    if (data.pullUp) {
      if (now >= voiceUntil) {
        if (voice) {
          const source = context.createBufferSource();
          source.buffer = voice;
          const gain = context.createGain();
          gain.gain.value = V.voice;
          source.connect(gain).connect(parts.master);
          source.start();
          voiceUntil = now + voice.duration + 0.25;
        } else {
          beep(1100, now, 0.15, V.horn);
          beep(1500, now + 0.18, 0.15, V.horn);
          voiceUntil = now + 0.6;
        }
      }
    } else if (data.stall && now >= hornUntil) {
      // The voice takes priority over the horn.
      beep(480, now, 0.22, V.horn);
      hornUntil = now + 0.34;
    }
  }

  const isOn = () => context?.state === 'running';

  function setVolume(value) {
    volume = Math.round(clamp(value, 0, 1.5) * 10) / 10;
    if (parts) parts.volume.gain.value = V.master * volume;
    try { localStorage.setItem('volume', String(volume)); } catch { /* not saved */ }
  }

  const click = () => { if (context?.state === 'running') parts.start.click(); };

  // For the radio: where to play, once sound is running.
  const output = () => (context?.state === 'running' ? { context, master: parts.master } : null);

  const flyby = (approach) => { if (context?.state === 'running') parts.flyby.play(approach); };

  // The player is talking into the microphone: the engine makes way. Call every frame while they do.
  const duck = () => { if (context?.state === 'running') parts.engine.duck(); };

  return { output, duck, click, flyby, unlock, pause, update, isOn, setVolume, volume: () => volume };
}
