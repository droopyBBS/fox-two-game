// Plays radio calls one after another, thinned out to sound like a radio.
import { CALLS } from '../config/radio.js';
import { AUDIO } from '../config/audio.js';

export function createRadio(sound) {
  const clips = {};        // decoded audio by call id
  let loading = false;
  let queue = [];
  let current = null;      // { call, left seconds, source }
  let gap = 0;
  let late = 0;            // seconds a mission's orders have waited for their recording
  const meta = (item) => (typeof item === 'string' ? CALLS[item] : item);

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

  // The part of a clip that has sound in it, [from, seconds]: chained pieces would drag otherwise.
  function spoken(clip) {
    const samples = clip.getChannelData(0);
    let first = 0, last = samples.length - 1;
    while (first < last && Math.abs(samples[first]) < 0.01) first++;
    while (last > first && Math.abs(samples[last]) < 0.01) last--;
    const from = Math.max(0, first / clip.sampleRate - 0.02);
    return [from, Math.min(clip.duration, last / clip.sampleRate + 0.08) - from];
  }

  // item: a key of CALLS, or { text, by, clips } to chain clips, or words to show with no recording.
  function start(item, output) {
    const call = meta(item);
    const parts = (call.clips ?? [item]).map((id) => clips[id]);
    const whole = parts.every(Boolean); // with a piece missing, the caption only
    const sources = [];
    let length = 0;
    if (whole && output) {
      const { context, master } = output;
      const band = context.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = call.by === 'command' ? 1000 : 1600; // lower, to keep the deep voice
      band.Q.value = 0.8;
      const gain = context.createGain();
      gain.gain.value = AUDIO.volume.radio;
      band.connect(gain).connect(master);
      for (const clip of parts) {
        const [from, seconds] = call.by === 'boom' ? spoken(clip) : [0, clip.duration];
        const source = context.createBufferSource();
        source.buffer = clip;
        source.connect(band);
        source.start(context.currentTime + length, from, seconds);
        sources.push(source);
        length += seconds;
      }
    }
    current = { call, sources, left: length || (whole ? parts.reduce((sum, clip) => sum + clip.duration, 0) : 3) };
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
    for (const item of say) {
      // A newer distance makes a waiting one stale; a wave off or breakaway jumps the queue.
      const { quick, urgent } = meta(item);
      if (quick || urgent) queue = queue.filter((other) => !meta(other).quick);
      if (urgent) queue.unshift(item);
      else queue.push(item);
    }
    if (current) {
      current.left -= dt;
      if (current.left <= 0) {
        current = null;
        gap = 0.6;
      }
    } else {
      gap -= dt;
      // Distance calls follow hard on whatever came before.
      // A mission's orders are said once, so they wait a while for their recording to arrive.
      const awaited = !!output && !!queue.length && meta(queue[0]).by === 'command' && !clips[queue[0]] && (late += dt) < 15;
      if (queue.length && gap <= (meta(queue[0]).quick ? 0.5 : 0) && !hold && !awaited) {
        late = 0;
        sound.click(); // key the microphone
        start(queue.shift(), output);
      }
    }
    return current && current.call;
  }

  function reset() {
    current?.sources.forEach((source) => source.stop());
    current = null;
    queue = [];
    gap = 0;
    late = 0;
  }

  return { update, reset, busy: () => !!current || queue.length > 0 };
}
