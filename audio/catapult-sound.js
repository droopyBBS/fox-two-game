// The catapult, felt and heard through the airframe: the clunk of taking tension, a charging whine in
// the countdown, then the shot (a kick, an electric whine climbing, the wheels and shuttle hammering
// down the track) and the thump as the shuttle stops. Electromagnetic, so there is no steam.
export function createCatapultSound(context, bang, noise, level) {
  const out = context.createGain(); // everything here, so a pause or a crash can cut it off
  out.connect(bang);
  let shot = null;                  // the gain of the shot now sounding
  let tensions = 0, launches = 0, stops = 0, wasSet = false, whine = null;

  function tone(now, { type = 'sine', from, to = from, gain, seconds, swell = 0.01, into = out }) {
    const osc = context.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(to, now + seconds);
    const amp = context.createGain();
    amp.gain.value = 0; // silent until its time comes
    amp.gain.setValueAtTime(0.001, now);
    amp.gain.exponentialRampToValueAtTime(level * gain, now + swell);
    amp.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(amp).connect(into);
    osc.start(now);
    osc.stop(now + seconds + 0.05);
    return { osc, amp };
  }

  function burst(now, { frequency, to = frequency, type = 'lowpass', gain, seconds, swell = 0.005, into = out }) {
    const source = noise();
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(frequency, now);
    filter.frequency.exponentialRampToValueAtTime(to, now + seconds);
    const amp = context.createGain();
    amp.gain.value = 0; // silent until its time comes
    amp.gain.setValueAtTime(0.001, now);
    amp.gain.exponentialRampToValueAtTime(level * gain, now + swell);
    amp.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    source.connect(filter).connect(amp).connect(into);
    source.stop(now + seconds + 0.05);
  }

  function clunk(now, strength) {
    tone(now, { from: 130, to: 45, gain: 3 * strength, seconds: 0.3 });
    burst(now, { type: 'bandpass', frequency: 1500, to: 600, gain: 2 * strength, seconds: 0.12 });
  }

  // The wheels over the track joints, faster and faster: one noise source pulsed, not one per joint.
  function joints(now, seconds, into) {
    const source = noise();
    const low = context.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 500;
    const amp = context.createGain();
    amp.gain.value = 0;
    for (let at = 0.15, gap = 0.3; at < seconds - 0.07; at += gap, gap = Math.max(0.07, gap * 0.84)) {
      amp.gain.setValueAtTime(level * 2.5, now + at);
      amp.gain.exponentialRampToValueAtTime(0.001, now + at + 0.06);
    }
    amp.gain.setValueAtTime(0, now + seconds);
    source.connect(low).connect(amp).connect(into);
    source.stop(now + seconds + 0.05);
  }

  function launch(now, seconds) {
    shot = context.createGain();
    shot.connect(out);
    clunk(now, 1.6);
    tone(now, { type: 'sawtooth', from: 70, to: 520, gain: 0.5, seconds, swell: seconds * 0.8, into: shot });
    burst(now, { frequency: 220, to: 1400, gain: 4, seconds, swell: seconds * 0.6, into: shot });
    joints(now, seconds, shot);
  }

  // Let a running noise die quickly: paused, crashed, restarted or cancelled.
  const fade = (gain, now) => gain.setTargetAtTime(0, now, 0.03);

  // c: the catapult's status (sim/catapult.js), or null when this flight did not start on it.
  function update(c, quiet) {
    const now = context.currentTime;
    const set = !quiet && c?.phase === 'set';
    if (set && !wasSet) { // through its own gain, so it can be cut off whatever the tone had planned
      whine = context.createGain();
      whine.connect(out);
      tone(now, { type: 'triangle', from: 180, to: 900, gain: 0.6, seconds: 2.2, swell: 2, into: whine });
    }
    if (!set && wasSet && c?.phase !== 'firing') fade(whine.gain, now);
    wasSet = set;
    if (shot && (quiet || !c || c.phase === 'ready')) {
      fade(shot.gain, now);
      shot = null;
    }
    if (!quiet && c) {
      if (c.tensions > tensions) {
        clunk(now, 0.8);
        burst(now + 0.2, { type: 'bandpass', frequency: 700, to: 900, gain: 1.2, seconds: 2.3, swell: 0.4 }); // the deflector rising
      }
      if (c.launches > launches) launch(now, c.shotTime);
      if (c.stops > stops) clunk(now, 1.3);
    }
    if (c && !quiet) ({ tensions, launches, stops } = c);
    if (!c) tensions = launches = stops = 0;
  }

  return { update };
}
