// Anti-aircraft guns heard from far off: a dull, fast rattle. How loud (and so how far) comes from
// sim/flak-noise.js; it is already late by the time the sound takes to arrive. level: volume.flak.
export function createFlakSound(context, master, noise, level) {
  const chop = context.createGain();
  chop.gain.value = 0.5;
  const pulse = context.createOscillator();
  pulse.type = 'square';
  pulse.frequency.value = 56; // DEFENCES.aaa.rate
  const depth = context.createGain();
  depth.gain.value = 0.5;
  pulse.connect(depth).connect(chop.gain);
  const low = context.createBiquadFilter();
  low.type = 'lowpass';
  const out = context.createGain();
  out.gain.value = 0;
  noise().connect(chop).connect(low).connect(out).connect(master);
  pulse.start();

  return {
    // Every frame.
    update(near) {
      const now = context.currentTime;
      low.frequency.setTargetAtTime(250 + 1400 * near * near, now, 0.05); // distance takes the highs
      out.gain.setTargetAtTime(level * near * 2.5, now, 0.03);
    },
  };
}
