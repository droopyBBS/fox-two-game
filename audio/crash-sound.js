// A crash: one huge bang, a rumble and then crackling flames. The replay's impact is the same
// sound heard from 100 m, so it is later, duller and quieter. Both go to bang (past the canopy filter).
export function createCrashSound(context, bang, noise, level) {
  function boom(now, near) {
    const strength = near ? 1 : 0.6;
    const lowest = near ? 1800 : 700;   // the far one has lost its highs
    const body = context.createOscillator();
    body.frequency.setValueAtTime(near ? 90 : 60, now);
    body.frequency.exponentialRampToValueAtTime(25, now + 1.2);
    const bodyGain = context.createGain();
    bodyGain.gain.setValueAtTime(level * 4 * strength, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
    body.connect(bodyGain).connect(bang);
    body.start(now);
    body.stop(now + 1.6);

    const blast = noise();
    const low = context.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.setValueAtTime(lowest, now);
    low.frequency.exponentialRampToValueAtTime(120, now + 1.8);
    const blastGain = context.createGain();
    blastGain.gain.setValueAtTime(level * 6 * strength, now);
    blastGain.gain.exponentialRampToValueAtTime(0.001, now + 2);
    blast.connect(low).connect(blastGain).connect(bang);
    blast.stop(now + 2.1);

    // Flames: noise through a narrow band, switched on and off at random.
    const fire = noise();
    const band = context.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 1200;
    band.Q.value = 0.8;
    const crackle = context.createGain();
    crackle.gain.setValueAtTime(0, now);
    for (let t = 0.3; t < 3; t += 0.04 + Math.random() * 0.08) {
      crackle.gain.setValueAtTime(level * 1.2 * strength * Math.random() * (1 - t / 3), now + t);
    }
    crackle.gain.setValueAtTime(0, now + 3);
    fire.connect(band).connect(crackle).connect(bang);
    fire.stop(now + 3.1);
  }

  // phase: the crash's phase ('fire', 'black', 'replay', 'hold') or null. Call every frame.
  let was = null;
  function update(phase) {
    if (phase !== was) {
      if (phase === 'fire') boom(context.currentTime, true);
      if (phase === 'hold') boom(context.currentTime, false);
    }
    was = phase;
  }

  return { update };
}
