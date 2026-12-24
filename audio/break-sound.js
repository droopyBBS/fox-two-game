// Parts coming off: a wing snapping (a crack, tearing metal, then a scrape if the jet is low),
// a wing digging into water, and the landing gear being ripped away. All go to bang, past the
// canopy filter: they are felt through the airframe.
export function createBreakSound(context, bang, noise, level) {
  // A burst of filtered noise that dies away.
  function burst(now, { type = 'lowpass', frequency, to = frequency, q = 1, gain, seconds, delay = 0 }) {
    const start = now + delay;
    const source = noise();
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(frequency, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + seconds);
    const out = context.createGain();
    out.gain.setValueAtTime(level * gain, start);
    out.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    source.connect(filter).connect(out).connect(bang);
    source.stop(start + seconds + 0.05);
  }

  // Metal being torn: a rough sawtooth, bent in pitch, through a gliding narrow band.
  function tear(now, { pitch, to, gain, seconds, delay = 0 }) {
    const start = now + delay;
    const saw = context.createOscillator();
    saw.type = 'sawtooth';
    saw.frequency.setValueAtTime(pitch, start);
    saw.frequency.exponentialRampToValueAtTime(to, start + seconds);
    const band = context.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = 6;
    band.frequency.setValueAtTime(pitch * 7, start);
    band.frequency.exponentialRampToValueAtTime(to * 5, start + seconds);
    const out = context.createGain();
    out.gain.setValueAtTime(level * gain, start);
    out.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    saw.connect(band).connect(out).connect(bang);
    saw.start(start);
    saw.stop(start + seconds + 0.05);
  }

  function thump(now, gain, seconds) {
    const tone = context.createOscillator();
    tone.frequency.setValueAtTime(120, now);
    tone.frequency.exponentialRampToValueAtTime(40, now + seconds);
    const out = context.createGain();
    out.gain.setValueAtTime(level * gain, now);
    out.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    tone.connect(out).connect(bang);
    tone.start(now);
    tone.stop(now + seconds + 0.05);
  }

  // A grinding scrape along the ground: noise whose loudness shudders.
  function scrape(now, seconds, delay) {
    const start = now + delay;
    const source = noise();
    const band = context.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = 2;
    band.frequency.setValueAtTime(900, start);
    band.frequency.linearRampToValueAtTime(350, start + seconds);
    const out = context.createGain();
    out.gain.setValueAtTime(0, start);
    for (let t = 0; t < seconds; t += 0.03 + Math.random() * 0.05) {
      out.gain.linearRampToValueAtTime(level * 1.6 * (0.3 + Math.random() * 0.7) * (1 - t / seconds), start + t);
    }
    out.gain.linearRampToValueAtTime(0, start + seconds);
    source.connect(band).connect(out).connect(bang);
    source.stop(start + seconds + 0.05);
  }

  const parts = {
    wing(now, low) {
      burst(now, { type: 'bandpass', frequency: 2600, to: 900, q: 1.5, gain: 5, seconds: 0.25 });   // the crack
      thump(now, 4, 0.4);
      tear(now, { pitch: 90, to: 45, gain: 1.6, seconds: 0.8, delay: 0.05 });
      if (low) scrape(now, 1.6, 0.15);
    },
    wingDug(now) {
      burst(now, { frequency: 1800, to: 250, gain: 6, seconds: 0.9 });     // the splash
      thump(now, 5, 0.6);
      tear(now, { pitch: 70, to: 40, gain: 1, seconds: 0.6, delay: 0.1 });
    },
    gear(now, low) {
      burst(now, { type: 'bandpass', frequency: 1800, to: 500, q: 1, gain: 6, seconds: 0.3 });
      thump(now, 5, 0.5);
      tear(now, { pitch: 110, to: 55, gain: 2, seconds: 0.9, delay: 0.04 });
      for (let i = 0; i < 6; i++) burst(now, { type: 'bandpass', frequency: 1400, to: 700, q: 3, gain: 1.5, seconds: 0.1, delay: 0.3 + i * (0.12 + Math.random() * 0.1) }); // clatter
      if (low) scrape(now, 1.4, 0.2);
    },
  };

  // broke: 'wing', 'wingDug', 'gear' on the frame it happens, else null. low: near the ground.
  function update(broke, low) {
    if (broke && parts[broke]) parts[broke](context.currentTime, low);
  }

  return { update };
}
