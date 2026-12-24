// Plays radio calls one after another, thinned out to sound like a radio.
import { CALLS } from '../config/radio.js';
import { AUDIO } from '../config/audio.js';

export function createRadio(sound) {
  const clips = {};        // decoded audio by call id
  let loading = false;
  let queue = [];
  let current = null;      // { call, left seconds, source }
  let gap = 0;

  function load(context) {
    loading = true;
    for (const id of Object.keys(CALLS)) {
      fetch(new URL(`./atc/${id}.wav`, import.meta.url))
        .then((r) => r.arrayBuffer())
        .then((data) => context.decodeAudioData(data))
        .then((clip) => { clips[id] = clip; })
        .catch((error) => console.warn('Radio clip not loaded; caption only', id, error.message));
    }
  }

  // item: a key of CALLS, or words to show with no recording.
  function start(item, output) {
    const call = typeof item === 'string' ? CALLS[item] : item;
    const clip = clips[item];
    let source = null;
    if (clip && output) {
      const { context, master } = output;
      source = context.createBufferSource();
      source.buffer = clip;
      const band = context.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 1600;
      band.Q.value = 0.8;
      const gain = context.createGain();
      gain.gain.value = AUDIO.volume.radio;
      source.connect(band).connect(gain).connect(master);
      source.start();
    }
    current = { call, source, left: clip ? clip.duration : 3 };
  }

  // Call every frame while not paused. hold: wait, because a warning is speaking.
  // Returns the call now being heard, or null.
  function update(dt, say, hold) {
    const output = sound.output();
    if (output && !loading) {
      load(output.context);
      gap = Math.max(gap, 1.5); // let the recordings arrive before the first line
    }
    // A new instructor line replaces one still waiting: the pilot has moved on.
    if (say.some((id) => CALLS[id]?.by === 'coach')) queue = queue.filter((id) => CALLS[id]?.by !== 'coach');
    queue.push(...say);
    if (current) {
      current.left -= dt;
      if (current.left <= 0) {
        current = null;
        gap = 0.6;
      }
    } else {
      gap -= dt;
      if (queue.length && gap <= 0 && !hold) {
        sound.click(); // key the microphone
        start(queue.shift(), output);
      }
    }
    return current && current.call;
  }

  function reset() {
    current?.source?.stop();
    current = null;
    queue = [];
    gap = 0;
  }

  return { update, reset, busy: () => !!current || queue.length > 0 };
}
