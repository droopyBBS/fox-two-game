// The dispenser firing, heard through the airframe: for each shot a sharp crack of the cartridge,
// a low thump and a short hiss.
export function createCountermeasureSound(context, master, noiseSource, level) {
  let heard = 0;
  // One stretch of noise, made once: making a new one for every shot could cost a frame.
  const made = noiseSource();
  made.stop();
  const hiss = () => {
    const source = context.createBufferSource();
    source.buffer = made.buffer;
    source.start(context.currentTime, Math.random()); // a different piece each time
    return source;
  };

  // A burst that starts at once and dies away.
  function burst(source, type, frequency, peak, length, start) {
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    const gain = context.createGain();
    gain.gain.setValueAtTime(peak * level, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + length);
    source.connect(filter).connect(gain).connect(master);
    source.stop(start + length + 0.02);
  }

  function pop() {
    const now = context.currentTime;
    burst(hiss(), 'bandpass', 1600, 1.6, 0.07, now);  // crack
    burst(hiss(), 'highpass', 2500, 0.25, 0.22, now); // hiss
    const thump = context.createOscillator();
    thump.frequency.setValueAtTime(130, now);
    thump.frequency.exponentialRampToValueAtTime(55, now + 0.12);
    thump.start(now);
    burst(thump, 'lowpass', 300, 1.2, 0.14, now);
  }

  // shots: how many have left this flight (a restart goes back to 0).
  return {
    update(shots = 0) {
      if (shots > heard) pop();
      heard = shots;
    },
  };
}
