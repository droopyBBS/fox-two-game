// The sounds of ejecting: canopy bang, rocket, wind blast, the chute snapping open, landing.
export function createEjectionSound(context, master, noiseSource, volume) {
  const wind = context.createBiquadFilter();
  wind.type = 'bandpass';
  wind.frequency.value = 500;
  wind.Q.value = 0.5;
  const windLevel = context.createGain();
  windLevel.gain.value = 0;
  noiseSource().connect(wind).connect(windLevel).connect(master);
  let last = null;   // the phase heard last frame
  let wrecked = false;

  // A burst of filtered noise that dies away.
  function burst(frequency, level, seconds, delay = 0) {
    const start = context.currentTime + delay;
    const source = noiseSource();
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = frequency;
    const gain = context.createGain();
    gain.gain.setValueAtTime(level * volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    source.connect(filter).connect(gain).connect(master);
    source.stop(start + seconds);
  }

  // A deep thump, felt more than heard.
  function thump(frequency, level, seconds) {
    const now = context.currentTime;
    const tone = context.createOscillator();
    tone.frequency.setValueAtTime(frequency, now);
    tone.frequency.exponentialRampToValueAtTime(frequency / 4, now + seconds);
    const gain = context.createGain();
    gain.gain.setValueAtTime(level * volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    tone.connect(gain).connect(master);
    tone.start(now);
    tone.stop(now + seconds);
  }

  const EVENTS = {
    canopy: () => { burst(5000, 1.6, 0.25); thump(160, 1.2, 0.3); },
    rocket: () => { thump(90, 2.5, 0.9); burst(1800, 2.5, 1.1); burst(250, 3, 1.6); },
    chute: () => { burst(900, 1.8, 0.5); thump(70, 1.8, 0.5); burst(2500, 0.7, 0.15, 0.25); burst(2500, 0.5, 0.15, 0.45); },
    landed: () => { thump(80, 1.2, 0.3); burst(600, 0.8, 0.3); },
    water: () => { burst(3000, 1.4, 1.2); thump(70, 1, 0.4); },
    killed: () => { thump(60, 2.5, 0.8); burst(1200, 2, 0.8); },
  };

  // ejected: what ejection-flight.js reports, or nothing while in the jet.
  function update(ejected) {
    const phase = ejected?.phase ?? null;
    if (phase !== last) EVENTS[phase]?.();
    last = phase;
    const loud = ejected?.wreck?.loud ?? 0; // your empty jet hitting: quieter the farther off
    if (loud && !wrecked) { thump(45, 1.5 * loud, 1.5); burst(400, 1.5 * loud, 2, 0.1); }
    wrecked = !!ejected?.wreck;
    const speed = ejected && phase !== 'canopy' ? ejected.speed : 0;
    const rush = Math.min(1, speed / 120);
    windLevel.gain.setTargetAtTime(volume * (rush * rush * 2 + Math.min(speed, 8) * 0.015), context.currentTime, 0.1);
    wind.frequency.setTargetAtTime(300 + 1500 * rush, context.currentTime, 0.1);
  }

  return { update };
}
