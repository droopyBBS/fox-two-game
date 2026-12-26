// The warning receiver's and missile warning's sounds: recorded clips (audio/CREDITS.md). The beep loops
// while a heat missile is closing on you; the others play once for what the warning receiver hears
// (sim/rwr.js): a new radar, a lock, a radar missile launched.
import { AUDIO } from '../config/audio.js';

const FILES = { beep: 'missile-warning.wav', new: 'rwr-contact.wav', lock: 'rwr-lock.wav' };

export function createRwrSound(context, output, level) {
  const clips = {};
  let playing = null; // the looping beep
  let once = null;    // the receiver's last sound
  for (const [name, file] of Object.entries(FILES)) {
    fetch(new URL(`./${file}`, import.meta.url))
      .then((r) => r.arrayBuffer())
      .then((data) => context.decodeAudioData(data))
      .then((decoded) => { clips[name] = decoded; })
      .catch((error) => console.warn(`Warning clip ${file} not loaded`, error.message));
  }
  const gain = context.createGain();
  gain.gain.value = level;
  gain.connect(output);

  function source(buffer, loop, rate = 1) {
    const s = context.createBufferSource();
    s.buffer = buffer;
    s.loop = loop;
    s.playbackRate.value = rate;
    s.connect(gain);
    s.start();
    return s;
  }

  return {
    // Every frame. on: the heat missile beep. event: 'new' | 'lock' | 'launch' | null. still: all quiet.
    update(on, event, still) {
      if (on && !playing && clips.beep) playing = source(clips.beep, true);
      else if (!on && playing) {
        playing.stop();
        playing = null;
      }
      if (still && once) {
        once.stop();
        once = null;
      }
      if (!event || still) return;
      const launch = event === 'launch';
      const clip = launch ? clips.beep : clips[event]; // a launch: the same warning, faster and higher
      if (!clip) return;
      once?.stop();
      once = source(clip, launch, launch ? AUDIO.rwr.launchRate : 1);
      if (launch) once.stop(context.currentTime + AUDIO.rwr.launchTime);
    },
  };
}
