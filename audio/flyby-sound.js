// The F-16 that passes by in the opening: a rush and a whine that stay faint, then swell only in the last moments, then a sonic boom
// just after it is level with you, and the sound drops in pitch as it goes.
export function createFlybySound(context, master, noiseSource, volume) {
  // The sonic boom: a hard crack, a deep thump and a rumble that rolls away.
  function boom(at, out) {
    const thump = context.createOscillator();
    thump.frequency.setValueAtTime(70, at);
    thump.frequency.exponentialRampToValueAtTime(18, at + 0.8);
    const thumpGain = context.createGain();
    thumpGain.gain.setValueAtTime(7 * volume, at);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, at + 0.9);
    thump.connect(thumpGain).connect(out);
    thump.start(at);
    thump.stop(at + 1);
    for (const [frequency, level, seconds] of [[4500, 7, 0.18], [900, 7, 0.5], [200, 8, 2]]) {
      const source = noiseSource();
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = frequency;
      const gain = context.createGain();
      gain.gain.setValueAtTime(level * volume, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + seconds);
      source.connect(filter).connect(gain).connect(out);
      source.stop(at + seconds);
    }
  }

  // A level that stays nearly silent for most of the approach and only swells at the very end.
  const SWELL = Float32Array.from({ length: 64 }, (_, i) => (i / 63) ** 9);
  function swell(param, peak, now, pass, end) {
    param.setValueAtTime(0.0001, now);
    param.setValueCurveAtTime(SWELL.map((v) => Math.max(0.0001, v * peak)), now, pass - now - 0.01);
    param.exponentialRampToValueAtTime(0.001, end);
  }

  // approach: seconds until it is level with you.
  function play(approach) {
    const now = context.currentTime;
    const pass = now + approach;
    const end = pass + 4;
    const pan = context.createStereoPanner();
    pan.pan.setValueAtTime(0.1, now);
    pan.pan.linearRampToValueAtTime(0.9, pass); // it passes on your right
    pan.connect(master);
    // The whine climbs as it closes in, and falls away after.
    const whine = context.createOscillator();
    whine.type = 'sawtooth';
    whine.frequency.setValueAtTime(180, now);
    whine.frequency.exponentialRampToValueAtTime(520, pass);
    whine.frequency.exponentialRampToValueAtTime(150, pass + 1);
    const whineFilter = context.createBiquadFilter();
    whineFilter.type = 'lowpass';
    whineFilter.frequency.value = 1200;
    const whineGain = context.createGain();
    swell(whineGain.gain, 0.06 * volume, now, pass, end);
    whine.connect(whineFilter).connect(whineGain).connect(pan);
    whine.start(now);
    whine.stop(end + 0.1);
    boom(pass + 0.25, pan);
    // [frequency before the pass, after it, level]: the high rush, and the deep rumble
    for (const [high, low, level] of [[2200, 350, 0.25], [300, 90, 0.4]]) {
      const source = noiseSource();
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(high, now);
      filter.frequency.setValueAtTime(high, pass);
      filter.frequency.exponentialRampToValueAtTime(low, pass + 0.5);
      const gain = context.createGain();
      swell(gain.gain, level * volume, now, pass, end);
      source.connect(filter).connect(gain).connect(pan);
      source.stop(end + 0.1);
    }
  }
  return { play };
}
