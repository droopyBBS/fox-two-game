// Plays the crash replay's sounds (sim/replay-sound.js says which and how loud) with the game's own
// sound makers, on their own path to the speakers: the live game's are muted meanwhile (sound.js).
// Nothing is made until the first replay, and nothing is connected outside one.
import { AUDIO } from '../config/audio.js';
import { CM } from '../config/countermeasures.js';
import { REPLAY_SOUND as S } from '../config/replay-sound.js';
import { createEngineSound } from './engine-sound.js';
import { createGunSound } from './gun-sound.js';
import { createFlakSound } from './flak-sound.js';
import { createCrashSound } from './crash-sound.js';
import { createWreckBoomSound } from './wreck-boom-sound.js';
import { createCountermeasureSound } from './countermeasure-sound.js';
import { createEjectionSound } from './ejection-sound.js';
import { createBreakSound } from './break-sound.js';
import { BANGS, missileBang, createBurnNoise } from './missile-sound.js';

const V = AUDIO.volume;
const LONGEST = 10; // seconds: no single sound's noise outlasts this

export function createReplaySound(context, master) {
  let built = null;   // { bus, voices }
  let active = false;
  let shots = null;   // the path the single sounds still ringing are on

  function gainNode(value, to) {
    const node = context.createGain();
    node.gain.value = value;
    if (to) node.connect(to);
    return node;
  }

  function build() {
    const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    // Noise as sound.js hands it out. forever: a running sound's; else it stops by itself.
    const noise = (forever) => () => {
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.start(0, Math.random());
      if (!forever) source.stop(context.currentTime + LONGEST);
      return source;
    };
    const bus = gainNode(1);
    const channel = () => gainNode(0, bus);
    const running = noise(true);
    const engine = () => {
      const out = channel(), sound = createEngineSound(context, out, running, V.engine, V.afterburner);
      return (gain, power) => {
        sound.update({ power, spool: 1, lit: true, canopyOpen: S.engine.canopy });
        return [out, gain];
      };
    };
    const gun = () => {
      const out = channel(), sound = createGunSound(context, out, running, V.gun);
      return (gain) => {
        sound.update(gain > 0);
        return [out, gain || out.gain.value]; // its own tail dies away
      };
    };
    const flakOut = channel(), flak = createFlakSound(context, flakOut, running, V.flak);
    const motorOut = channel(), burn = createBurnNoise(context, motorOut, running);
    const voices = {
      engineMine: engine(),
      engineOther: engine(),
      gunMine: gun(),
      gunOther: gun(),
      flak: (gain) => { flak.update(gain); return [flakOut, gain > 0 ? 1 : 0]; }, // it takes its distance itself
      motor: (gain) => { burn.setTargetAtTime(V.missile * 2.2 * gain, context.currentTime, 0.05); return [motorOut, 1]; },
    };
    built = { bus, voices, channels: bus, once: noise(false) };
  }

  function play(e) {
    const now = context.currentTime, noise = built.once;
    if (e.kind === 'boom') { // its loudness with distance is worked out already, as in flight
      createWreckBoomSound(context, shots, noise, V.wreckBoom).update({ level: e.gain, water: e.water });
      return;
    }
    const out = gainNode(e.gain, shots);
    if (e.kind === 'impact') createCrashSound(context, out, noise, V.crash).boom(now);
    else if (BANGS[e.kind]) missileBang(context, out, noise, V.missile, BANGS[e.kind]);
    else if (e.kind === 'flare') createCountermeasureSound(context, out, noise, CM.volume).update(1);
    else if (e.kind === 'eject') createEjectionSound(context, out, noise, V.eject).update({ phase: e.phase, speed: 0 });
    else createBreakSound(context, out, noise, V.breaking).update(e.kind, e.low); // 'wing' or 'gear'
  }

  // Stop the single sounds that are still ringing.
  function cut() {
    if (!shots) return;
    const old = shots;
    shots = null;
    old.gain.setTargetAtTime(0, context.currentTime, 0.03);
    setTimeout(() => old.disconnect(), 300);
  }

  // frame: sim/replay-sound.js frame(), or null out of a replay. Call every frame.
  function update(frame) {
    if (!frame) {
      if (!active) return;
      active = false;
      for (const voice of Object.values(built.voices)) voice(0, 0); // a cannon still buzzing must not wait there for next time
      shots?.disconnect();
      shots = null;
      built.bus.disconnect();
      return;
    }
    if (!built) build();
    const fresh = !active;
    if (fresh) {
      active = true;
      built.bus.connect(master);
    }
    for (const [name, voice] of Object.entries(built.voices)) {
      const { gain, power } = frame.voices[name];
      const [out, level] = voice(gain, power);
      if (fresh) { // nothing left over from the replay before
        out.gain.cancelScheduledValues(context.currentTime);
        out.gain.value = 0;
      }
      out.gain.setTargetAtTime(fresh ? Math.min(gain, level) : level, context.currentTime, 0.08);
    }
    if (frame.cut) cut();
    if (!frame.shots.length) return;
    shots ??= gainNode(1, built.bus);
    for (const e of frame.shots) play(e);
  }

  return { update };
}
