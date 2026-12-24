// The starter's whine, the thump of light-off and switch clicks.
export function createStartSound(context, destination, noise, level) {
  const motor = context.createOscillator();
  motor.type = 'triangle';
  motor.start();
  const hiss = noise();
  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 900;
  filter.Q.value = 0.7;
  const gain = context.createGain();
  gain.gain.value = 0;
  motor.connect(filter);
  hiss.connect(filter);
  filter.connect(gain).connect(destination);
  let wasLit = true;

  function burst(frequency, length, loudness) {
    const source = noise();
    const band = context.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = frequency;
    const g = context.createGain();
    const now = context.currentTime;
    g.gain.setValueAtTime(loudness, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + length);
    source.connect(band).connect(g).connect(destination);
    source.stop(now + length + 0.02);
  }

  // whine: how much of it is heard, 0..1. spool: engine speed, 0..1. lit: burning.
  function update(whine, spool, lit) {
    const now = context.currentTime;
    gain.gain.setTargetAtTime(level * whine, now, whine === 1 ? 0.6 : 0.9);
    motor.frequency.setTargetAtTime(300 + 900 * spool, now, 0.2);
    filter.frequency.setTargetAtTime(700 + 1200 * spool, now, 0.2);
    if (lit && !wasLit) burst(250, 0.9, level * 5);
    wasLit = lit;
  }

  return { update, click: () => burst(2200, 0.04, level * 4) };
}
