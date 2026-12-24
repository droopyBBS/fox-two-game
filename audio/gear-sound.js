// Landing gear: a hydraulic whine while the wheels travel and a clunk when they arrive.
// The clunk goes to bang (past the canopy filter): it is a knock through the airframe itself.
export function createGearSound(context, destination, bang, noise, level) {
  const pump = context.createOscillator();
  pump.type = 'sawtooth';
  pump.frequency.value = 170;
  pump.start();
  const hiss = noise();

  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  const motor = context.createGain();
  motor.gain.value = 0;
  pump.connect(filter);
  hiss.connect(filter);
  filter.connect(motor).connect(destination);

  // A thud and a knock: the leg hitting its lock. Pitched for the headset's small speakers.
  function clunk(now) {
    const thud = context.createOscillator();
    thud.frequency.setValueAtTime(280, now);
    thud.frequency.exponentialRampToValueAtTime(90, now + 0.2);
    const gain = context.createGain();
    gain.gain.setValueAtTime(level * 2.5, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    thud.connect(gain).connect(bang);
    thud.start(now);
    thud.stop(now + 0.3);

    const knock = noise();
    const band = context.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 450;
    const hit = context.createGain();
    hit.gain.setValueAtTime(level * 3, now);
    hit.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    knock.connect(band).connect(hit).connect(bang);
    knock.stop(now + 0.1);
  }

  // moving: the wheels are travelling. locked: they arrived on this frame.
  function update(moving, locked) {
    const now = context.currentTime;
    motor.gain.setTargetAtTime(moving ? level : 0, now, 0.08);
    pump.frequency.setTargetAtTime(moving ? 210 : 170, now, 0.2);
    if (locked) clunk(now);
  }

  return { update };
}
