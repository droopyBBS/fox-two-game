// The jet engine as heard in the cockpit, all made here: a turbine whine that climbs with rpm, a
// buzzing core drone, the rush of air through the intake and core, a low rumble, and the tearing
// crackle of the afterburner on top. Its numbers are AUDIO.engine (config/audio.js).
// Most of it sits between 200 and 2000 Hz: the headset's speakers play little below that.
import { AUDIO } from '../config/audio.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const mix = ([from, to], k) => from + (to - from) * k;

export function createEngineSound(context, master, noise, level, burnerLevel) {
  const E = AUDIO.engine;
  let wasBurning = false;
  let speakUntil = 0, thumpUntil = 0;

  const gainNode = (value = 0) => {
    const node = context.createGain();
    node.gain.value = value;
    return node;
  };
  function filter(type, frequency, q) {
    const node = context.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    if (q !== undefined) node.Q.value = q;
    return node;
  }
  function oscillator(type, frequency) {
    const node = context.createOscillator();
    node.type = type;
    node.frequency.value = frequency;
    node.start();
    return node;
  }
  // Slow random swelling of a gain around 1, so the noise is not a steady hiss.
  function flutter(target, hertz, depth) {
    const amount = gainNode(depth * Math.sqrt(context.sampleRate / (2 * hertz))); // a low pass leaves little of the noise
    noise().connect(filter('lowpass', hertz)).connect(amount).connect(target.gain);
  }

  // Everything goes through the canopy (which opens up when the canopy does), then makes way for the microphone and the touchdown.
  const canopy = filter('lowpass', E.canopy.cutoff);
  const canopyLevel = gainNode(E.canopy.level);
  const duck = gainNode(1);
  canopy.connect(canopyLevel).connect(duck).connect(master);

  // The turbine: a few pure tones that are not quite in tune with each other.
  const whineGain = gainNode();
  whineGain.connect(canopy);
  const whines = E.whine.parts.map(([ratio, share]) => {
    const tone = oscillator('sine', E.whine.pitch[0] * ratio);
    tone.connect(gainNode(share)).connect(whineGain);
    return { tone, ratio };
  });

  // The core: two buzzing saws a hair apart, so they beat against each other.
  const droneBand = filter('bandpass', E.drone.band[0], E.drone.q);
  const droneGain = gainNode();
  droneBand.connect(droneGain).connect(canopy);
  const drones = [1, E.drone.detune].map((ratio) => {
    const saw = oscillator('sawtooth', E.drone.pitch[0] * ratio);
    saw.connect(droneBand);
    return { saw, ratio };
  });

  // The rush of air.
  const roarTop = filter('lowpass', E.roar.top[0]);
  const roarShake = gainNode(1);
  const roarGain = gainNode();
  noise().connect(filter('highpass', E.roar.bottom)).connect(roarTop).connect(roarShake).connect(roarGain).connect(canopy);
  flutter(roarShake, E.roar.flutter, E.roar.depth);

  const rumbleGain = gainNode();
  noise().connect(filter('lowpass', E.rumble.top)).connect(rumbleGain).connect(canopy);

  // The afterburner: a broad, ragged roar with its own deep end.
  const burnShake = gainNode(1);
  const burnGain = gainNode();
  noise().connect(filter('lowpass', E.burner.top)).connect(burnShake).connect(burnGain).connect(canopy);
  flutter(burnShake, E.burner.flutter, E.burner.depth);

  // Keep the engine down for a moment: the player is talking into the microphone. Call again to hold it.
  function quieten() { speakUntil = context.currentTime + E.duck.hold; }
  // The wheels have just touched: make room for the thud and the creaks.
  function thump() { thumpUntil = context.currentTime + E.duck.touchdownHold; }

  // data: power 0..100 (above 50 is afterburner), spool 0..1, lit, canopyOpen 0..1,
  // missilesQuiet: the physics is not running (paused, crashed or ejected), so neither is the engine.
  function update(data) {
    const now = context.currentTime;
    const set = (param, value, time = 0.08) => param.setTargetAtTime(value, now, time);
    const spool = data.spool ?? 1;
    const lit = data.lit !== false;
    // The lever does nothing to an engine that is not running (the flight model's power still follows it).
    const power = lit ? data.power : 0;
    const dry = clamp(power / 50, 0, 1);
    const wet = clamp((power - 50) / 50, 0, 1);
    const open = data.canopyOpen ?? 0;

    set(canopy.frequency, E.canopy.cutoff * (E.canopy.openCutoff / E.canopy.cutoff) ** open);
    set(canopyLevel.gain, mix([E.canopy.level, E.canopy.openLevel], open));
    const room = Math.min(now < speakUntil ? E.duck.level : 1, now < thumpUntil ? E.duck.touchdown : 1);
    const down = data.missilesQuiet ? 0 : room;
    set(duck.gain, down, down < 1 ? 0.05 : 0.4);

    // Unlit (being cranked, or out of fuel) there is only the machinery turning.
    const turning = level * (lit ? spool : spool * E.unlit);
    const burning = lit ? level * spool * spool : 0;
    const pitch = E.lowPitch + (1 - E.lowPitch) * spool;

    const whine = mix(E.whine.pitch, dry) * pitch * (1 + E.whine.reheat * wet);
    for (const w of whines) set(w.tone.frequency, whine * w.ratio, 0.15);
    set(whineGain.gain, mix(E.whine.level, dry) * turning);

    const core = mix(E.drone.pitch, dry) * pitch;
    for (const d of drones) set(d.saw.frequency, core * d.ratio, 0.15);
    set(droneBand.frequency, mix(E.drone.band, dry));
    set(droneGain.gain, mix(E.drone.level, dry) * turning);

    set(roarTop.frequency, mix(E.roar.top, dry) + E.roar.reheatTop * wet);
    set(roarGain.gain, mix(E.roar.level, dry) * burning);
    set(rumbleGain.gain, mix(E.rumble.level, dry) * burning);

    const reheat = wet > 0.02;
    const burner = E.burner.level * burnerLevel * spool * spool; // winds up and down with the engine
    if (reheat && !wasBurning) {
      // The thump of the afterburner lighting
      burnGain.gain.cancelScheduledValues(now);
      burnGain.gain.setValueAtTime(burner * E.burner.thump, now);
    }
    wasBurning = reheat;
    set(burnGain.gain, reheat ? burner * mix([E.burner.first, 1], wet) : 0, 0.2);
  }

  return { update, duck: quieten, thump };
}
