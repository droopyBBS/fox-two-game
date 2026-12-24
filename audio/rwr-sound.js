// The missile warning: a recorded beep (audio/CREDITS.md), looped while a missile is closing on you.
export function createRwrSound(context, output, level) {
  let clip = null, playing = null;
  fetch(new URL('./missile-warning.wav', import.meta.url))
    .then((r) => r.arrayBuffer())
    .then((data) => context.decodeAudioData(data))
    .then((decoded) => { clip = decoded; })
    .catch((error) => console.warn('Missile warning clip not loaded', error.message));
  const gain = context.createGain();
  gain.gain.value = level;
  gain.connect(output);
  return {
    // Every frame.
    update(on) {
      if (on && !playing && clip) {
        playing = context.createBufferSource();
        playing.buffer = clip;
        playing.loop = true;
        playing.connect(gain);
        playing.start();
      } else if (!on && playing) {
        playing.stop();
        playing = null;
      }
    },
  };
}
